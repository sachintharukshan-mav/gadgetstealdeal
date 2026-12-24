import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  escapeHtml,
  groupLongformSections,
  parseLongformMarkdown,
  renderInlineMarkdown,
  slugifyHeading,
  stripMarkdown,
} from "../../src/lib/longform-markdown.js";

const readLongform = (slug) =>
  readFileSync(
    fileURLToPath(new URL(`../../src/data/longform/${slug}.md`, import.meta.url)),
    "utf8",
  );

test("inline Markdown escapes HTML, formats bold text and restricts links", () => {
  assert.equal(escapeHtml(`<script>"x"&'y'</script>`), "&lt;script&gt;&quot;x&quot;&amp;&#39;y&#39;&lt;/script&gt;");
  assert.equal(
    renderInlineMarkdown(`**Bold** and [internal](/price-drops/)`),
    `<strong>Bold</strong> and <a href="/price-drops/">internal</a>`,
  );
  assert.equal(
    renderInlineMarkdown(`[external](https://example.com/a?b=1&c=2)`),
    `<a href="https://example.com/a?b=1&amp;c=2" target="_blank" rel="noopener">external</a>`,
  );
  assert.equal(renderInlineMarkdown(`[bad](javascript:alert)`), "bad");
  assert.equal(renderInlineMarkdown(`[protocol-relative](//evil.example)`), "protocol-relative");
  assert.equal(renderInlineMarkdown(`5 < 6 & 7 > 3`), "5 &lt; 6 &amp; 7 &gt; 3");
});

test("heading slugs are stable and match the editorial anchors", () => {
  assert.equal(
    slugifyHeading("OUKITEL P800 Portable Power Station — $239.09"),
    "oukitel-p800-portable-power-station-239-09",
  );
  assert.equal(
    slugifyHeading("QOOVI 50,000mAh Power Bank (100W PD) — $68.28"),
    "qoovi-50-000mah-power-bank-100w-pd-68-28",
  );
  assert.equal(
    stripMarkdown(`See [the **study**](/x) and **more**.`),
    "See the study and more.",
  );
});

test("parser handles headings, lists, aligned tables and FAQ bold questions", () => {
  const parsed = parseLongformMarkdown(`## Quick answer

- **One:** first point with [link](/x/).
- **Two:** second point.

## Data table

| Item | Price | Change |
| --- | ---: | :---: |
| [Alpha](/products/alpha/) | $10.50 | +2% |

## FAQ

**Is this a question?** Yes, the answer stays on the same line.

**Second question?**

Its answer is in a separate paragraph.`);

  assert.deepEqual(
    parsed.toc.map((item) => item.id),
    ["quick-answer", "data-table", "faq"],
  );
  const list = parsed.blocks.find((block) => block.type === "list");
  assert.equal(list.items.length, 2);
  assert.match(list.items[0], /<strong>One:<\/strong>/);
  assert.match(list.items[0], /href="\/x\/"/);

  const table = parsed.blocks.find((block) => block.type === "table");
  assert.deepEqual(table.alignments, [null, "right", "center"]);
  assert.deepEqual(table.headers, ["Item", "Price", "Change"]);
  assert.deepEqual(table.rows[0], [
    '<a href="/products/alpha/">Alpha</a>',
    "$10.50",
    "+2%",
  ]);

  assert.deepEqual(parsed.faq, [
    { q: "Is this a question?", a: "Yes, the answer stays on the same line." },
    { q: "Second question?", a: "Its answer is in a separate paragraph." },
  ]);
  assert.equal(parsed.blocks.filter((block) => block.faqQuestion).length, 2);
});

test("malformed tables fail loudly", () => {
  assert.throws(
    () => parseLongformMarkdown("| A | B |\n| --- | --- |\n| only one |"),
    /Malformed Markdown table/,
  );
  assert.throws(
    () => parseLongformMarkdown("| A | B |\n| nope | nope |"),
    /Malformed Markdown table/,
  );
});

