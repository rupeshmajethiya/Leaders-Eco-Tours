import test from "node:test";
import assert from "node:assert/strict";
import { normalisePhone, enquirySchema } from "../src/lib/enquiries/schema.ts";
import { submitEnquiry } from "../src/lib/enquiries/submit.ts";
import { enquiryCopy } from "../src/content/enquiry.ts";

const valid = { name: "Test & नमस्ते 🌿", phone: "+91 90498 04479", enquirerType: "parent", ageGroup: "11-13", consent: true, message: "Nature & निसर्ग 🌿" };
const options = { mode: "whatsapp", whatsapp: "https://wa.me/919049804479", labels: enquiryCopy.messageLabels };

test("normalises Indian mobile numbers", () => {
  assert.equal(normalisePhone("90498 04479"), "+919049804479");
  assert.equal(normalisePhone("+91 90498 04479"), "+919049804479");
  assert.throws(() => normalisePhone("123"));
});
test("schema validates consent, ranges and required fields", () => {
  assert.equal(enquirySchema.safeParse(valid).success, true);
  for (const change of [{ consent: false }, { name: "A" }, { phone: "123" }, { ageGroup: "" }, { groupSize: 1001 }, { message: "a".repeat(501) }]) {
    assert.equal(enquirySchema.safeParse({ ...valid, ...change }).success, false);
  }
});
test("WhatsApp preserves ampersands, emoji and Marathi", async () => {
  const result = await submitEnquiry(valid, options);
  assert.equal(result.status, "whatsapp");
  const message = new URL(result.url).searchParams.get("text");
  assert.ok(message.includes(valid.name));
  assert.ok(message.includes(valid.message));
  assert.ok(message.includes("+919049804479"));
});
test("API handles success, validation and failure with a mock", async () => {
  const run = (status, body) => submitEnquiry(valid, { ...options, mode: "api", fetcher: async (url, init) => {
    assert.equal(url, "/api/enquiries");
    assert.equal(JSON.parse(init.body).phone, "+919049804479");
    return new Response(JSON.stringify(body), { status });
  }});
  assert.equal((await run(201, { id: "test" })).status, "success");
  assert.equal((await run(400, { error: "validation", fields: { phone: "invalid" } })).status, "validation");
  assert.equal((await run(429, {})).status, "error");
  assert.equal((await run(500, {})).status, "error");
  assert.equal((await submitEnquiry(valid, { ...options, mode: "api", fetcher: async () => { throw Error(); } })).status, "error");
});

