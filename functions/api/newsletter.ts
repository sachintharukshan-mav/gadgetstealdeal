interface Env {
  DB?: D1Database;
  RESEND_API_KEY?: string;
  NEWSLETTER_FROM?: string;
  TURNSTILE_SECRET_KEY?: string;
}

const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const redirect = (request: Request, params: Record<string, string>) => {
  const url = new URL("/newsletter", request.url);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return Response.redirect(url.toString(), 303);
};

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const { request, env } = context;
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!validEmail(email)) return redirect(request, { error: "invalid-email" });

  const turnstileToken = String(form.get("cf-turnstile-response") ?? "");
  if (env.TURNSTILE_SECRET_KEY) {
    try {
      const verify = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        body: new URLSearchParams({
          secret: env.TURNSTILE_SECRET_KEY,
          response: turnstileToken,
          remoteip: request.headers.get("cf-connecting-ip") ?? "",
        }),
      });
      const result = (await verify.json()) as { success?: boolean };
      if (!verify.ok || !result.success) return redirect(request, { error: "verification" });
    } catch {
      return redirect(request, { error: "verification" });
    }
  }

  if (!env.DB) return redirect(request, { error: "unavailable" });

  let existing: { status?: string } | null = null;
  try {
    existing = await env.DB.prepare("SELECT status FROM newsletter_subscribers WHERE email = ?")
      .bind(email)
      .first<{ status?: string }>();
  } catch (error) {
    console.error("newsletter lookup failed", error);
    return redirect(request, { error: "storage" });
  }

  if (existing?.status === "confirmed") return redirect(request, { already: "1" });
  if (!env.RESEND_API_KEY) return redirect(request, { error: "unavailable" });

  const token = crypto.randomUUID();
  try {
    const result = await env.DB.prepare(
      "INSERT INTO newsletter_subscribers (id, email, status, token, source) VALUES (?, ?, 'pending', ?, 'site') ON CONFLICT(email) DO UPDATE SET token = excluded.token, status = 'pending', confirmed_at = NULL, unsubscribed_at = NULL, source = 'site'",
    )
      .bind(crypto.randomUUID(), email, token)
      .run();
    if (!result.success) throw new Error("D1 did not persist the subscriber");
  } catch (error) {
    console.error("newsletter insert failed", error);
    return redirect(request, { error: "storage" });
  }

  const origin = new URL(request.url).origin;
  const from = env.NEWSLETTER_FROM || "GadgetStealDeal <newsletter@gadgetstealdeal.com>";
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: "Confirm your GadgetStealDeal newsletter",
        html: `<p>One click to confirm your subscription:</p><p><a href="${origin}/api/newsletter/confirm?token=${encodeURIComponent(token)}">Confirm subscription</a></p><p>If you did not ask for this, ignore the email.</p><p><a href="${origin}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}">Unsubscribe</a></p>`,
      }),
    });
    if (!response.ok) {
      console.error("newsletter confirmation email rejected", response.status, await response.text());
      return redirect(request, { error: "email" });
    }
  } catch (error) {
    console.error("newsletter confirmation email failed", error);
    return redirect(request, { error: "email" });
  }

  return redirect(request, { subscribed: "1" });
};
