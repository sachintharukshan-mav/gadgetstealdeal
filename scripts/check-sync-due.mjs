import { appendFileSync } from "node:fs";
import { isSyncDue } from "./lib/sync-plan.mjs";

if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(".env");
  } catch {
    // Environment variables are already supplied in CI.
  }
}

const setDue = (due, reason) => {
  const value = due ? "true" : "false";
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `due=${value}\n`);
  console.log(`${due ? "Sync due" : "Sync not due"}: ${reason}`);
};

if (process.env.GITHUB_EVENT_NAME === "workflow_dispatch") {
  setDue(true, "manual dispatch");
  process.exit(0);
}

const account = process.env.CF_ACCOUNT_ID || "";
const database = process.env.CF_D1_DATABASE_ID || "";
const token = process.env.CF_API_TOKEN || "";
if (!account || !database || !token) {
  setDue(true, "Cloudflare credentials are unavailable; the sync step will report the configuration error");
  process.exit(0);
}

try {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${database}/query`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ sql: "SELECT value FROM settings WHERE key = 'last_price_check'" }),
    },
  );
  const json = await response.json();
  if (!response.ok || !json.success) throw new Error(JSON.stringify(json.errors || json));
  const lastChecked = json.result?.[0]?.results?.[0]?.value || null;
  const intervalHours = Number(process.env.SYNC_INTERVAL_HOURS || 6) || 6;
  setDue(isSyncDue(lastChecked, new Date().toISOString(), intervalHours), `last check ${lastChecked || "never"}`);
} catch (error) {
  // A scheduling probe must not suppress a needed retry when D1 cannot be read.
  setDue(true, `could not read the previous check (${String(error.message || error)})`);
}
