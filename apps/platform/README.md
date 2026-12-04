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
