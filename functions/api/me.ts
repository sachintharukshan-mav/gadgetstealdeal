import { json, requireUser, type AuthEnv } from "../_auth";

interface Env extends AuthEnv {
  DB?: D1Database;
}

export const onRequestGet = async (context: { request: Request; env: Env }) => {
  const auth = await requireUser(context.request, context.env);
  if ("error" in auth) return auth.error;

  let email: string | null = null;
  let name: string | null = null;
  try {
    const user = await auth.clerk.users.getUser(auth.userId);
    const primary =
      user.emailAddresses?.find((item) => item.id === user.primaryEmailAddressId) ??
      user.emailAddresses?.[0];
    email = primary?.emailAddress ?? null;
    name = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || null;
  } catch {
    // The session is valid even if the profile lookup is temporarily unavailable.
  }

  if (context.env.DB) {
    try {
      await context.env.DB.prepare(
        "INSERT INTO profiles (id, email, name) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET email = excluded.email, name = excluded.name, updated_at = datetime('now')",
      )
        .bind(auth.userId, email, name)
        .run();
    } catch (error) {
      console.error("profile upsert failed", error);
    }
  }

  return json({ ok: true, user: { id: auth.userId, email, name } });
};
