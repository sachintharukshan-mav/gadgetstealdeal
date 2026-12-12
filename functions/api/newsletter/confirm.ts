interface Env {
  DB?: D1Database;
}

export const onRequestGet = async (context: { request: Request; env: Env }) => {
  const { request, env } = context;
  const token = new URL(request.url).searchParams.get("token");
  if (!token || !env.DB) return new Response("Invalid confirmation link.", { status: 400 });

  let status: string | undefined;
  try {
    const row = await env.DB.prepare("SELECT status FROM newsletter_subscribers WHERE token = ?")
      .bind(token)
      .first<{ status?: string }>();
    status = row?.status;
  } catch {
    return new Response("Could not confirm the subscription right now.", { status: 503 });
  }

  if (status === "confirmed") {
    return Response.redirect(`${new URL(request.url).origin}/newsletter?confirmed=1`, 303);
  }
  if (status === "unsubscribed") {
    return Response.redirect(`${new URL(request.url).origin}/newsletter?unsubscribed=1`, 303);
  }
  if (status !== "pending") {
    return new Response("This confirmation link is invalid.", { status: 400 });
  }

  const result = await env.DB.prepare(
    "UPDATE newsletter_subscribers SET status = 'confirmed', confirmed_at = datetime('now') WHERE token = ? AND status = 'pending'",
  )
    .bind(token)
    .run();

  if (!result.success) return new Response("Could not confirm the subscription right now.", { status: 503 });
  return Response.redirect(`${new URL(request.url).origin}/newsletter?confirmed=1`, 303);
};
