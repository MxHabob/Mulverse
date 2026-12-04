# Mulverse Platform

## PostgreSQL

The platform stores application data in PostgreSQL. Set `MULVERSE_DATABASE_URL`
to the PostgreSQL connection string in the runtime environment or deployment
secret store before starting the service. The service applies its schema
migrations at startup by generating tables, relations, and indexes from the
SeaORM entities, then inserts baseline seed data without overwriting existing
records. Do not bake database credentials into the Docker image or commit them
to the repository.

The Rust tests that exercise database access use `MULVERSE_TEST_DATABASE_URL`.
Set it to a dedicated test database; tests create isolated schemas in it.

To apply pending schema migrations and rerun the idempotent seed data without
starting the HTTP server, set `MULVERSE_DATABASE_URL` to the intended
development database and run:

```powershell
cargo run --manifest-path apps\platform\Cargo.toml --bin seed
```

## Orbis Mobile institution directory

Mulverse provides the institution-to-endpoint directory used by Orbis Mobile.
Platform administrators manage Orbis production deployments and their public
HTTPS endpoints in the existing deployment dashboard. Active production
deployments with an active public endpoint are searchable at
`GET /api/v1/public/orbis-institutions?search=<name-or-slug>`.

The directory returns connection addresses only. Account registration and
authorization remain on the selected institution's Orbis server.

## Release artifact storage

Release artifacts can use local disk or Cloudflare R2. Local disk remains the
default:

```text
MULVERSE_ARTIFACT_STORAGE_PROVIDER=local
MULVERSE_ARTIFACT_STORAGE_DIR=/data/artifacts
```

To store every application's releases in R2, configure R2 in the deployment
secret environment and set the public domain:

```text
MULVERSE_ARTIFACT_STORAGE_PROVIDER=r2
CLOUDFLARE_ACCOUNT_ID=<account-id>
CLOUDFLARE_R2_BUCKET=mulverse-desktop-updates
CLOUDFLARE_R2_ACCESS_KEY_ID=<rotated-access-key-id>
CLOUDFLARE_R2_SECRET_ACCESS_KEY=<rotated-secret-access-key>
CLOUDFLARE_R2_PUBLIC_BASE_URL=https://updates.mulverse.com
MULVERSE_ARTIFACT_STAGING_DIR=/data/artifact-staging
MULVERSE_ARTIFACT_STORAGE_DIR=/data/artifacts
```

Artifacts are written beneath
`<application-slug>/releases/v<version>/<file-name>`, so Orbis releases use URLs
such as `https://updates.mulverse.com/orbis/releases/v1.1.12/Orbis_1.1.12_x64-setup.exe`.
Upload credentials must be deployment secrets and must never be committed to
the repository or Docker image. Rotate credentials immediately if they are
exposed outside a secret store.

## Commerce Console & Supplier Secrets Vault

Supplier API keys are stored encrypted at rest using AES-256-GCM inside PostgreSQL
(`commerce_supplier_accounts`), bound via AAD to `(account_id, supplier_kind, key_version)`.
The master encryption key must NEVER be stored in PostgreSQL or committed to Git.

1. Copy `.env.example` to `.env` inside `apps/platform` (ignored by Git).
2. Generate a dedicated 256-bit encryption key locally:

```sh
openssl rand -base64 32
```

3. Set `MULVERSE_COMMERCE_ENCRYPTION_KEY` in `apps/platform/.env` (and optionally
   `MULVERSE_COMMERCE_REQUIRE_MFA=true` in production environments).
4. Add or rotate supplier API keys strictly through the Commerce Console, the local
   `commerce_cli`, or admin API calls over HTTPS/localhost; never embed supplier credentials
   in URLs, CLI arguments (`--api-key`), public store configs, or browser bundles.

### Local PostgreSQL & Guided Connection Wizard (`commerce_cli`)

`apps/platform` binaries automatically fall back to reading `apps/platform/.env` locally
without overwriting exported shell variables.

```sh
# 1. Start local-only PostgreSQL (127.0.0.1:5432, persistent Docker volume)
docker compose -f apps/platform/docker-compose.local.yml --env-file apps/platform/.env up -d

# 2. Apply migrations & baseline RBAC seeds cleanly
cargo run --manifest-path apps/platform/Cargo.toml --bin seed

# 3. Interactive guided wizard: pick 1 supplier first, paste its key hidden (no echo), verify live sync!
cargo run --manifest-path apps/platform/Cargo.toml --bin commerce_cli -- connect

# 4. Inspect accounts, balances, offers, or recent deltas anytime
cargo run --manifest-path apps/platform/Cargo.toml --bin commerce_cli -- summary
cargo run --manifest-path apps/platform/Cargo.toml --bin commerce_cli -- sync --all --force
cargo run --manifest-path apps/platform/Cargo.toml --bin commerce_cli -- offers --limit 50
cargo run --manifest-path apps/platform/Cargo.toml --bin commerce_cli -- changes --limit 50
```
