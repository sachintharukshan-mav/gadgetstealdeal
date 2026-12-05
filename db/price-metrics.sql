-- Price tracking metrics added for the real-drop UI.
ALTER TABLE products ADD COLUMN lowest_price REAL;
ALTER TABLE products ADD COLUMN lowest_price_30 REAL;
ALTER TABLE products ADD COLUMN average_price_30 REAL;
ALTER TABLE products ADD COLUMN last_drop_at TEXT;
ALTER TABLE products ADD COLUMN last_drop_pct REAL;
ALTER TABLE products ADD COLUMN last_drop_from_price REAL;
ALTER TABLE products ADD COLUMN history_points INTEGER DEFAULT 0;
ALTER TABLE products ADD COLUMN history_days INTEGER DEFAULT 0;
ALTER TABLE products ADD COLUMN dropped_label TEXT;

CREATE INDEX IF NOT EXISTS idx_price_history_product_time
  ON price_history(product_id, recorded_at);
