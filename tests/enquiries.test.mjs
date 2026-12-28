import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { normalisePhone, enquirySchema } from "../src/lib/enquiries/schema.ts";
import { submitEnquiry } from "../src/lib/enquiries/submit.ts";
import { enquiryCopy } from "../src/content/enquiry.ts";

const valid = { name: "Test & नमस्ते 🌿", phone: "+91 90498 04479", enquirerType: "parent", ageGroup: "11-13", consent: true, message: "Nature & निसर्ग 🌿" };
const options = { mode: "whatsapp", whatsapp: "https://wa.me/919049804479", labels: enquiryCopy.messageLabels };

test("normalises Indian mobile numbers", () => {
  assert.equal(normalisePhone("90498 04479"), "+919049804479");
  assert.equal(normalisePhone("+91 90498 04479"), "+919049804479");
  assert.equal(normalisePhone("+91-92235-96520"), "+919223596520");
  assert.equal(normalisePhone("92235-96520"), "+919223596520");
  assert.throws(() => normalisePhone("123"));
});
test("schema validates consent, ranges and required fields", () => {
  assert.equal(enquirySchema.safeParse(valid).success, true);
  for (const change of [
    { consent: false },
    { name: "A" },
    { phone: "123" },
    { ageGroup: "" },
    { groupSize: 1001 },
    { message: "a".repeat(501) },
    { programmeId: "p".repeat(81) },
    { destinationId: "d".repeat(81) },
    { preferredMonth: "m".repeat(33) }
  ]) {
    assert.equal(enquirySchema.safeParse({ ...valid, ...change }).success, false);
  }
});
test("WhatsApp preserves ampersands, emoji and Marathi and always calls /api/enquiries", async () => {
  let called = false;
  const result = await submitEnquiry(valid, {
    ...options,
    turnstileToken: "test-turnstile-token",
    fetcher: async (url, init) => {
      called = true;
      assert.equal(url, "/api/enquiries");
      assert.equal(init.keepalive, true);
      const parsedBody = JSON.parse(init.body);
      assert.equal(parsedBody.phone, "+919049804479");
      assert.equal(parsedBody.turnstileToken, "test-turnstile-token");
      return new Response(JSON.stringify({ id: "test-id" }), { status: 201 });
    }
  });
  assert.equal(called, true);
  assert.equal(result.status, "whatsapp");
  assert.equal(result.saved, true);
  const message = new URL(result.url).searchParams.get("text");
  assert.ok(message.includes(valid.name));
  assert.ok(message.includes(valid.message));
  assert.ok(message.includes("+919049804479"));
});
test("returns WhatsApp URL even when /api/enquiries fails or rejects", async () => {
  const run = (mode, status, body) => submitEnquiry(valid, {
    ...options,
    mode,
    fetcher: async () => new Response(JSON.stringify(body), { status })
  });

  const okApi = await run("api", 201, { id: "test" });
  assert.equal(okApi.status, "whatsapp");
  assert.equal(okApi.saved, true);

  for (const [status, body, expectedReason] of [
    [400, { error: "validation", fields: { turnstile: "invalid" } }, "turnstile"],
    [400, { error: "validation", fields: { phone: "invalid" } }, "validation"],
    [429, { error: "rate_limited" }, "rate_limited"],
    [500, { error: "server" }, "server"]
  ]) {
    const res = await run("whatsapp", status, body);
    assert.equal(res.status, "whatsapp");
    assert.equal(res.saved, false);
    assert.equal(res.reason, expectedReason);
    assert.ok(res.url.startsWith("https://wa.me/"));
  }

  const thrown = await submitEnquiry(valid, {
    ...options,
    mode: "api",
    fetcher: async () => { throw new Error("network down"); }
  });
  assert.equal(thrown.status, "whatsapp");
  assert.equal(thrown.saved, false);
  assert.equal(thrown.reason, "network");
  assert.ok(thrown.url.startsWith("https://wa.me/"));
});
test("enquiry form guards duplicate submit, handles Turnstile states, and separates mode outcomes", () => {
  const formSrc = fs.readFileSync(
    new URL("../src/components/enquiry-form.tsx", import.meta.url),
    "utf8"
  );
  const routeSrc = fs.readFileSync(
    new URL("../src/app/api/enquiries/route.ts", import.meta.url),
    "utf8"
  );
  assert.ok(formSrc.includes("submittingRef.current"));
  assert.ok(formSrc.includes('setStatus("loading")'));
  assert.ok(formSrc.includes('"error-callback"'));
  assert.ok(formSrc.includes('"timeout-callback"'));
  assert.ok(formSrc.includes('mode === "api"'));
  assert.ok(formSrc.includes('setStatus(mode === "api" ? "error" : "whatsapp")'));
  assert.ok(formSrc.includes("saveOutcome"));
  assert.ok(routeSrc.includes("cf-connecting-ip"));
});
