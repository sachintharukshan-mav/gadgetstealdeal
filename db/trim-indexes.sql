-- Remove indexes no query uses and the duplicate price-history index.
-- Each row written to products/price_history maintains every index, so trimming
-- these cuts D1 row-write usage on the 6-hour sync.

DROP INDEX IF EXISTS idx_products_featured;
DROP INDEX IF EXISTS idx_products_discount;
DROP INDEX IF EXISTS idx_products_checked;
DROP INDEX IF EXISTS idx_price_history_product_time;
