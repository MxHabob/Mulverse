CREATE TABLE IF NOT EXISTS release_artifacts (
    id TEXT PRIMARY KEY NOT NULL,
    release_id TEXT NOT NULL REFERENCES releases(id),
    platform TEXT NOT NULL,
    architecture TEXT NOT NULL,
    file_name TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    checksum_sha256 TEXT NOT NULL,
    signature TEXT,
    file_size_bytes BIGINT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
    UNIQUE(release_id, platform, architecture)
);

CREATE INDEX IF NOT EXISTS idx_release_artifacts_release ON release_artifacts(release_id)
