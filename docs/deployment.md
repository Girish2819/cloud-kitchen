# Production deployment

The production Compose configuration targets a single Linux host using Docker Engine and Compose 2.24.4 or newer. Caddy serves the Vite build, terminates TLS and forwards `/api/*` to Express. PostgreSQL and Express are reachable through private Docker networks. Express trusts one proxy hop in Compose, so keep the API port private and use Caddy as the Internet-facing proxy. The in-memory rate limits apply per API process. [Caddy reverse proxy documentation](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy)

## Release and configure

GitHub Actions runs backend tests and source coverage against a disposable PostgreSQL service, frontend tests and lint, npm audits, and a Compose smoke test. Branch pushes, pull requests, and manual runs exercise CI. The release job requires a push of a `v*` tag and passing CI jobs. It publishes the API and web images to GHCR with release and commit tags and records the image digests in the job summary. Use a branch push or pull request to verify CI before cutting a release. [GitHub Actions PostgreSQL services](https://docs.github.com/en/actions/tutorials/use-containerized-services/create-postgresql-service-containers)

On the deployment host, check out that release so the Compose files and PostgreSQL initialization script match the images. Point the public DNS name at the host and make TCP ports 80 and 443 reachable. UDP 443 enables HTTP/3. Authenticate to GHCR using a read-only package credential if the packages are private.

Copy `.env.compose.example` to `.env.production` and set file permissions to `0600`. Configure `DOMAIN` as a bare hostname. Set `API_IMAGE` and `WEB_IMAGE` to the full `ghcr.io/…@sha256:…` references from the release summary. Set separate secrets for `POSTGRES_PASSWORD`, `DB_PASSWORD` and `JWT_SECRET`. The database bootstrap creates a non-superuser application role. Changing a password in the environment file for an initialized volume requires updating the corresponding PostgreSQL role as well.

## Start or update

With the deployment approved and a verified database backup available for updates, run the following commands from the release directory. Compose applies pending SQL files in a transaction and records each filename in `schema_migrations`. Keep applied filenames and SQL immutable and add a new numbered migration for subsequent schema changes.

```bash
docker compose --env-file .env.production -f compose.yaml -f compose.production.yaml config --quiet
docker compose --env-file .env.production -f compose.yaml -f compose.production.yaml pull
docker compose --env-file .env.production -f compose.yaml -f compose.production.yaml up --detach --no-build --wait --wait-timeout 180
```

Create the first administrator using the README procedure with the production Compose options. Sign in as that user and create categories and menu items. The sample seed is optional.

Verify the homepage, SPA navigation, `GET /api/health` and `GET /api/health/db` over HTTPS. Confirm that `GET /api/dashboard/overview` returns HTTP 401 without authentication. Use the response `X-Request-ID` to correlate requests with API logs. Store and verify backups separately from the database host.

## Back up and roll back

To take a logical database backup as the database administrator, run the following command in a restricted directory. Use a unique timestamp in your backup filename for each run.

```bash
umask 077
docker compose --env-file .env.production -f compose.yaml -f compose.production.yaml \
  exec -T db pg_dump -U postgres -Fc cloud_kitchen > cloud-kitchen-backup.dump
pg_restore --list cloud-kitchen-backup.dump
```

Record the deployed image digests and test restoration into a separate PostgreSQL database before an update. For an application rollback, revert to the previous release checkout and image digests, then rerun the startup commands if the old application is compatible with the current schema. For an incompatible database change, stop application writes and use the verified pre-release backup and an approved database recovery procedure. A database restore can discard orders placed after that backup.
