interface Env {
  DB?: D1Database;
  RESEND_API_KEY?: string;
  NEWSLETTER_FROM?: string;
  TURNSTILE_SECRET_KEY?: string;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });

const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const onRequestPost = async (context: {
  request: Request;
  env: Env;
  waitUntil: (p: Promise<unknown>) => void;
}) => {
  const form = await context.request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!validEmail(email)) return json({ ok: false, error: "Enter a valid email address." }, 400);

  const turnstileToken = String(form.get("cf-turnstile-response") ?? "");
  if (context.env.TURNSTILE_SECRET_KEY) {
    const verify = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({
        secret: context.env.TURNSTILE_SECRET_KEY,
        response: turnstileToken,
        remoteip: context.request.headers.get("cf-connecting-ip") ?? "",
      }),
    });
    const result = (await verify.json()) as { success?: boolean };
    if (!result.success) return json({ ok: false, error: "Please complete the verification." }, 400);
  }

  const token = crypto.randomUUID();
  if (context.env.DB) {
    try {
      await context.env.DB.prepare(
        "INSERT INTO newsletter_subscribers (id, email, status, token, source) VALUES (?, ?, 'pending', ?, 'site') ON CONFLICT(email) DO UPDATE SET token = excluded.token, status = CASE WHEN newsletter_subscribers.status = 'confirmed' THEN 'confirmed' ELSE 'pending' END",
      )
        .bind(crypto.randomUUID(), email, token)
        .run();
    } catch (error) {
      console.error("newsletter insert failed", error);
    }
  }

  if (context.env.RESEND_API_KEY) {
    const origin = new URL(context.request.url).origin;
    const from = context.env.NEWSLETTER_FROM || "GadgetStealDeal <newsletter@gadgetstealdeal.com>";
    context.waitUntil(
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${context.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [email],
          subject: "Confirm your GadgetStealDeal newsletter",
          html: `<p>One click to confirm your subscription:</p><p><a href="${origin}/api/newsletter/confirm?token=${encodeURIComponent(token)}">Confirm subscription</a></p><p>If you did not ask for this, ignore the email.</p>`,
        }),
      }).catch(() => undefined),
    );
  }

  return Response.redirect(`${new URL(context.request.url).origin}/newsletter?subscribed=1`, 303);
};
