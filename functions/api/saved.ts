import { json, requireUser, type AuthEnv } from "../_auth";

interface Env extends AuthEnv {
  DB?: D1Database;
}

const readIds = async (db: D1Database, userId: string) => {
  const result = await db
    .prepare("SELECT product_id FROM saved_products WHERE user_id = ? ORDER BY created_at DESC")
    .bind(userId)
    .all<{ product_id: string }>();
  return (result.results ?? []).map((row: { product_id: string }) => row.product_id);
};

export const onRequestGet = async (context: { request: Request; env: Env }) => {
  const auth = await requireUser(context.request, context.env);
  if ("error" in auth) return auth.error;
  if (!context.env.DB) return json({ ok: false, error: "Database not configured." }, 503);
  const ids = await readIds(context.env.DB, auth.userId);
  return json({ ok: true, ids });
};

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const auth = await requireUser(context.request, context.env);
  if ("error" in auth) return auth.error;
  if (!context.env.DB) return json({ ok: false, error: "Database not configured." }, 503);

  const body = (await context.request.json().catch(() => null)) as { productId?: string } | null;
  const productId = body?.productId;
  if (!productId) return json({ ok: false, error: "productId is required." }, 400);

  const product = await context.env.DB.prepare("SELECT id FROM products WHERE id = ? AND status = 'active'")
    .bind(productId)
    .first<{ id: string }>();
  if (!product) return json({ ok: false, error: "Unknown product." }, 404);

  await context.env.DB.prepare(
    "INSERT OR IGNORE INTO saved_products (user_id, product_id) VALUES (?, ?)",
  )
    .bind(auth.userId, productId)
    .run();

  return json({ ok: true, ids: await readIds(context.env.DB, auth.userId) });
};

export const onRequestDelete = async (context: { request: Request; env: Env }) => {
  const auth = await requireUser(context.request, context.env);
  if ("error" in auth) return auth.error;
  if (!context.env.DB) return json({ ok: false, error: "Database not configured." }, 503);

  const productId = new URL(context.request.url).searchParams.get("productId");
  if (!productId) return json({ ok: false, error: "productId is required." }, 400);

  await context.env.DB.prepare("DELETE FROM saved_products WHERE user_id = ? AND product_id = ?")
    .bind(auth.userId, productId)
    .run();

  return json({ ok: true, ids: await readIds(context.env.DB, auth.userId) });
};
