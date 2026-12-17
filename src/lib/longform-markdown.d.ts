export type HeadingBlock = {
  type: "heading";
  level: 2 | 3;
  text: string;
  id: string;
  faqQuestion?: boolean;
};

export type ParagraphBlock = {
  type: "paragraph";
  html: string;
  rawText: string;
};

export type ListBlock = {
  type: "list";
  ordered: false;
  items: string[];
};

export type TableAlignment = "left" | "right" | "center" | null;

export type TableBlock = {
  type: "table";
  headers: string[];
  alignments: TableAlignment[];
  rows: string[][];
  columns: number;
};

export type LongformBlock = HeadingBlock | ParagraphBlock | ListBlock | TableBlock;

export type LongformSubsection = {
  heading: HeadingBlock | null;
  blocks: LongformBlock[];
};

export type LongformSection = {
  id: string | null;
  title: string | null;
  heading: HeadingBlock | null;
  intro: LongformBlock[];
  subsections: LongformSubsection[];
};

export type LongformFaqItem = { q: string; a: string };

export type ParsedLongform = {
  blocks: LongformBlock[];
  toc: Array<{ id: string; text: string }>;
  faq: LongformFaqItem[];
};

export function escapeHtml(value: unknown): string;
export function stripMarkdown(value: unknown): string;
export function slugifyHeading(value: unknown): string;
export function renderInlineMarkdown(value: unknown): string;
export function parseLongformMarkdown(markdown: unknown): ParsedLongform;
export function groupLongformSections(blocks: LongformBlock[]): LongformSection[];
