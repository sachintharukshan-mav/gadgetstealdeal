-- Add click attribution columns (safe to run once; ignore "duplicate column" errors).
ALTER TABLE clicks ADD COLUMN placement TEXT;
ALTER TABLE clicks ADD COLUMN campaign TEXT;
CREATE INDEX IF NOT EXISTS idx_clicks_placement ON clicks(placement, clicked_at);
