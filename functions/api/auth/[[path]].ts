export const onRequest = async () =>
  new Response(
    "Account authentication is not connected yet. Add Clerk credentials and wire the custom sign-in flow before enabling accounts.",
    {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    },
  );
