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
