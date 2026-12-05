interface Env {
  DB?: D1Database;
  RESEND_API_KEY?: string;
  CONTACT_TO?: string;
  CONTACT_FROM?: string;
  TURNSTILE_SECRET_KEY?: string;
}

const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const onRequestPost = async (context: {
  request: Request;
  env: Env;
  waitUntil: (p: Promise<unknown>) => void;
}) => {
  const form = await context.request.formData();
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const topic = String(form.get("topic") ?? "").trim().slice(0, 120);
  const message = String(form.get("message") ?? "").trim().slice(0, 5000);

  if (!validEmail(email) || message.length < 5) {
    return new Response("Please enter a valid email address and message.", { status: 400 });
  }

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
    if (!result.success) return new Response("Verification failed.", { status: 400 });
  }

  if (context.env.DB) {
    try {
      await context.env.DB.prepare(
        "INSERT INTO contact_messages (id, name, email, topic, message) VALUES (?, ?, ?, ?, ?)",
      )
        .bind(crypto.randomUUID(), name, email, topic, message)
        .run();
    } catch (error) {
      console.error("contact insert failed", error);
    }
  }

  if (context.env.RESEND_API_KEY) {
    const to = context.env.CONTACT_TO || "hello@gadgetstealdeal.com";
    const from = context.env.CONTACT_FROM || "GadgetStealDeal <site@gadgetstealdeal.com>";
    context.waitUntil(
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${context.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [to],
          reply_to: email,
          subject: `[GadgetStealDeal] ${topic || "Contact form"}`,
          text: `${name} <${email}>\n\n${message}`,
        }),
      }).catch(() => undefined),
    );
  }

  return Response.redirect(`${new URL(context.request.url).origin}/contact?sent=1`, 303);
};
