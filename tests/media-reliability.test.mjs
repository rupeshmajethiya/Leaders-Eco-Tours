import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  extractErrorCode,
  isTransientError,
  retryOnce,
  sanitizeErrorMessage,
  shouldCacheCategoryResult
} from "../src/lib/content/retry.ts";

test("transient failure followed by success retries exactly once", async () => {
  const logs = [];
  let calls = 0;

  const res = await retryOnce(
    "sign:uploads/test.webp",
    async () => {
      calls += 1;
      if (calls === 1) throw new Error("fetch failed https://x.supabase.co/obj?token=secret123");
      return "https://signed.example/ok";
    },
    { onLog: (msg, meta) => logs.push({ msg, meta }) }
  );

  assert.equal(calls, 2);
  assert.equal(res, "https://signed.example/ok");
  assert.equal(logs.length, 1);
  assert.ok(!logs[0].meta.reason.includes("secret123"));
  assert.ok(logs[0].meta.reason.includes("?[redacted]"));
});

test("repeated transient failure retries once, logs both reasons, and rethrows", async () => {
  const logs = [];
  let calls = 0;

  await assert.rejects(
    () =>
      retryOnce(
        "hero:media_row",
        async () => {
          calls += 1;
          throw { status: 503, message: `Upstream unavailable attempt ${calls}` };
        },
        { onLog: (msg, meta) => logs.push({ msg, meta }) }
      ),
    (err) => err && err.status === 503
  );

  assert.equal(calls, 2);
  assert.equal(logs.length, 2);
  assert.match(logs[1].msg, /repeated error after retry/);
  assert.equal(logs[1].meta.code, "503");
});

test("permanent HTTP and PostgREST errors are NOT retried", async () => {
  for (const permanent of [
    { status: 400, message: "Bad request" },
    { status: 401, message: "Unauthorized" },
    { status: 403, message: "Forbidden" },
    { status: 404, message: "Object not found" },
    { code: "PGRST116", message: "The result contains 0 rows" }
  ]) {
    assert.equal(isTransientError(permanent), false);
    let calls = 0;
    const logs = [];
    await assert.rejects(() =>
      retryOnce(
        "perm-test",
        async () => {
          calls += 1;
          throw permanent;
        },
        { onLog: (msg, meta) => logs.push({ msg, meta }) }
      )
    );
    assert.equal(calls, 1);
    assert.match(logs[0].msg, /permanent error, skipping retry/);
  }
});

test("missing media record (null / empty) does NOT automatically trigger a retry", async () => {
  let calls = 0;
  const result = await retryOnce("hero:missing", async () => {
    calls += 1;
    return null;
  });
  assert.equal(calls, 1);
  assert.equal(result, null);
});

test("sanitizeErrorMessage strips query strings/tokens and extracts error codes safely", () => {
  const cleaned = sanitizeErrorMessage(
    new Error("GET https://colqopdshcczeqbbkclv.supabase.co/storage/v1/object/sign/a.webp?token=eyJhbGciOi&apikey=sb_secret_xyz failed")
  );
  assert.ok(!cleaned.includes("eyJhbGciOi"));
  assert.ok(!cleaned.includes("sb_secret_xyz"));
  assert.ok(cleaned.includes("?[redacted]"));
  assert.equal(extractErrorCode({ code: "PGRST116" }), "PGRST116");
  assert.equal(extractErrorCode({ status: 429 }), "429");
});

test("category cache decision: permanent missing media caches, transient failure skips cache", () => {
  assert.equal(shouldCacheCategoryResult({ transientFailure: false }), true);
  assert.equal(shouldCacheCategoryResult({ transientFailure: true }), false);
});

test("rate limit (429), timeout, and 5xx errors are treated as transient", () => {
  assert.equal(isTransientError({ status: 429, message: "Too many requests" }), true);
  assert.equal(isTransientError({ status: 502, message: "Bad gateway" }), true);
  assert.equal(isTransientError({ name: "AbortError", message: "aborted" }), true);
  assert.equal(isTransientError(new Error("ETIMEDOUT")), true);
});

test("empty signed URL with no error retries once and marks repeated empty as transient", async () => {
  const shouldRetryValue = (val) =>
    (!val.url && !val.error) || Boolean(val.error && isTransientError(val.error));

  // Case 1: first attempt empty, second attempt returns valid signed URL.
  let calls1 = 0;
  const okOutcome = await retryOnce(
    "sign:empty-then-ok",
    async () => {
      calls1 += 1;
      return calls1 === 1
        ? { url: "", error: null }
        : { url: "https://signed.example/recovered.webp", error: null };
    },
    { shouldRetryValue, onLog: () => {} }
  );
  assert.equal(calls1, 2);
  assert.equal(okOutcome.url, "https://signed.example/recovered.webp");

  // Case 2: both attempts return empty URL with no error -> transientFailure = true (skip cache).
  let calls2 = 0;
  const emptyOutcome = await retryOnce(
    "sign:empty-twice",
    async () => {
      calls2 += 1;
      return { url: "", error: null };
    },
    { shouldRetryValue, onLog: () => {} }
  );
  assert.equal(calls2, 2);
  assert.equal(emptyOutcome.url, "");
  const transientFailure = emptyOutcome.error ? isTransientError(emptyOutcome.error) : true;
  assert.equal(transientFailure, true);
  assert.equal(shouldCacheCategoryResult({ transientFailure }), false);
});

test("Too many subrequests error is NOT retried", async () => {
  const err = new Error(
    "Too many subrequests by single Worker invocation. To configure this limit, refer to https://developers.cloudflare.com/workers/wrangler/configuration/#limits"
  );
  assert.equal(isTransientError(err), false);

  let calls = 0;
  const logs = [];
  await assert.rejects(() =>
    retryOnce(
      "sign:subrequest-limit",
      async () => {
        calls += 1;
        throw err;
      },
      { onLog: (msg, meta) => logs.push({ msg, meta }) }
    )
  );
  assert.equal(calls, 1);
  assert.match(logs[0].msg, /permanent error, skipping retry/);
});

test("homepage uses lightweight dropdown loaders, cached settings, and batch category signing", () => {
  const page = fs.readFileSync("src/app/page.tsx", "utf8");
  assert.match(page, /getProgrammeOptions\(\)/);
  assert.match(page, /getDestinationOptions\(\)/);
  assert.doesNotMatch(page, /getProgrammes\(\)/);
  assert.doesNotMatch(page, /getDestinations\(\)/);

  const contentIndex = fs.readFileSync("src/lib/content/index.ts", "utf8");
  assert.match(contentIndex, /import \{ cache \} from "react";/);
  assert.match(contentIndex, /const fetchSettingsRow = cache\(/);

  const queries = fs.readFileSync("src/lib/camps/queries.ts", "utf8");
  assert.match(queries, /resolveMediaUrlsBatch\(/);
});
