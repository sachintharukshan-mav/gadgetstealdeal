interface Env {
  DB?: D1Database;
}

const unsubscribe = async (request: Request, env: Env) => {
  const url = new URL(request.url);
  let token = url.searchParams.get("token");
  if (request.method === "POST") {
    const form = await request.formData().catch(() => null);
    token = String(form?.get("token") ?? token ?? "") || null;
  }
  if (!token || !env.DB) return "invalid" as const;

  try {
    const row = await env.DB.prepare("SELECT status FROM newsletter_subscribers WHERE token = ?")
      .bind(token)
      .first<{ status?: string }>();
    if (!row?.status) return "invalid" as const;
    if (row.status !== "unsubscribed") {
      const result = await env.DB.prepare(
        "UPDATE newsletter_subscribers SET status = 'unsubscribed', unsubscribed_at = datetime('now') WHERE token = ?",
      )
        .bind(token)
        .run();
      if (!result.success) return "error" as const;
    }
    return "ok" as const;
  } catch {
    return "error" as const;
  }
};

export const onRequestGet = async (context: { request: Request; env: Env }) => {
  const result = await unsubscribe(context.request, context.env);
  if (result === "invalid") return new Response("This unsubscribe link is invalid.", { status: 400 });
  if (result === "error") return new Response("Could not unsubscribe right now.", { status: 503 });
  return Response.redirect(`${new URL(context.request.url).origin}/newsletter?unsubscribed=1`, 303);
};

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const result = await unsubscribe(context.request, context.env);
  if (result === "invalid") return new Response("Invalid unsubscribe token.", { status: 400 });
  if (result === "error") return new Response("Could not unsubscribe right now.", { status: 503 });
  return new Response("Unsubscribed.", { status: 200 });
};
