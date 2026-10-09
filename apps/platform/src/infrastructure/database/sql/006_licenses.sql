CREATE TABLE IF NOT EXISTS licenses (
    id TEXT PRIMARY KEY NOT NULL,
    product_id TEXT NOT NULL REFERENCES products(id),
    organization_id TEXT NOT NULL REFERENCES organizations(id),
    product_organization_id TEXT NOT NULL REFERENCES product_organizations(id),
    edition_id TEXT REFERENCES product_editions(id),
    plan_id TEXT REFERENCES product_plans(id),
    product_key_id TEXT REFERENCES product_keys(id),
    status TEXT NOT NULL DEFAULT 'active',
    issued_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
    valid_from TEXT NOT NULL,
    valid_until TEXT,
    max_version TEXT,
    min_version TEXT,
    offline_allowed BOOLEAN NOT NULL DEFAULT FALSE,
    offline_grace_period_days INTEGER,
    verification_interval_hours INTEGER,
    max_activations INTEGER,
    renewal_state TEXT NOT NULL DEFAULT 'none',
    suspended_at TEXT,
    revoked_at TEXT,
    revoked_by TEXT,
    revocation_reason TEXT,
    created_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
    updated_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))
);

CREATE INDEX IF NOT EXISTS idx_licenses_product ON licenses(product_id);
CREATE INDEX IF NOT EXISTS idx_licenses_org ON licenses(organization_id);
CREATE INDEX IF NOT EXISTS idx_licenses_product_org ON licenses(product_organization_id);
CREATE INDEX IF NOT EXISTS idx_licenses_status ON licenses(status);

CREATE TABLE IF NOT EXISTS license_entitlements (
    id TEXT PRIMARY KEY NOT NULL,
    license_id TEXT NOT NULL REFERENCES licenses(id),
    entitlement_definition_id TEXT NOT NULL REFERENCES entitlement_definitions(id),
    entitlement_key TEXT NOT NULL,
    granted BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
    UNIQUE(license_id, entitlement_definition_id)
);

CREATE INDEX IF NOT EXISTS idx_license_ent_license ON license_entitlements(license_id);

CREATE TABLE IF NOT EXISTS license_limits (
    id TEXT PRIMARY KEY NOT NULL,
    license_id TEXT NOT NULL REFERENCES licenses(id),
    limit_definition_id TEXT NOT NULL REFERENCES limit_definitions(id),
    limit_key TEXT NOT NULL,
    max_value BIGINT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
    UNIQUE(license_id, limit_definition_id)
);

CREATE INDEX IF NOT EXISTS idx_license_limits_license ON license_limits(license_id)
