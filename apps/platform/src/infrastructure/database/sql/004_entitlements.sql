CREATE TABLE IF NOT EXISTS entitlement_definitions (
    id TEXT PRIMARY KEY NOT NULL,
    product_id TEXT NOT NULL REFERENCES products(id),
    stable_key TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    entitlement_type TEXT NOT NULL DEFAULT 'boolean',
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(product_id, stable_key)
);

CREATE INDEX IF NOT EXISTS idx_entitlement_defs_product ON entitlement_definitions(product_id);

CREATE TABLE IF NOT EXISTS limit_definitions (
    id TEXT PRIMARY KEY NOT NULL,
    product_id TEXT NOT NULL REFERENCES products(id),
    stable_key TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    unit TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(product_id, stable_key)
);

CREATE INDEX IF NOT EXISTS idx_limit_defs_product ON limit_definitions(product_id)
