import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const base = process.env.BASE_URL || "http://127.0.0.1:4321";
const out = "screenshots";
await mkdir(out, { recursive: true });

const executablePath =
  process.env.CHROME_PATH ||
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ["--hide-scrollbars", "--disable-blink-features=AutomationControlled"],
});

const run = async (name, width, height) => {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    isMobile: width < 600,
    hasTouch: width < 600,
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36",
  });
  const page = await context.newPage();
  await page.goto(base, { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    window.scrollTo(0, document.body.scrollHeight);
    await new Promise((resolve) => setTimeout(resolve, 700));
    window.scrollTo(0, 0);
    await new Promise((resolve) => setTimeout(resolve, 200));
  });
  await page.screenshot({ path: `${out}/${name}-${width}.png`, fullPage: true });
  const metrics = await page.evaluate(() => {
    const box = (selector) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return {
        x: Math.round(rect.x * 100) / 100,
        y: Math.round(rect.y * 100) / 100,
        w: Math.round(rect.width * 100) / 100,
        h: Math.round(rect.height * 100) / 100,
        font: style.fontSize,
        lineHeight: style.lineHeight,
        color: style.color,
      };
    };
    return {
      viewport: { w: innerWidth, h: innerHeight },
      scrollWidth: document.documentElement.scrollWidth,
      scrollHeight: document.documentElement.scrollHeight,
      header: box("header"),
      ticker: box(".ticker"),
      wrap: box(".wrap"),
      h1: box("h1"),
      hero: box(".hero-card"),
      card: box(".product-card"),
      grid: box(".product-grid"),
      buy: box(".product-card .btn-primary"),
      title: box(".product-card-title"),
      footer: box("footer"),
    };
  });
  console.log(name, JSON.stringify(metrics, null, 2));
  await context.close();
};

await run("home", 1440, 900);
await run("home", 390, 844);
await browser.close();
