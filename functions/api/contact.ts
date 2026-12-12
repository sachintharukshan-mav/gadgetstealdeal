interface Env {
  DB?: D1Database;
  RESEND_API_KEY?: string;
  CONTACT_TO?: string;
  CONTACT_FROM?: string;
  TURNSTILE_SECRET_KEY?: string;
}

const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const redirect = (request: Request, params: Record<string, string>) => {
  const url = new URL("/contact", request.url);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return Response.redirect(url.toString(), 303);
};

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const { request, env } = context;
  const form = await request.formData();
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const topic = String(form.get("topic") ?? "").trim().slice(0, 120);
  const message = String(form.get("message") ?? "").trim().slice(0, 5000);

  if (!validEmail(email) || message.length < 5) return redirect(request, { error: "invalid" });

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

  let stored = false;
  let delivered = false;

  if (env.DB) {
    try {
      const result = await env.DB.prepare(
        "INSERT INTO contact_messages (id, name, email, topic, message) VALUES (?, ?, ?, ?, ?)",
      )
        .bind(crypto.randomUUID(), name, email, topic, message)
        .run();
      stored = result.success;
    } catch (error) {
      console.error("contact insert failed", error);
    }
  }

  if (env.RESEND_API_KEY) {
    const to = env.CONTACT_TO || "hello@gadgetstealdeal.com";
    const from = env.CONTACT_FROM || "GadgetStealDeal <site@gadgetstealdeal.com>";
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [to],
          reply_to: email,
          subject: `[GadgetStealDeal] ${topic || "Contact form"}`,
          text: `${name} <${email}>\n\n${message}`,
        }),
      });
      delivered = response.ok;
      if (!response.ok) console.error("contact email rejected", response.status, await response.text());
    } catch (error) {
      console.error("contact email failed", error);
    }
  }

  // A stored message is a real submission even if the email provider is down;
  // a delivered email is also sufficient when D1 is unavailable. Never claim
  // success when both paths failed.
  if (!stored && !delivered) return redirect(request, { error: "delivery" });
  return redirect(request, { sent: "1" });
};
