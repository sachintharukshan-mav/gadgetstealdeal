import assert from "node:assert/strict";
import test from "node:test";
import { isLikelyBot, isLikelyAutomatedClick } from "../../functions/_bots.mjs";
import { onRequestGet } from "../../functions/go/[id].ts";

const CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const SAFARI_IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const META_CRAWLER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 (compatible; meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler))";

const VISIT_COOKIE = "dp_visit=0123456789abcdef0123456789abcdef";

const browserHeaders = (overrides = {}) => ({
  "user-agent": CHROME_UA,
  "sec-fetch-mode": "navigate",
  "sec-fetch-dest": "document",
  "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  ...overrides,
});

test("identifies the crawler user agents seen on /go/", () => {
  assert.equal(isLikelyBot(new Request("https://dealproven.com/go/1", { headers: { "user-agent": META_CRAWLER_UA } })), true);
  assert.equal(isLikelyBot(new Request("https://dealproven.com/go/1", { headers: { "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" } })), true);
  assert.equal(isLikelyBot(new Request("https://dealproven.com/go/1", { headers: { "user-agent": "SomeBot/1.0" } })), true);
  assert.equal(isLikelyBot(new Request("https://dealproven.com/go/1", { headers: { "user-agent": "nginx-ssl early hints" } })), true);
  assert.equal(isLikelyBot(new Request("https://dealproven.com/go/1", { headers: { "user-agent": "curl/8.10.1" } })), true);
  assert.equal(isLikelyBot(new Request("https://dealproven.com/go/1")), true);
});

test("allows real browser clicks, including in-app browsers", () => {
  assert.equal(isLikelyBot(new Request("https://dealproven.com/go/1", { headers: browserHeaders() })), false);
  assert.equal(
    isLikelyBot(
      new Request("https://dealproven.com/go/1", {
        headers: { "user-agent": SAFARI_IPHONE_UA, accept: "text/html,application/xhtml+xml" },
      }),
    ),
    false,
  );
  assert.equal(
    isLikelyBot(
      new Request("https://dealproven.com/go/1", {
        headers: browserHeaders({
          "user-agent":
            "Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36 [FBAN/FB4A;FBAV/500.0.0.0;]",
        }),
      }),
    ),
    false,
  );
  // A phone brand ending in "bot" is not a crawler.
  assert.equal(
    isLikelyBot(
      new Request("https://dealproven.com/go/1", {
        headers: { "user-agent": "Mozilla/5.0 (Linux; Android 13; CUBOT X30) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36", accept: "text/html" },
      }),
    ),
    false,
  );
});

test("ignores prefetches and non-document requests from browser-like clients", () => {
  assert.equal(isLikelyBot(new Request("https://dealproven.com/go/1", { headers: browserHeaders({ "sec-fetch-mode": "no-cors" }) })), true);
  assert.equal(isLikelyBot(new Request("https://dealproven.com/go/1", { headers: browserHeaders({ "sec-fetch-dest": "image" }) })), true);
  assert.equal(isLikelyBot(new Request("https://dealproven.com/go/1", { headers: browserHeaders({ "accept": "image/webp,*/*" }) })), true);
  assert.equal(isLikelyBot(new Request("https://dealproven.com/go/1", { headers: browserHeaders({ "sec-purpose": "prefetch" }) })), true);
});

const mockDb = () => {
  const calls = [];
  return {
    calls,
    prepare(sql) {
      const call = { sql, args: [] };
      calls.push(call);
      return {
        bind(...args) {
          call.args = args;
          return {
            async first() {
              return {
                affiliate_url: "https://s.click.aliexpress.com/e/_ok",
                ali_express_url: null,
                category_slug: "projectors",
                slug: "demo",
              };
            },
            async run() {
              return { success: true };
            },
          };
        },
      };
    },
  };
};

const runGo = async ({ headers, db, env = {} }) => {
  const pendingTasks = [];
  const response = await onRequestGet({
    params: { id: "123" },
    env: { DB: db, ...env },
    request: new Request("https://dealproven.com/go/123?p=roundup&src=holiday-2026", { headers }),
    waitUntil: (promise) => {
      pendingTasks.push(promise);
    },
  });
  await Promise.all(pendingTasks);
  return response;
};

