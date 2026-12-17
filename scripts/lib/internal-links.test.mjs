import assert from "node:assert/strict";
import test from "node:test";
import { normalizeHtmlInternalLinks, normalizeInternalUrl } from "./internal-links.mjs";

test("adds trailing slashes to internal page URLs", () => {
  assert.equal(normalizeInternalUrl("/products"), "/products/");
  assert.equal(normalizeInternalUrl("/products/example?sort=price#top"), "/products/example/?sort=price#top");
});

test("leaves root, existing slashes, files and function routes unchanged", () => {
  for (const value of ["/", "/products/", "/rss.xml", "/data/catalog.json", "/go/123?p=card", "/api/newsletter", "https://example.com/page"]) {
    assert.equal(normalizeInternalUrl(value), value);
  }
});

test("normalizes generated HTML links and form actions only", () => {
  const html = '<a href="/products/example">Product</a><form action="/api/newsletter"></form><a href="/search">Search</a>';
  assert.equal(
    normalizeHtmlInternalLinks(html),
    '<a href="/products/example/">Product</a><form action="/api/newsletter"></form><a href="/search/">Search</a>',
  );
});
