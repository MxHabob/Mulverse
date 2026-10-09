CREATE UNIQUE INDEX IF NOT EXISTS idx_licenses_product_key_unique
    ON licenses(product_key_id)
    WHERE product_key_id IS NOT NULL;