import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const base = process.env.BASE_URL || "http://127.0.0.1:4321";
const out = "screenshots";
await mkdir(out, { recursive: true });

const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
  args: ["--hide-scrollbars", "--disable-blink-features=AutomationControlled"],
});

const pages = [
  ["category-coffee", "/categories/coffee-makers"],
  ["product-ninja", "/products/ninja-cm371-coffee-maker"],
  ["categories-index", "/categories"],
];

for (const [name, path] of pages) {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      isMobile: width < 600,
      hasTouch: width < 600,
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36",
    });
    const page = await context.newPage();
    await page.goto(base + path, { waitUntil: "networkidle" });
    await page.evaluate(async () => {
      const height = document.body.scrollHeight;
      for (let y = 0; y < height; y += 700) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 80));
      }
      window.scrollTo(0, 0);
    });
    await page.screenshot({ path: `${out}/${name}-${width}.png`, fullPage: true });
    const metrics = await page.evaluate(() => {
      const box = (selector) => {
        const el = document.querySelector(selector);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) };
      };
      return {
        w: innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        scrollHeight: document.documentElement.scrollHeight,
        h1: box("h1"),
        hero: box(".cat-hero, .product-layout"),
        card: box(".product-card"),
        footer: box("footer"),
      };
    });
    console.log(name, width, JSON.stringify(metrics));
    await context.close();
  }
}

await browser.close();
