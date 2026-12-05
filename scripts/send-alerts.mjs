const CF_ACCOUNT = process.env.CF_ACCOUNT_ID || "";
const CF_D1 = process.env.CF_D1_DATABASE_ID || "";
const CF_TOKEN = process.env.CF_API_TOKEN || "";
const RESEND_API_KEY = process.env.RESEND_API_KEY || "";
const FROM = process.env.ALERTS_FROM || "GadgetStealDeal <alerts@gadgetstealdeal.com>";
const SITE = process.env.SITE_URL || "https://gadgetstealdeal.com";

if (!CF_ACCOUNT || !CF_D1 || !CF_TOKEN) {
  console.error("Missing Cloudflare D1 credentials.");
  process.exit(1);
}

const d1Query = async (sql) => {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT}/d1/database/${CF_D1}/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CF_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sql }),
    },
  );
  const json = await response.json();
  if (!json.success) throw new Error(JSON.stringify(json.errors || json));
  return json.result?.[0]?.results ?? [];
};

const escape = (value) => String(value ?? "").replace(/[<>&]/g, (char) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[char]);

const money = (value) =>
  value == null
    ? "the target price"
    : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(value));

const rows = await d1Query(`
  SELECT a.id AS alert_id, a.user_id, a.target_price, a.last_notified_at,
         p.id AS product_id, p.title, p.price, p.slug,
         pr.email
  FROM price_alerts a
  JOIN products p ON p.id = a.product_id
  JOIN profiles pr ON pr.id = a.user_id
  WHERE a.active = 1
    AND pr.email IS NOT NULL
    AND p.status = 'active'
    AND p.price IS NOT NULL
    AND (
      (a.target_price IS NOT NULL AND p.price <= a.target_price)
      OR (
        a.target_price IS NULL
        AND p.last_price_change_at IS NOT NULL
        AND p.last_price_change_at > COALESCE(a.last_notified_at, '1970-01-01T00:00:00Z')
      )
    )
    AND (a.last_notified_at IS NULL OR a.last_notified_at < datetime('now', '-6 days'))
  ORDER BY a.user_id, p.price ASC
`);

if (!rows.length) {
  console.log("No alerts to send.");
  process.exit(0);
}

const groups = new Map();
for (const row of rows) {
  if (!groups.has(row.user_id)) groups.set(row.user_id, { email: row.email, items: [] });
  groups.get(row.user_id).items.push(row);
}

if (!RESEND_API_KEY) {
  console.log(`Found ${groups.size} users with alerts, but RESEND_API_KEY is not set. Nothing sent.`);
  process.exit(0);
}

for (const [, group] of groups) {
  const items = group.items
    .map(
      (item) => `<tr>
        <td style="padding:12px 0;border-bottom:1px solid #e5e7eb">
          <a href="${SITE}/products/${item.slug}" style="color:#0f1f3d;font-weight:700;text-decoration:none">${escape(item.title)}</a><br>
          <span style="color:#64748b;font-size:13px">Now ${money(item.price)}${item.target_price == null ? "" : ` · target ${money(item.target_price)}`}</span>
        </td>
      </tr>`,
    )
    .join("");

  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#334155">
    <p style="font-size:13px;color:#ff6a13;font-weight:700;text-transform:uppercase;letter-spacing:.05em">GadgetStealDeal</p>
    <h1 style="font-size:24px;color:#0f1f3d">Your saved deals reached the target</h1>
    <p>One weekly check of the deals you saved. Prices are the last figure we recorded; confirm on AliExpress.</p>
    <table style="width:100%;border-collapse:collapse">${items}</table>
    <p style="margin-top:24px"><a href="${SITE}/account" style="background:#ff6a13;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:700">Open your account</a></p>
    <p style="font-size:12px;color:#64748b">You are receiving this because you set a price alert. Manage alerts in your account.</p>
  </div>`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM,
      to: [group.email],
      subject: "Your GadgetStealDeal price alerts",
      html,
    }),
  });

  if (!response.ok) {
    console.error(`Email failed for ${group.email}: ${response.status}`);
    continue;
  }

  const ids = group.items.map((item) => `'${String(item.alert_id).replace(/'/g, "''")}'`).join(",");
  await d1Query(
    `UPDATE price_alerts SET last_notified_at = datetime('now') WHERE id IN (${ids})`,
  ).catch(() => undefined);
  console.log(`Sent ${group.items.length} alert(s) to ${group.email}`);
}
