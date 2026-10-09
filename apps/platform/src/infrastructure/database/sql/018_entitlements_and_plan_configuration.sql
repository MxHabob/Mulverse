CREATE TABLE IF NOT EXISTS entitlement_definitions (
    id TEXT PRIMARY KEY NOT NULL,
    product_id TEXT NOT NULL REFERENCES products(id),
    stable_key TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    entitlement_type TEXT NOT NULL DEFAULT 'boolean',
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
    updated_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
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
    created_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
    updated_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
    UNIQUE(product_id, stable_key)
);

CREATE INDEX IF NOT EXISTS idx_limit_defs_product ON limit_definitions(product_id);

CREATE TABLE IF NOT EXISTS plan_entitlements (
    plan_id TEXT NOT NULL REFERENCES product_plans(id) ON DELETE CASCADE,
    entitlement_definition_id TEXT NOT NULL REFERENCES entitlement_definitions(id),
    granted BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (plan_id, entitlement_definition_id)
);

CREATE TABLE IF NOT EXISTS plan_limits (
    plan_id TEXT NOT NULL REFERENCES product_plans(id) ON DELETE CASCADE,
    limit_definition_id TEXT NOT NULL REFERENCES limit_definitions(id),
    max_value BIGINT NOT NULL CHECK (max_value >= 0),
    PRIMARY KEY (plan_id, limit_definition_id)
);
