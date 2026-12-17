const EXCLUDED_PREFIXES = ["/api/", "/go/"];

export const normalizeInternalUrl = (value) => {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return value;
  const match = value.match(/^([^?#]*)(.*)$/);
  const path = match?.[1] ?? value;
  const suffix = match?.[2] ?? "";
  if (path === "/" || path.endsWith("/")) return value;
  if (EXCLUDED_PREFIXES.some((prefix) => path.startsWith(prefix))) return value;
  if (/\.[a-z0-9]+$/i.test(path)) return value;
  return `${path}/${suffix}`;
};

export const normalizeHtmlInternalLinks = (html) =>
  html.replace(/(\s(?:href|action)=)(["'])(\/[^"']*)\2/g, (_match, attribute, quote, url) =>
    `${attribute}${quote}${normalizeInternalUrl(url)}${quote}`,
  );