test("rejects clicks without a JS-set visit cookie or same-origin referrer", async () => {
  const referer = "https://dealproven.com/products/demo/";
  const valid = browserHeaders({
    "sec-fetch-site": "same-origin",
    cookie: VISIT_COOKIE,
    referer,
  });
  assert.equal(isLikelyAutomatedClick(new Request("https://dealproven.com/go/123", { headers: valid })), false);
  assert.equal(
    isLikelyAutomatedClick(new Request("https://dealproven.com/go/123", { headers: { ...valid, cookie: "" } })),
    true,
  );
  assert.equal(
    isLikelyAutomatedClick(
      new Request("https://dealproven.com/go/123", {
        headers: { ...valid, referer: "https://dealproven.com/go/123?p=product" },
      }),
    ),
    true,
  );
  assert.equal(
    isLikelyAutomatedClick(
      new Request("https://dealproven.com/go/123", { headers: { ...valid, referer: "https://example.com/" } }),
    ),
    true,
  );
  assert.equal(
    isLikelyAutomatedClick(
      new Request("https://dealproven.com/go/123", { headers: { ...valid, "sec-fetch-site": "cross-site" } }),
    ),
    true,
  );
  assert.equal(
    isLikelyAutomatedClick(new Request("https://dealproven.com/go/123", { headers: { ...valid, cookie: "dp_visit=short" } })),
    true,
  );
});

test("forged browser click headers without a page visit get 404 and never touch the database", async () => {
  let touched = false;
  const db = {
    prepare() {
      touched = true;
      throw new Error("DB should not be queried for automated clicks");
    },
  };
  const response = await runGo({
    headers: {
      ...browserHeaders({ "user-agent": CHROME_UA, "cf-ipcountry": "BD" }),
      "referer": "https://www.dealproven.com/products/demo/",
    },
    db,
  });
  assert.equal(response.status, 404);
  assert.equal(touched, false);
});

test("bot requests get 404 and never touch the database or AliExpress", async () => {
  let touched = false;
  const db = {
    prepare() {
      touched = true;
      throw new Error("DB should not be queried for bots");
    },
  };
  const response = await runGo({
    headers: browserHeaders({ "user-agent": META_CRAWLER_UA, "cf-ipcountry": "US" }),
    db,
  });
  assert.equal(response.status, 404);
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.equal(touched, false);
});

test("human clicks redirect and store placement, campaign and user agent", async () => {
  const db = mockDb();
  const ua = CHROME_UA;
  const referer = "https://dealproven.com/articles/verified-price-drops-17-december-2026/";
  const response = await runGo({
    headers: {
      ...browserHeaders({ "user-agent": ua, "sec-fetch-site": "same-origin" }),
      "cf-ipcountry": "US",
      "cookie": VISIT_COOKIE,
      "referer": referer,
    },
    db,
  });
  assert.equal(response.status, 302);
  assert.equal(response.headers.get("location"), "https://s.click.aliexpress.com/e/_ok");
  assert.equal(db.calls.length, 2);
  assert.match(db.calls[0].sql, /^SELECT /);
  assert.match(db.calls[1].sql, /INSERT INTO clicks/);
  assert.match(db.calls[1].sql, /user_agent/);
  assert.deepEqual(db.calls[1].args, ["123", "US", referer, "roundup", "holiday-2026", ua]);
});

test("valid clicks write to Analytics Engine instead of D1 when the binding exists", async () => {
  const db = mockDb();
  const points = [];
  const response = await runGo({
    headers: {
      ...browserHeaders({ "user-agent": CHROME_UA, "sec-fetch-site": "same-origin" }),
      "cf-ipcountry": "US",
      "cookie": VISIT_COOKIE,
      "referer": "https://dealproven.com/products/demo/",
    },
    db,
    env: {
      CLICK_EVENTS: {
        writeDataPoint(point) {
          points.push(point);
        },
      },
    },
  });
  assert.equal(response.status, 302);
  assert.equal(points.length, 1);
  assert.deepEqual(points[0].blobs, ["123", "roundup", "holiday-2026", "US", "https://dealproven.com/products/demo/", "projectors"]);
  assert.deepEqual(points[0].doubles, [1]);
  assert.deepEqual(points[0].indexes, ["123"]);
  assert.equal(db.calls.length, 1);
  assert.match(db.calls[0].sql, /^SELECT /);
});