test("the study body parses into its 14 sections, 5 tables and 6 FAQs", () => {
  const parsed = parseLongformMarkdown(
    readLongform("aliexpress-discounts-vs-verified-drops"),
  );
  assert.equal(parsed.toc.length, 14);
  assert.equal(parsed.blocks.filter((block) => block.type === "table").length, 5);
  assert.equal(parsed.faq.length, 6);
  assert.ok(parsed.faq.some((item) => item.q.includes("median drop 8.3%")));
  assert.ok(parsed.blocks.some((block) => block.type === "heading" && block.text === "Citation and disclosure"));
  assert.ok(parsed.blocks.some((block) => block.type === "heading" && block.text === "Put these checks to work"));
  assert.ok(
    parsed.blocks.some(
      (block) => block.type === "paragraph" && block.html.includes("127 of 393"),
    ),
  );
});

test("the roundup body parses into 15 sections, its at-a-glance table and 7 FAQs", () => {
  const parsed = parseLongformMarkdown(
    readLongform("verified-price-drops-17-december-2026"),
  );
  assert.equal(parsed.toc.length, 15);
  const tables = parsed.blocks.filter((block) => block.type === "table");
  assert.equal(tables.length, 1);
  assert.equal(tables[0].rows.length, 11);

  const headingIds = new Set(
    parsed.blocks
      .filter((block) => block.type === "heading" && block.level === 3)
      .map((block) => block.id),
  );
  const anchors = tables[0].rows.map((row) => /href="#([^"]+)"/.exec(row[0])?.[1]);
  assert.ok(anchors.every(Boolean));
  for (const anchor of anchors) {
    assert.ok(headingIds.has(anchor), `missing pick heading for #${anchor}`);
  }
  assert.equal(parsed.faq.length, 7);
  assert.ok(parsed.faq.some((item) => item.q === "How often will this roundup run?"));
});

test("sections group H2 blocks and H3 subsections, including the roundup picks", () => {
  const study = parseLongformMarkdown(readLongform("aliexpress-discounts-vs-verified-drops"));
  const studySections = groupLongformSections(study.blocks);
  assert.equal(studySections.length, 14);
  assert.equal(studySections[0].id, "quick-answer");
  const studySubheadings = studySections.flatMap((section) =>
    section.subsections.map((subsection) => subsection.heading?.text),
  );
  assert.deepEqual(studySubheadings, [
    "Three featured listings",
    "Three outliers worth a second look",
    "Does a 50%-off banner mean the price dropped?",
    "What counts as a verified price drop?",
    "Why do so many listings advertise 50–56% off?",
    "How many listings actually dropped?",
    "Why is the median drop 8.3% when the median discount is 52%?",
    "How often will you update this?",
  ]);
  const faqSection = studySections.find((section) => section.id === "faq");
  assert.equal(faqSection.subsections.length, 6);
  assert.ok(faqSection.subsections.every((subsection) => subsection.heading?.faqQuestion));

  const roundup = parseLongformMarkdown(readLongform("verified-price-drops-17-december-2026"));
  const roundupSections = groupLongformSections(roundup.blocks);
  assert.equal(roundupSections.length, 15);
  const pickSectionIds = roundupSections.flatMap((section) =>
    section.subsections
      .filter((subsection) => !subsection.heading?.faqQuestion)
      .map((subsection) => subsection.heading?.id),
  );
  assert.equal(pickSectionIds.length, 11);
  for (const anchor of pickSectionIds) {
    assert.ok(roundup.toc.every((item) => item.id !== anchor));
  }
  const roundupFaq = roundupSections.find((section) => section.id === "faq");
  assert.equal(roundupFaq.subsections.length, 7);
  const sectionIntro = roundupSections.find((section) => section.id === "quick-answer");
  assert.equal(sectionIntro.intro.length, 2);
});
