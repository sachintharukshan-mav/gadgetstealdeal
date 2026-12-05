interface Env {
  DB?: D1Database;
  ALIEXPRESS_FALLBACK_URL?: string;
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

export const onRequestGet = async (context: { params: { id?: string }; env: Env; request: Request; waitUntil: (p: Promise<unknown>) => void }) => {
  const id = context.params.id;
  if (!id) return new Response("Not found", { status: 404 });

  if (!context.env.DB) {
    return new Response("Affiliate redirect is not configured yet.", { status: 503 });
  }

  let row: { affiliate_url: string | null; ali_express_url: string | null } | null = null;
  try {
    row = await context.env.DB.prepare(
      "SELECT affiliate_url, ali_express_url FROM products WHERE id = ? AND status = 'active'",
    )
      .bind(id)
      .first<{ affiliate_url: string | null; ali_express_url: string | null }>();
  } catch {
    return new Response("Product database is not ready.", { status: 503 });
  }

  if (!row) return new Response("Product not found", { status: 404 });

  const rawTarget = row.affiliate_url || row.ali_express_url;
  if (!rawTarget || !isAllowed(rawTarget)) {
    return new Response("No valid affiliate link for this product.", { status: 404 });
  }
  const targetUrl = new URL(rawTarget);
  if (targetUrl.protocol === "http:") targetUrl.protocol = "https:";
  const target = targetUrl.toString();

  const country = context.request.headers.get("cf-ipcountry") ?? "";
  context.waitUntil(
    context.env.DB.prepare("INSERT INTO clicks (product_id, country, referrer) VALUES (?, ?, ?)")
      .bind(id, country, context.request.headers.get("referer")?.slice(0, 500) ?? "")
      .run()
      .catch(() => undefined),
  );

  return new Response(null, {
    status: 302,
    headers: {
      Location: target,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer-when-downgrade",
    },
  });
};
