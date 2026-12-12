import assert from "node:assert/strict";
import test from "node:test";
import { onRequestPost as newsletter } from "../../functions/api/newsletter.ts";
import { onRequestPost as contact } from "../../functions/api/contact.ts";
import { onRequestGet as confirm } from "../../functions/api/newsletter/confirm.ts";
import { onRequestGet as unsubscribe } from "../../functions/api/newsletter/unsubscribe.ts";

const request = (url, fields = {}) =>
  new Request(url, { method: "POST", body: new URLSearchParams(fields) });

const db = ({ status = null, success = true } = {}) => ({
  prepare: () => ({
    bind: () => ({
      first: async () => (status ? { status } : null),
      run: async () => ({ success, meta: { changes: success ? 1 : 0 } }),
    }),
  }),
});

const location = (response) => new URL(response.headers.get("location"));

test("newsletter reports success only after storage and email acceptance", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("accepted", { status: 200 }));
  const response = await newsletter({
    request: request("https://example.com/api/newsletter", { email: "reader@example.com" }),
    env: { DB: db(), RESEND_API_KEY: "test" },
  });
  assert.equal(location(response).searchParams.get("subscribed"), "1");
  assert.equal(location(response).searchParams.get("error"), null);
});

test("newsletter shows an email error when Resend rejects the message", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("rejected", { status: 422 }));
  const response = await newsletter({
    request: request("https://example.com/api/newsletter", { email: "reader@example.com" }),
    env: { DB: db(), RESEND_API_KEY: "test" },
  });
  assert.equal(location(response).searchParams.get("error"), "email");
  assert.equal(location(response).searchParams.get("subscribed"), null);
});

test("an already confirmed subscriber is idempotent without another email", async () => {
  const response = await newsletter({
    request: request("https://example.com/api/newsletter", { email: "reader@example.com" }),
    env: { DB: db({ status: "confirmed" }) },
  });
  assert.equal(location(response).searchParams.get("already"), "1");
});

test("contact reports success when the message is stored without email delivery", async () => {
  const response = await contact({
    request: request("https://example.com/api/contact", {
      name: "Reader",
      email: "reader@example.com",
      topic: "Wrong price",
      message: "The tracked price looks wrong.",
    }),
    env: { DB: db() },
  });
  assert.equal(location(response).searchParams.get("sent"), "1");
});

test("contact never reports success when storage and delivery both fail", async () => {
  const response = await contact({
    request: request("https://example.com/api/contact", {
      name: "Reader",
      email: "reader@example.com",
      topic: "Wrong price",
      message: "The tracked price looks wrong.",
    }),
    env: { DB: db({ success: false }) },
  });
  assert.equal(location(response).searchParams.get("error"), "delivery");
  assert.equal(location(response).searchParams.get("sent"), null);
});

test("confirmation links are safe to open more than once", async () => {
  const response = await confirm({
    request: new Request("https://example.com/api/newsletter/confirm?token=abc"),
    env: { DB: db({ status: "confirmed" }) },
  });
  assert.equal(location(response).searchParams.get("confirmed"), "1");
});

test("a valid unsubscribe token updates the subscriber and shows confirmation", async () => {
  const response = await unsubscribe({
    request: new Request("https://example.com/api/newsletter/unsubscribe?token=abc"),
    env: { DB: db({ status: "confirmed" }) },
  });
  assert.equal(location(response).searchParams.get("unsubscribed"), "1");
});
