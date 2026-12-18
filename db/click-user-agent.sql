-- Store the user agent on human click rows so future crawler patterns can be
-- audited without relying on Cloudflare request logs alone.
ALTER TABLE clicks ADD COLUMN user_agent TEXT;
