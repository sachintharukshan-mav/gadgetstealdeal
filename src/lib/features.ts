export const accountsEnabled =
  import.meta.env.PUBLIC_ENABLE_ACCOUNTS === "true" &&
  Boolean(import.meta.env.PUBLIC_CLERK_PUBLISHABLE_KEY);
