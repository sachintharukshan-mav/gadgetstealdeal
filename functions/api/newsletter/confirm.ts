interface Env {
  DB?: D1Database;
}

export const onRequestGet = async (context: {
  request: Request;
  env: Env;
}) => {
  const token = new URL(context.request.url).searchParams.get("token");
  if (!token || !context.env.DB) {
    return new Response("Invalid confirmation link.", { status: 400 });
  }

  const result = await context.env.DB.prepare(
    "UPDATE newsletter_subscribers SET status = 'confirmed', confirmed_at = datetime('now') WHERE token = ? AND status = 'pending'",
  )
    .bind(token)
    .run();

  if (!result.success || result.meta.changes === 0) {
    return new Response("This confirmation link is invalid or has already been used.", { status: 400 });
  }

  return Response.redirect(`${new URL(context.request.url).origin}/newsletter?confirmed=1`, 303);
};
