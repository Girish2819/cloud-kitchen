# Cloud Kitchen — Food Ordering & Kitchen Management

A full-stack food ordering application that connects customers with a cloud kitchen. Customers can browse food, manage delivery addresses and carts, place cash-on-delivery (COD) orders, and track order progress. Kitchen administrators manage the menu, categories, order workflow, payments, and operational dashboard.

## Contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [System architecture](#system-architecture)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [API overview](#api-overview)
- [Order and payment workflow](#order-and-payment-workflow)
- [Testing and validation](#testing-and-validation)
- [Technical documentation and interviews](#technical-documentation-and-interviews)

## Features

### Customer

- Registration, login and role-based access.
- Menu browsing, category filtering, food details, search, sorting, and pagination.
- Vegetarian and non-vegetarian food; original, discounted and selling prices.
- Delivery address management, including a default address.
- Shopping cart with quantity management and calculated totals.
- COD checkout, order history, order details, status timeline and eligible order cancellation.
- Payment history and profile pages.

### Administrator

- Dashboard with order, payment/revenue, customer and menu statistics.
- Category and menu item management; availability and featured flags.
- Order search, filtering, pagination, details and controlled status updates.
- COD payment confirmation after delivery; payment search, status filters and details.
- Popular items, recent orders and daily sales summaries.

### Backend engineering

- REST API with controller, service, model and validation layers.
- PostgreSQL relational schema, constraints, indexes, and a shared connection pool.
- Database transactions for operations requiring atomic updates.
- JWT authentication, server-side authorization, input validation, rate limiting and centralized error handling.
- Request identifiers, structured logs, health checks, environment validation and graceful shutdown.
- Automated integration and JWT security tests against an isolated test database.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, React Router, Tailwind CSS, reusable UI components, Lucide icons |
| Backend | Node.js, Express, JavaScript ES modules |
| Database | PostgreSQL, node-postgres (`pg`) |
| Authentication | JWT (HS256), bcryptjs, role-based authorization |
| Validation and HTTP controls | express-validator, Helmet, CORS, express-rate-limit |
| Testing | Node.js built-in test runner, dedicated PostgreSQL test database, SQL integrity checks |
| Development tools | npm, nodemon, Git, VS Code |

## System architecture

```mermaid
flowchart LR
    C["Customer browser"] --> UI["React + Vite"]
    A["Admin browser"] --> UI
    UI -->|"HTTPS in production / JSON REST"| API["Express API"]
    API --> MW["Authentication, authorization, validation"]
    MW --> CT["Controllers"]
    CT --> SV["Services / business logic"]
    SV --> MD["Models / parameterized SQL"]
    MD --> POOL["PostgreSQL connection pool"]
    POOL --> DB[("PostgreSQL")]
    API --> LOG["Request logs and error handling"]
    API --> HL["Health endpoints"]
```

The frontend is responsible for presentation and interaction. Express validates and authorizes requests, services enforce business rules, and models interact with PostgreSQL. The database is the source of truth for prices, orders, payments and user roles.

## Project structure

Key paths observed during development are shown below. This is a selected map rather than a complete repository inventory; individual filenames not shown should be checked against the actual source.

```text
cloud-kitchen/
├── backend/
│   ├── src/
│   │   ├── app.js                    # Express configuration and route mounting
│   │   ├── server.js                 # Startup, listener and graceful shutdown
│   │   ├── config/                   # env.js, db.js
│   │   ├── routes/                   # HTTP endpoints by resource
│   │   ├── controllers/              # Request/response handling
│   │   ├── services/                 # Business logic (orders, payments, etc.)
│   │   ├── models/                   # SQL and data access
│   │   ├── validators/               # Request validation
│   │   ├── middleware/               # Auth, roles, validation, errors, 404s
│   │   ├── utils/                    # JWT, async wrappers, transactions
│   │   └── database/
│   │       ├── migrations/           # 001–012 SQL migrations at recorded baseline
│   │       ├── seeds/                # Sample menu and category data
│   │       └── checks/               # integrity_checks.sql
│   ├── scripts/                      # Admin creation and diagnostic/test scripts
│   ├── tests/
│   │   ├── config/                   # Isolated database configuration/reset
│   │   ├── fixtures/                 # Predictable test records
│   │   ├── helpers/                  # Request/auth utilities
│   │   ├── integration/              # API and transaction tests
│   │   └── security/                 # JWT tests and security regression tests
│   ├── docs/                         # Backend performance notes
│   ├── package.json
│   ├── .env                         # Local only — never commit
│   └── .env.test                    # Test only — never commit
├── frontend/
│   ├── src/
│   │   ├── routes/                   # AppRoutes, ProtectedRoute, PublicRoute
│   │   ├── layouts/                  # CustomerLayout, AdminLayout, AuthLayout
│   │   ├── pages/
│   │   │   ├── auth/                 # Login, Register
│   │   │   ├── customer/             # Menu, Cart, Checkout, Orders, Payments...
│   │   │   └── admin/                # Dashboard, Categories, MenuItems, Orders...
│   │   ├── components/
│   │   │   ├── common/               # Shared components and error boundary
│   │   │   └── admin/                # Tables, filters, status/payment modals
│   │   ├── services/                 # Backend API calls
│   │   └── utils/                    # Order transitions and other helpers
│   ├── scripts/testOrderTransitions.js
│   └── package.json
├── docs/
│   └── PROJECT_GUIDE.md              # Architecture, flows and interview guide
└── README.md
```

## Getting started

### Prerequisites

The recorded development environment used Ubuntu, Node.js 20, npm 10 and PostgreSQL 16. Check the current package files before choosing versions.

### 1. Install dependencies

From your cloned/local project root:

```bash
cd backend
npm ci
cd ../frontend
npm ci
cd ..
```

If a package lockfile is absent, use `npm install` in that directory instead.

### 2. Configure the database and environment

Create a PostgreSQL database named `cloud_kitchen` and a dedicated non-superuser application role. Use PostgreSQL administration tools to grant the development role ownership/access to that development database only.

Create `backend/.env` locally. The following is a template of the known required settings, **not a working secret file**:

```dotenv
NODE_ENV=development
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=cloud_kitchen
DB_USER=cloud_kitchen_user
DB_PASSWORD=REPLACE_WITH_YOUR_LOCAL_DATABASE_PASSWORD
CLIENT_URL=http://localhost:5173
JWT_SECRET=REPLACE_WITH_A_RANDOM_SECRET
JWT_EXPIRES_IN=1h
```

Use a randomly generated secret of at least 32 bytes (for example, `openssl rand -hex 64`). The backend also has database pool / timeout settings, so inspect `backend/src/config/env.js` and any example environment files for the complete current configuration. Replace all template values locally; do not publish secrets.

Apply the migrations **to a fresh development database only** (do not reinitialize a database containing important data):

```bash
cd backend
for file in src/database/migrations/*.sql; do
  echo "Applying $file"
  psql -h localhost -U cloud_kitchen_user -d cloud_kitchen \
    -v ON_ERROR_STOP=1 --single-transaction -f "$file" || break
done
```

Review migration output and confirm every migration succeeded before loading sample data. New migrations may have different transaction requirements; consult them first. The recorded `pg_trgm` migration requires permission to create that extension or an administrator to install it.

Optional development demo data:

```bash
psql -h localhost -U cloud_kitchen_user -d cloud_kitchen \
  -v ON_ERROR_STOP=1 --single-transaction \
  -f src/database/seeds/001_menu_seed.sql
```

The admin account is created using the existing `backend/scripts/createAdmin.js` helper; inspect it for its current input requirements before running it. Public registration is for customers, not self-created administrators.

### 3. Start the backend

From the `backend` directory:

```bash
npm run dev
```

Keep this terminal running while you test the API.

In another terminal:

```bash
curl -fsS http://localhost:5000/api/health
curl -fsS http://localhost:5000/api/health/db
curl -fsS "http://localhost:5000/api/menu?limit=10"
```

### 4. Start the frontend

From the project root, in a separate terminal:

```bash
cd frontend
npm run dev
```

Open the local URL reported by Vite, typically `http://localhost:5173`. If necessary, configure the frontend API base URL using the project's existing API client configuration. Ensure the frontend origin matches the backend's `CLIENT_URL`.

### 5. Sign in and explore

- Register a customer, add a delivery address, browse the menu, add food to the cart, and place a COD order.
- Sign in as an administrator to confirm the order and progress it through kitchen and delivery stages.
- Confirm COD payment after delivery.
- Sign back in as the customer and verify the order status and payment record.

## API overview

Base URL in development: `http://localhost:5000/api`.

Protected requests use the header `Authorization: Bearer <token>`. Obtain a token through your own local login; never copy real tokens into documentation or Git.

| Method and path | Access | Purpose |
|---|---|---|
| GET /health | Public | Application health |
| GET /health/db | Public | Database connectivity |
| POST /auth/register | Public | Register customer |
| POST /auth/login | Public | Authenticate |
| GET /auth/me | Authenticated | Current user |
| GET /categories | Public | Categories |
| GET /menu | Public | Available menu items |
| GET /menu/featured | Public | Featured items |
| GET /menu/:id | Public | Food details |
| GET /menu/admin | Admin | Menu including unavailable items |
| POST /menu | Admin | Add food |
| PATCH /menu/:id | Admin | Update food |
| PATCH /menu/:id/availability | Admin | Update availability |
| PATCH /menu/:id/featured | Admin | Update featured flag |
| DELETE /menu/:id | Admin | Delete eligible item |
| /addresses | Customer | Delivery-address resource |
| /cart | Customer | Cart and item operations |
| POST /orders | Customer | Place order |
| GET /orders | Customer | Own order history |
| GET /orders/:id | Customer | Own order |
| PATCH /orders/:id/cancel | Customer | Cancel eligible own order |
| GET /orders/admin | Admin | List orders |
| GET /orders/admin/:id | Admin | Order details |
| PATCH /orders/admin/:id/status | Admin | Update allowed order status |
| GET /payments | Customer | Own payment history |
| GET /payments/:id | Customer | Own payment details |
| GET /payments/admin | Admin | List payments |
| GET /payments/admin/:id | Admin | Payment details |
| GET /payments/admin/order/:orderId | Admin | Order payment records |
| PATCH /payments/admin/order/:orderId/confirm | Admin | Confirm COD |
| GET /dashboard/overview | Admin | Combined dashboard |
| GET /dashboard/orders | Admin | Order counts |
| GET /dashboard/revenue | Admin | Revenue and payments |
| GET /dashboard/customers | Admin | Customer counts |
| GET /dashboard/menu | Admin | Menu counts |
| GET /dashboard/recent-orders | Admin | Recent orders |
| GET /dashboard/popular-items | Admin | Best-selling items |
| GET /dashboard/daily-sales | Admin | Collected payments by day |

This is a selected API map. Exact payload schemas, additional routes, query parameters and status restrictions are defined by the route and validator files.

## Order and payment workflow

```mermaid
stateDiagram-v2
    [*] --> pending: Customer checkout
    pending --> confirmed: Kitchen accepts
    pending --> cancelled: Eligible cancellation
    confirmed --> preparing
    preparing --> ready
    ready --> out_for_delivery
    out_for_delivery --> delivered
    delivered --> [*]
    cancelled --> [*]
```

This diagram shows the main demonstrated valid path and pending cancellation. The backend's transition rules remain authoritative for any additional allowed cancellation paths.

A new COD payment starts as **pending**. After delivery, an administrator can mark it **paid**. Cancellation updates the pending COD payment to **failed**. An attempted early payment confirmation and an invalid jump from pending directly to delivered were both verified to return HTTP 409. Repeating an already-completed COD confirmation returned the existing paid record in the observed test.

Orders are stored with historical item prices and delivery information so a later menu or address edit does not rewrite the original purchase.

## Testing and validation

### Backend

Use the dedicated test database `cloud_kitchen_test`, its own database role, and a local `.env.test` with `NODE_ENV=test`. Configure access isolation before running tests. Verify the test database identity because test fixtures reset test data.

```bash
cd backend
NODE_ENV=test node --input-type=module -e 'import pool from "./src/config/db.js"; try { console.table((await pool.query("SELECT current_database(), current_user")).rows); } finally { await pool.end(); }'
```

Only proceed when the result identifies your intended disposable test database and test role:

```bash
npm test
```

Recorded baseline from development (18 Dec 2026):

- **353/353 backend tests passed**, 13 suites, approximately 22 seconds.
- Includes API integration, database transaction/recovery, checkout rollback, and 25 JWT security tests.
- **31/31 SQL integrity checks passed** on the recorded development data.
- A transaction script completed 20 concurrent transactions with no remaining busy connections or waiting requests.

### Frontend

```bash
cd frontend
node scripts/testOrderTransitions.js
npm run lint
npm run build
```

Recorded results: 19/19 transition tests passed, lint reported no warnings/errors, and lazy-loaded routes eliminated the earlier oversized-chunk warning. The main bundle was approximately 369 kB and the Dashboard chunk approximately 460 kB (minified, before gzip) in the recorded optimized build.

These results are historical local results, not a guarantee for every future revision or deployment. Run the commands again after changing the project.

## Technical documentation and interviews

Read the [Project Technical & Interview Guide](docs/PROJECT_GUIDE.md) for:

- Detailed folder responsibilities and request lifecycle.
- Entity-relationship, authentication, checkout, transaction, cancellation and payment diagrams.
- Pricing calculations, order transitions, database consistency and reporting logic.
- Design trade-offs, failure cases, test strategy and interview questions.

## Project status

The demonstrated implementation covers the core customer/admin COD workflow and backend infrastructure. Before claiming production readiness, verify the latest full test run, frontend end-to-end tests, deployment secrets, HTTPS, production CORS/proxy settings, persistence/backups, monitoring, and dependency audit. Online payment gateway processing, production deployment, CI/CD and other future features should not be described as implemented unless verified in the repository.

## Author

Girish Ranjan — B.Tech Computer Science & Engineering, RGIPT.
