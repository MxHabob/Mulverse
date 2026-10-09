# Mulverse Platform

## PostgreSQL

The platform stores application data in PostgreSQL. Set `MULVERSE_DATABASE_URL`
to the PostgreSQL connection string in the runtime environment or deployment
secret store before starting the service. The service applies its schema
migrations at startup. Do not bake database credentials into the Docker image or
commit them to the repository.

The Rust tests that exercise database access use `MULVERSE_TEST_DATABASE_URL`.
Set it to a dedicated test database; tests create isolated schemas in it.

Switching the application to PostgreSQL does not copy records from an existing
SQLite database. Export or migrate any existing SQLite data separately before
retiring that database.
