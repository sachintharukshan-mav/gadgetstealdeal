import { isLikelyAutomatedClick } from "../_bots.mjs";

interface Env {
  DB?: D1Database;
  ALIEXPRESS_FALLBACK_URL?: string;
  CLICK_EVENTS?: AnalyticsEngineDataset;
}

const isAllowed = (value: string) => {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      (url.hostname === "aliexpress.com" ||
        url.hostname.endsWith(".aliexpress.com") ||
        url.hostname === "s.click.aliexpress.com")
    );
  } catch {
    return false;
  }
};

const safeRedirect = (value: string) => {
  try {
    const url = new URL(value, "https://dealproven.com");
    if (!url.pathname.startsWith("/") || url.pathname.startsWith("//")) return "/price-drops/";
    return `${url.pathname}${url.search}`;
  } catch {
    return "/price-drops/";
  }
};

export const onRequestGet = async (context: { params: { id?: string }; env: Env; request: Request; waitUntil: (p: Promise<unknown>) => void }) => {
  // Never send click bots to AliExpress or count their requests as clicks.
  if (isLikelyAutomatedClick(context.request)) {
    return new Response("Not found", {
      status: 404,
      headers: {
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  const id = context.params.id;
  const requestUrl = new URL(context.request.url);
  const placement = requestUrl.searchParams.get("p")?.slice(0, 40) ?? "";
  const campaign = requestUrl.searchParams.get("src")?.slice(0, 40) ?? "";
  const fallback = safeRedirect(requestUrl.searchParams.get("fallback") || "/price-drops/");

  if (!id) return Response.redirect(new URL(fallback, requestUrl.origin).toString(), 302);

  if (!context.env.DB) {
    return new Response("Affiliate redirect is not configured yet.", { status: 503 });
  }

  let row: { affiliate_url: string | null; ali_express_url: string | null; category_slug: string | null; slug: string | null } | null = null;
  try {
    row = await context.env.DB.prepare(
      "SELECT affiliate_url, ali_express_url, category_slug, slug FROM products WHERE id = ? AND status = 'active'",
    )
      .bind(id)
      .first<{ affiliate_url: string | null; ali_express_url: string | null; category_slug: string | null; slug: string | null }>();
  } catch {
    return new Response("Product database is not ready.", { status: 503 });
  }

  const rawTarget = row?.affiliate_url || row?.ali_express_url || null;
  if (!row || !rawTarget || !isAllowed(rawTarget)) {
    const destination = row?.category_slug ? `/categories/${row.category_slug}/` : fallback;
    return Response.redirect(new URL(destination, requestUrl.origin).toString(), 302);
  }

  // Only valid, active products may create an analytics row.
  const country = context.request.headers.get("cf-ipcountry") ?? "";
  const referrer = context.request.headers.get("referer")?.slice(0, 500) ?? "";
  const userAgent = context.request.headers.get("user-agent")?.slice(0, 300) ?? "";

  context.waitUntil(
    (async () => {
      // Prefer Analytics Engine for click events (no D1 row-write cost).
      if (context.env.CLICK_EVENTS) {
        try {
          context.env.CLICK_EVENTS.writeDataPoint({
            blobs: [id, placement, campaign, country, referrer, row?.category_slug ?? ""],
            doubles: [1],
            indexes: [id],
          });
          return;
        } catch {
          // fall back to D1 below
        }
      }
      if (!context.env.DB) return;
      try {
        await context.env.DB.prepare(
          "INSERT INTO clicks (product_id, country, referrer, placement, campaign, user_agent) VALUES (?, ?, ?, ?, ?, ?)",
        )
          .bind(id, country, referrer, placement, campaign, userAgent)
          .run();
      } catch {
        try {
          await context.env.DB.prepare(
            "INSERT INTO clicks (product_id, country, referrer, placement, campaign) VALUES (?, ?, ?, ?, ?)",
          )
            .bind(id, country, referrer, placement, campaign)
            .run();
        } catch {
          try {
            await context.env.DB.prepare(
              "INSERT INTO clicks (product_id, country, referrer) VALUES (?, ?, ?)",
            )
              .bind(id, country, referrer)
              .run();
          } catch {
            // never block a click
          }
        }
      }
    })(),
  );

  const targetUrl = new URL(rawTarget);
  if (targetUrl.protocol === "http:") targetUrl.protocol = "https:";
  return new Response(null, {
    status: 302,
    headers: {
      Location: targetUrl.toString(),
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer-when-downgrade",
    },
  });
};
