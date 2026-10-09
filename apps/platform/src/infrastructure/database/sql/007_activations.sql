CREATE TABLE IF NOT EXISTS activations (
    id TEXT PRIMARY KEY NOT NULL,
    license_id TEXT NOT NULL REFERENCES licenses(id),
    product_id TEXT NOT NULL REFERENCES products(id),
    organization_id TEXT NOT NULL REFERENCES organizations(id),
    installation_id TEXT NOT NULL,
    platform TEXT NOT NULL,
    app_version TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    activated_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
    last_seen_at TEXT,
    deactivated_at TEXT,
    revoked_at TEXT,
    machine_label TEXT,
    created_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
    updated_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
    UNIQUE(license_id, installation_id)
);

CREATE INDEX IF NOT EXISTS idx_activations_license ON activations(license_id);
CREATE INDEX IF NOT EXISTS idx_activations_product ON activations(product_id);
CREATE INDEX IF NOT EXISTS idx_activations_org ON activations(organization_id);
CREATE INDEX IF NOT EXISTS idx_activations_status ON activations(status)
