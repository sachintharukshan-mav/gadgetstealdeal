import { createClerkClient } from "@clerk/backend";

export interface AuthEnv {
  CLERK_SECRET_KEY?: string;
  SITE_URL?: string;
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });

export const requireUser = async (request: Request, env: AuthEnv) => {
  if (!env.CLERK_SECRET_KEY) {
    return { error: json({ ok: false, error: "Authentication is not configured." }, 503) };
  }

  const clerk = createClerkClient({ secretKey: env.CLERK_SECRET_KEY });
  try {
    const state = await clerk.authenticateRequest(request, {
      authorizedParties: [new URL(request.url).origin, env.SITE_URL].filter(Boolean) as string[],
    });
    if (state.status !== "signed-in") {
      return { error: json({ ok: false, error: "Sign in required." }, 401) };
    }
    const auth = state.toAuth();
    if (!auth?.userId) {
      return { error: json({ ok: false, error: "Sign in required." }, 401) };
    }
    return { clerk, userId: auth.userId };
  } catch {
    return { error: json({ ok: false, error: "Could not verify the session." }, 401) };
  }
};
