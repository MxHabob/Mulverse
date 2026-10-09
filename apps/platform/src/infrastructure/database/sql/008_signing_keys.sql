CREATE TABLE IF NOT EXISTS signing_keys (
    id TEXT PRIMARY KEY NOT NULL,
    key_version INTEGER NOT NULL UNIQUE,
    algorithm TEXT NOT NULL DEFAULT 'Ed25519',
    public_key_b64 TEXT NOT NULL,
    private_key_encrypted_b64 TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL DEFAULT (to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
    rotated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_signing_keys_status ON signing_keys(status)
