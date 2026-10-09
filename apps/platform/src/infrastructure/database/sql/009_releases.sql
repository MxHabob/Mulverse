CREATE TABLE IF NOT EXISTS release_channels (
    id TEXT PRIMARY KEY NOT NULL,
    product_id TEXT NOT NULL REFERENCES products(id),
    stable_key TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
    UNIQUE(product_id, stable_key)
);

CREATE INDEX IF NOT EXISTS idx_release_channels_product ON release_channels(product_id);

CREATE TABLE IF NOT EXISTS releases (
    id TEXT PRIMARY KEY NOT NULL,
    product_id TEXT NOT NULL REFERENCES products(id),
    channel_id TEXT NOT NULL REFERENCES release_channels(id),
    version TEXT NOT NULL,
    version_major INTEGER NOT NULL,
    version_minor INTEGER NOT NULL,
    version_patch INTEGER NOT NULL,
    version_pre TEXT,
    status TEXT NOT NULL DEFAULT 'draft',
    release_notes TEXT,
    min_upgrade_version TEXT,
    created_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
    published_at TEXT,
    withdrawn_at TEXT,
    UNIQUE(product_id, version)
);

CREATE INDEX IF NOT EXISTS idx_releases_product ON releases(product_id);
CREATE INDEX IF NOT EXISTS idx_releases_channel ON releases(channel_id);
CREATE INDEX IF NOT EXISTS idx_releases_version ON releases(version_major, version_minor, version_patch)
