/**
 * Minimal, dependency-free Markdown renderer for DealProven long-form articles.
 *
 * It intentionally supports only the syntax used by the editorial drafts:
 * H2/H3 headings, paragraphs, unordered lists, GFM tables, **bold** and links.
 * Everything else is HTML-escaped.
 */

export const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const stripMarkdown = (value) =>
  String(value)
    .replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

export const slugifyHeading = (value) =>
  stripMarkdown(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const safeHref = (href) => {
  if (!href || href.startsWith("//")) return false;
  return (
    href.startsWith("/") ||
    href.startsWith("#") ||
    /^https?:\/\//i.test(href) ||
    /^mailto:/i.test(href)
  );
};

export const renderInlineMarkdown = (value) => {
  let html = escapeHtml(String(value).trim());

  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_match, label, href) => {
    if (!safeHref(href)) return label;
    const external = /^https?:\/\//i.test(href);
    const attrs = external ? ' target="_blank" rel="noopener"' : "";
    return `<a href="${href}"${attrs}>${label}</a>`;
  });

  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  return html;
};

const parseAlign = (cell) => {
  const value = cell.trim();
  const left = value.startsWith(":");
  const right = value.endsWith(":");
  if (left && right) return "center";
  if (right) return "right";
  if (left) return "left";
  return null;
};

const splitTableRow = (line) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());

const isTableStart = (line) => line.trimStart().startsWith("|");
const isHeadingStart = (line) => /^#{2,3}\s+/.test(line);
const isListStart = (line) => /^\s*[-*]\s+/.test(line);

export const parseLongformMarkdown = (markdown) => {
  const lines = String(markdown)
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .split("\n");

  const blocks = [];
  const ids = new Map();
  let i = 0;
  let inFaq = false;

  const uniqueId = (rawHeading) => {
    const base = slugifyHeading(rawHeading) || "section";
    const count = (ids.get(base) || 0) + 1;
    ids.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
  };

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    const heading = /^(#{2,3})\s+(.+?)\s*$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const text = stripMarkdown(heading[2]);
      const id = uniqueId(heading[2]);
      blocks.push({ type: "heading", level, text, id });
      if (level === 2) inFaq = text.toLowerCase() === "faq";
      i += 1;
      continue;
    }

    if (isTableStart(line)) {
      const tableLines = [];
      while (i < lines.length && isTableStart(lines[i])) {
        tableLines.push(lines[i]);
        i += 1;
      }
      if (tableLines.length < 2) {
        throw new Error("Malformed Markdown table: missing header separator.");
      }
      const headers = splitTableRow(tableLines[0]);
      const separator = splitTableRow(tableLines[1]);
      if (
        separator.length !== headers.length ||
        !separator.every((cell) => /^:?-{3,}:?$/.test(cell))
      ) {
        throw new Error("Malformed Markdown table: invalid header separator.");
      }
      const alignments = separator.map(parseAlign);
      const rows = tableLines.slice(2).map((row, index) => {
        const cells = splitTableRow(row);
        if (cells.length !== headers.length) {
          throw new Error(
            `Malformed Markdown table: row ${index + 1} has ${cells.length} cells, expected ${headers.length}.`,
          );
        }
        return cells.map(renderInlineMarkdown);
      });
      blocks.push({
        type: "table",
        headers: headers.map(renderInlineMarkdown),
        alignments,
        rows,
        columns: headers.length,
      });
      continue;
    }

    if (isListStart(line)) {
      const items = [];
      while (i < lines.length && isListStart(lines[i])) {
        items.push(renderInlineMarkdown(lines[i].replace(/^\s*[-*]\s+/, "")));
        i += 1;
      }
      blocks.push({ type: "list", ordered: false, items });
      continue;
    }

    const paragraphLines = [];
    while (i < lines.length) {
      const next = lines[i];
      if (
        !next.trim() ||
        isHeadingStart(next) ||
        isTableStart(next) ||
        isListStart(next)
      ) {
        break;
      }
      paragraphLines.push(next.trim());
      i += 1;
    }
    const raw = paragraphLines.join(" ");
    const faqQuestion = inFaq ? /^\*\*([^*]+)\*\*(?:\s+([\s\S]+))?$/.exec(raw.trim()) : null;
    if (faqQuestion) {
      const text = stripMarkdown(faqQuestion[1]);
      blocks.push({ type: "heading", level: 3, text, id: uniqueId(text), faqQuestion: true });
      const answer = faqQuestion[2]?.trim();
      if (answer) {
        blocks.push({
          type: "paragraph",
          html: renderInlineMarkdown(answer),
          rawText: answer,
        });
      }
    } else {
      blocks.push({
        type: "paragraph",
        html: renderInlineMarkdown(raw),
        rawText: raw,
      });
    }
  }

  const toc = blocks
    .filter((block) => block.type === "heading" && block.level === 2)
    .map((block) => ({ id: block.id, text: block.text }));

  const faq = [];
  const faqStart = blocks.findIndex(
    (block) => block.type === "heading" && block.level === 2 && block.text.toLowerCase() === "faq",
  );
  if (faqStart !== -1) {
    let current = null;
    for (let j = faqStart + 1; j < blocks.length; j += 1) {
      const block = blocks[j];
      if (block.type === "heading" && block.level === 2) break;
      if (block.type === "heading" && block.level === 3) {
        if (current) faq.push({ q: current.q, a: current.parts.join(" ").trim() });
        current = { q: block.text, parts: [] };
        continue;
      }
      if (!current) continue;
      if (block.type === "paragraph") {
        current.parts.push(stripMarkdown(block.rawText));
      } else if (block.type === "list") {
        current.parts.push(block.items.map((item) => stripMarkdown(item)).join("; "));
      }
    }
    if (current) faq.push({ q: current.q, a: current.parts.join(" ").trim() });
  }

  return { blocks, toc, faq };
};

/**
 * Group flat parser blocks into H2 sections and H3 subsections for rendering.
 * Content before the first H2 (if any) becomes a section with a null heading.
 */
export const groupLongformSections = (blocks) => {
  const sections = [];
  let section = null;
  let subsection = null;

  const ensureSection = () => {
    if (!section) {
      section = { id: null, title: null, heading: null, intro: [], subsections: [] };
      sections.push(section);
    }
    return section;
  };

  for (const block of blocks) {
    if (block.type === "heading" && block.level === 2) {
      section = {
        id: block.id,
        title: block.text,
        heading: block,
        intro: [],
        subsections: [],
      };
      sections.push(section);
      subsection = null;
      continue;
    }

    const current = ensureSection();
    if (block.type === "heading" && block.level === 3) {
      subsection = { heading: block, blocks: [] };
      current.subsections.push(subsection);
      continue;
    }

    if (subsection) subsection.blocks.push(block);
    else current.intro.push(block);
  }

  return sections;
};
