import { json, requireUser, type AuthEnv } from "../_auth";

interface Env extends AuthEnv {
  DB?: D1Database;
}

const list = async (db: D1Database, userId: string) => {
  const result = await db
    .prepare(
      `SELECT a.id, a.product_id, a.target_price, a.active, a.last_notified_at,
              p.title, p.slug, p.main_image_url, p.price
       FROM price_alerts a
       JOIN products p ON p.id = a.product_id
       WHERE a.user_id = ?
       ORDER BY a.created_at DESC`,
    )
    .bind(userId)
    .all();
  return result.results ?? [];
};

export const onRequestGet = async (context: { request: Request; env: Env }) => {
  const auth = await requireUser(context.request, context.env);
  if ("error" in auth) return auth.error;
  if (!context.env.DB) return json({ ok: false, error: "Database not configured." }, 503);
  return json({ ok: true, alerts: await list(context.env.DB, auth.userId) });
};

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const auth = await requireUser(context.request, context.env);
  if ("error" in auth) return auth.error;
  if (!context.env.DB) return json({ ok: false, error: "Database not configured." }, 503);

  const body = (await context.request.json().catch(() => null)) as {
    productId?: string;
    targetPrice?: number | string | null;
  } | null;
  const productId = body?.productId;
  const target = body?.targetPrice == null ? null : Number(body.targetPrice);
  if (!productId) return json({ ok: false, error: "productId is required." }, 400);
  if (target != null && (!Number.isFinite(target) || target <= 0)) {
    return json({ ok: false, error: "Enter a valid target price." }, 400);
  }

  const product = await context.env.DB.prepare("SELECT id FROM products WHERE id = ? AND status = 'active'")
    .bind(productId)
    .first<{ id: string }>();
  if (!product) return json({ ok: false, error: "Unknown product." }, 404);

  const id = crypto.randomUUID();
  await context.env.DB.prepare(
    `INSERT INTO price_alerts (id, user_id, product_id, target_price)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, product_id) DO UPDATE SET target_price = excluded.target_price, active = 1`,
  )
    .bind(id, auth.userId, productId, target)
    .run();

  return json({ ok: true, alerts: await list(context.env.DB, auth.userId) });
};

export const onRequestDelete = async (context: { request: Request; env: Env }) => {
  const auth = await requireUser(context.request, context.env);
  if ("error" in auth) return auth.error;
  if (!context.env.DB) return json({ ok: false, error: "Database not configured." }, 503);

  const id = new URL(context.request.url).searchParams.get("id");
  if (!id) return json({ ok: false, error: "id is required." }, 400);
  await context.env.DB.prepare("DELETE FROM price_alerts WHERE id = ? AND user_id = ?")
    .bind(id, auth.userId)
    .run();
  return json({ ok: true, alerts: await list(context.env.DB, auth.userId) });
};
