interface Env {
  PUBLIC_TURNSTILE_SITE_KEY?: string;
}

const escapeAttribute = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Row-flex forms need the widget on its own line so it does not squeeze the
// input and button. Kept here with the edge injection so enabling Turnstile
// does not require rebuilding and re-uploading every static page.
const TURNSTILE_CSS =
  ".inset-form,.footer-newsletter form{display:grid;grid-template-columns:minmax(0,1fr) auto}" +
  ".inset-form .cf-turnstile,.footer-newsletter form .cf-turnstile{grid-column:1/-1;justify-self:start;max-width:100%}";

// Turnstile is injected at the edge so enabling it does not require rebuilding
// and re-uploading every static page. Preview deployments without a site key
// keep the forms unchanged.
export const onRequest = async (context: {
  request: Request;
  env: Env;
  next: () => Promise<Response>;
}) => {
  const requestUrl = new URL(context.request.url);
  if (requestUrl.hostname === "www.dealproven.com") {
    requestUrl.hostname = "dealproven.com";
    requestUrl.protocol = "https:";
    return Response.redirect(requestUrl.toString(), 301);
  }

  const response = await context.next();
  const siteKey = context.env.PUBLIC_TURNSTILE_SITE_KEY?.trim();
  if (!siteKey || context.request.method !== "GET") return response;
  if (response.status !== 200 && response.status !== 404) return response;

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("text/html")) return response;

  const widget = `<div class="cf-turnstile" data-sitekey="${escapeAttribute(siteKey)}" data-theme="light"></div>`;
  return new HTMLRewriter()
    .on('form[action="/api/newsletter"], form[action="/api/contact"]', {
      element(element) {
        element.append(widget, { html: true });
      },
    })
    .on("head", {
      element(element) {
        element.append(`<style>${TURNSTILE_CSS}</style>`, { html: true });
      },
    })
    .on("body", {
      element(element) {
        element.append(
          '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>',
          { html: true },
        );
      },
    })
    .transform(response);
};
