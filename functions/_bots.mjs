// Outbound affiliate links (/go/) are not for crawlers. Search and social
// crawlers should never hit them (robots.txt also disallows /go/), but some
// ignore it and inflate click statistics or generate invalid AliExpress
// redirects. Keep this list narrow enough to allow real in-app browsers.
const BOT_USER_AGENT = new RegExp(
  [
    // Search, social and AI crawlers
    "googlebot",
    "bingbot",
    "bingpreview",
    "adbot",
    "applebot",
    "amazonbot",
    "bytespider",
    "petalbot",
    "yandexbot",
    "baiduspider",
    "duckduckbot",
    "slurp",
    "sogou",
    "exabot",
    "yeti",
    "naver",
    "gptbot",
    "oai-searchbot",
    "chatgpt-user",
    "claudebot",
    "claude-web",
    "anthropic",
    "perplexitybot",
    "ccbot",
    "meta-externalagent",
    "facebookexternalhit",
    "twitterbot",
    "linkedinbot",
    "slackbot",
    "discordbot",
    "telegrambot",
    "pinterestbot",
    "embedly",
    "quora link preview",
    "outbrain",
    "vkshare",
    "crawler",
    "crawling",
    "spider",
    "scraper",
    "archiver",
    "headless",
    "phantomjs",
    "puppeteer",
    "playwright",
    "lighthouse",
    "pagespeed",
    // Command-line, library and monitoring clients
    "curl/",
    "wget/",
    "python",
    "java/",
    "go-http-client",
    "okhttp",
    "httpclient",
    "axios",
    "node-fetch",
    "undici",
    "scrapy",
    "nginx-ssl",
    "ahrefs",
    "semrush",
    "mj12",
    "screaming frog",
    "w3c_validator",
    "pingdom",
    "statuscake",
    "site24x7",
    "uptime",
    "datadog",
    "newrelic",
    // Generic crawler names such as SomeBot/1.0, without matching device
    // brand names that merely end in "bot" (for example CUBOT phones).
    "bot[/;)]",
  ].join("|"),
  "i",
);

export const VISIT_COOKIE_NAME = "dp_visit";
const SITE_HOSTS = new Set(["dealproven.com", "www.dealproven.com"]);

/** @param {Pick<Request, "headers">} request */
export const isLikelyBot = (request) => {
  const headers = request.headers;
  const userAgent = headers.get("user-agent")?.trim() ?? "";
  if (!userAgent || BOT_USER_AGENT.test(userAgent)) return true;

  // Real link clicks are top-level document navigations. Browsers that send
  // Fetch Metadata headers will include these; fall back to the user agent for
  // older or in-app browsers that omit them.
  const mode = headers.get("sec-fetch-mode");
  if (mode && mode !== "navigate") return true;
  const destination = headers.get("sec-fetch-dest");
  if (destination && destination !== "document") return true;
  const purpose = headers.get("sec-purpose");
  if (purpose && /prefetch|prerender/i.test(purpose)) return true;

  const accept = headers.get("accept");
  if (accept && !accept.includes("text/html")) return true;

  return false;
};

/** Cookie is set by BaseLayout's inline script, so it requires page JS. */
export const hasVisitCookie = (request) => {
  const cookie = request.headers.get("cookie") ?? "";
  return new RegExp(`(?:^|;\\s*)${VISIT_COOKIE_NAME}=[A-Za-z0-9_-]{16,80}(?:;|$)`).test(cookie);
};

/** Clicks must come from a rendered deal page, not from /go/ or another site. */
export const hasSameOriginReferrer = (request) => {
  const referrer = request.headers.get("referer")?.trim();
  if (!referrer) return false;
  try {
    const url = new URL(referrer);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    if (!SITE_HOSTS.has(url.hostname.toLowerCase())) return false;
    return !url.pathname.startsWith("/go/") && url.pathname !== "/go";
  } catch {
    return false;
  }
};

/**
 * Layered check for /go/: crawler heuristics, a first-party visit cookie set
 * by page JS, and a same-origin referring page. The cookie blocks HTTP click
 * bots that spoof Chrome/Firefox headers and referrers but never render a page.
 * @param {Pick<Request, "headers">} request
 */
export const isLikelyAutomatedClick = (request) => {
  if (isLikelyBot(request)) return true;
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") return true;
  if (!hasSameOriginReferrer(request)) return true;
  if (!hasVisitCookie(request)) return true;
  return false;
};
