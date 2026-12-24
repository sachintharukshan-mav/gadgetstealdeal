// Reads accepted outbound clicks from Analytics Engine (gsd_clicks).
// Usage: node scripts/click-report.mjs [--days=7] [--json]
// Requires CF_ACCOUNT_ID and CF_API_TOKEN in the environment or .env.
import { readFileSync } from "node:fs";

if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(".env");
  } catch {
    // Environment variables may already be supplied by CI or the shell.
  }
}

const args = process.argv.slice(2);
const argValue = (name, fallback) => {
  const prefixed = args.find((arg) => arg.startsWith(`--${name}=`));
  return prefixed ? prefixed.slice(name.length + 3) : fallback;
};
const days = Math.max(1, Math.min(90, Number(argValue("days", "7")) || 7));
const asJson = args.includes("--json");
const account = process.env.CF_ACCOUNT_ID || "";
const token = process.env.CF_API_TOKEN || "";
const database = process.env.CF_D1_DATABASE_ID || "";

if (!account || !token) {
  console.error("Missing CF_ACCOUNT_ID or CF_API_TOKEN.");
  process.exit(1);
}

const aeQuery = async (sql) => {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${account}/analytics_engine/sql`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "text/plain" },
      body: sql,
    },
  );
  const text = await response.text();
  if (!response.ok) throw new Error(`Analytics Engine HTTP ${response.status}: ${text.slice(0, 400)}`);
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`Analytics Engine returned non-JSON: ${text.slice(0, 300)}`);
  }
  return parsed.data ?? [];
};

const d1Query = async (sql) => {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${database}/query`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ sql }),
    },
  );
  const json = await response.json();
  if (!json.success) throw new Error(JSON.stringify(json.errors || json));
  return json.result?.[0]?.results ?? [];
};

const windowSql = `timestamp >= NOW() - INTERVAL '${days}' DAY`;

try {
  const [summaryRows, dayRows, placementRows, countryRows, productRows, recentRows] = await Promise.all([
    aeQuery(
      `SELECT count() AS clicks, count(DISTINCT index1) AS products, min(timestamp) AS first_click, max(timestamp) AS last_click FROM gsd_clicks WHERE ${windowSql}`,
    ),
    aeQuery(
      `SELECT toDate(timestamp) AS day, count() AS clicks FROM gsd_clicks WHERE ${windowSql} GROUP BY day ORDER BY day`,
    ),
    aeQuery(
      `SELECT blob2 AS placement, count() AS clicks FROM gsd_clicks WHERE ${windowSql} GROUP BY placement ORDER BY clicks DESC LIMIT 12`,
    ),
    aeQuery(
      `SELECT blob4 AS country, count() AS clicks FROM gsd_clicks WHERE ${windowSql} GROUP BY country ORDER BY clicks DESC LIMIT 12`,
    ),
    aeQuery(
      `SELECT blob1 AS product_id, count() AS clicks, count(DISTINCT blob4) AS countries FROM gsd_clicks WHERE ${windowSql} GROUP BY product_id ORDER BY clicks DESC LIMIT 12`,
    ),
    aeQuery(
      `SELECT timestamp, blob1 AS product_id, blob2 AS placement, blob4 AS country, blob5 AS referrer FROM gsd_clicks WHERE ${windowSql} ORDER BY timestamp DESC LIMIT 15`,
    ),
  ]);

  let d1Clicks = null;
  if (database) {
    try {
      const rows = await d1Query("SELECT COUNT(*) AS n FROM clicks");
      d1Clicks = Number(rows[0]?.n ?? 0);
    } catch (error) {
      d1Clicks = `unavailable (${String(error.message || error).slice(0, 120)})`;
    }
  }

  const report = {
    days,
    summary: summaryRows[0] ?? { clicks: "0", products: "0", first_click: null, last_click: null },
    byDay: dayRows,
    byPlacement: placementRows,
    byCountry: countryRows,
    topProducts: productRows,
    recent: recentRows,
    d1Clicks,
  };

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    const summary = report.summary;
    console.log(`DealProven accepted clicks — last ${days} day(s) (Analytics Engine gsd_clicks)`);
    console.log(`Clicks: ${summary.clicks ?? 0} | Distinct products: ${summary.products ?? 0}`);
    if (summary.first_click) console.log(`Window activity: ${summary.first_click} → ${summary.last_click}`);
    if (d1Clicks !== null) console.log(`Legacy D1 clicks table rows: ${d1Clicks} (should stay 0)`);
    const section = (title, rows, columns) => {
      console.log(`\n${title}`);
      if (!rows.length) return console.log("  (none)");
      for (const row of rows) console.log("  " + columns.map((column) => `${column}: ${row[column]}`).join(" | "));
    };
    section("By day", report.byDay, ["day", "clicks"]);
    section("By placement", report.byPlacement, ["placement", "clicks"]);
    section("By country", report.byCountry, ["country", "clicks"]);
    section("Top products", report.topProducts, ["product_id", "clicks", "countries"]);
    console.log("\nRecent clicks");
    if (!report.recent.length) console.log("  (none)");
    for (const row of report.recent) {
      console.log(`  ${row.timestamp} | ${row.product_id} | ${row.placement} | ${row.country} | ${row.referrer}`);
    }
  }
} catch (error) {
  console.error(String(error.message || error));
  process.exit(1);
}
