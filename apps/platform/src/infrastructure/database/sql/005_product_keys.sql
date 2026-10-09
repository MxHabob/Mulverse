CREATE TABLE IF NOT EXISTS product_keys (
    id TEXT PRIMARY KEY NOT NULL,
    product_id TEXT NOT NULL REFERENCES products(id),
    edition_id TEXT REFERENCES product_editions(id),
    plan_id TEXT REFERENCES product_plans(id),
    key_hash TEXT NOT NULL UNIQUE,
    key_prefix TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'generated',
    issued_to_organization_id TEXT REFERENCES organizations(id),
    generated_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
    issued_at TEXT,
    activated_at TEXT,
    revoked_at TEXT,
    revoked_by TEXT,
    revocation_reason TEXT,
    expires_at TEXT,
    created_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_product_keys_hash ON product_keys(key_hash);
CREATE INDEX IF NOT EXISTS idx_product_keys_product ON product_keys(product_id);
CREATE INDEX IF NOT EXISTS idx_product_keys_org ON product_keys(issued_to_organization_id);
CREATE INDEX IF NOT EXISTS idx_product_keys_status ON product_keys(status)
