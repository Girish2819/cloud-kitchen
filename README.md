# Cloud Kitchen

Cloud Kitchen is a food ordering application with a React storefront and an admin dashboard. Customers can browse menus, manage addresses and carts, place cash-on-delivery orders, and track order and payment status. Administrators manage categories and menu items, fulfill orders, confirm eligible COD payments, and view sales reports.

The app uses React, Vite and Tailwind CSS on the frontend, and Express, PostgreSQL and JWT bearer authentication on the backend.

## Run with Docker Compose

Use Docker Engine and Docker Compose 2.24.4 or newer.

```bash
cp .env.compose.example .env
chmod 600 .env
```

Set `POSTGRES_PASSWORD`, `DB_PASSWORD` and `JWT_SECRET` in `.env`. Generate a separate value for each with `openssl rand -hex 32`. Compose initializes PostgreSQL and applies migrations before starting the API. [Docker Compose startup ordering](https://docs.docker.com/compose/how-tos/startup-order/)

```bash
docker compose up --build --detach --wait
docker compose exec api node scripts/migrate.js --seed
```

Open [http://localhost:8080](http://localhost:8080). Seeding adds a sample menu and can be repeated. PostgreSQL data persists in a named volume. If you change the local port, set both `WEB_PORT` and `CLIENT_URL` in `.env`.

Create the first administrator from a trusted terminal. Supply the email and a password of at least 12 characters and at most 72 bytes. The script creates a new admin account. Use a fresh email.

```bash
read -rp 'Admin name: ' ADMIN_NAME
read -rp 'Admin email: ' ADMIN_EMAIL
read -rsp 'Admin password: ' ADMIN_PASSWORD
printf '\n'
export ADMIN_NAME ADMIN_EMAIL ADMIN_PASSWORD
docker compose exec -e ADMIN_NAME -e ADMIN_EMAIL -e ADMIN_PASSWORD api node scripts/createAdmin.js
unset ADMIN_NAME ADMIN_EMAIL ADMIN_PASSWORD
```

## Run with Node.js

Use an up-to-date Node.js 24 release, npm and PostgreSQL 16. Provision a PostgreSQL database and a login that owns it. The migration role needs to be able to create the `pg_trgm` extension, or the database administrator can install it first.

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
npm ci --prefix backend
npm ci --prefix frontend
```

Set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` and a generated `JWT_SECRET` in `backend/.env`. Match backend `CLIENT_URL` to the browser origin, normally `http://localhost:5173`. The frontend uses `VITE_API_BASE_URL`, normally `http://localhost:5000/api`. Vite embeds its variables in the public frontend bundle.

```bash
npm run db:migrate --prefix backend
npm run db:seed --prefix backend
npm run dev --prefix backend
```

In a second terminal, run `npm run dev --prefix frontend`. Open [http://localhost:5173](http://localhost:5173). For a local admin, export the three `ADMIN_*` variables as above, run `node backend/scripts/createAdmin.js`, then unset them.

## Verification

Provision an isolated PostgreSQL database named `cloud_kitchen_test`, owned by `cloud_kitchen_test_user`, on loopback port 5432. Copy `backend/.env.test.example` to `backend/.env.test` and fill in the test database password and a generated test JWT secret. The database tests verify the PostgreSQL database and user before resetting fixtures. Run the full suite serially through the npm scripts.

```bash
NODE_ENV=test npm run db:migrate --prefix backend
npm test --prefix backend
npm run test:coverage --prefix backend
npm test --prefix frontend
npm run test:coverage --prefix frontend
npm run lint --prefix frontend
npm run build --prefix frontend
npm audit --prefix backend
npm audit --prefix frontend
```

Both coverage commands write `coverage/lcov.info` in their respective application directories. Backend coverage requires Node 24.23.0 or newer in the Node 24 series to include source files the tests never load. The frontend command runs the checkout and order-transition scripts and collects source coverage from the Vitest component and route tests.

GitHub Actions runs these checks on branch pushes and pull requests and uploads both LCOV reports. Commit the environment examples and keep local environment files ignored. A first branch run uses its own PostgreSQL database and needs no application secrets from GitHub.

In the **Actions** tab, open **CI and container release** for the pushed commit. The required CI jobs are **backend**, **frontend** and **containers**. The **release** job is skipped on branch and pull request runs. Coverage reports are available in the run's artifacts after a successful upload.

## References

- [API reference](docs/api.md)
- [Production deployment and rollback](docs/deployment.md)
- [Implementation progress](docs/implementation-progress.md)
