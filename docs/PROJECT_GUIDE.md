# Cloud Kitchen — Technical Documentation & Interview Guide

**Author:** Girish Ranjan | B.Tech CSE, RGIPT\
**Documented development baseline:** 18 December 2026\
**Stack:** React, Node.js, Express, PostgreSQL

> Scope and accuracy: This guide is based on the implementation details, source excerpts, terminal results and tests recorded during project development. The full repository was not available for a fresh audit when this document was prepared. Folder maps are representative; diagrams explain demonstrated behavior. Pseudocode illustrates responsibilities, not verbatim source. Verify exact payload fields, constraints, configuration defaults and newer changes in the source before using this as an API contract. Mermaid diagrams render in GitHub Markdown.

## Reading roadmap

| Section | What you should understand |
|---|---|
| [1. Project overview](#1-project-overview) | What problem this application solves |
| [2. Architecture](#2-architecture) | How UI, API and database communicate |
| [3. Folder structure](#3-folder-structure-and-file-responsibilities) | Where to find each piece of logic |
| [4. Database](#4-database-design-and-relationships) | Relationships, keys and historical data |
| [5. Authentication](#5-authentication-and-authorization) | JWT, password hashes, roles and access |
| [6. Menu and cart](#6-menu-address-and-cart-management) | Catalog, prices and cart calculations |
| [7. Checkout](#7-checkout-order-placement-and-atomicity) | The central business transaction |
| [8. Order lifecycle](#8-order-lifecycle-and-cancellation) | State machine and history |
| [9. Payments](#9-cash-on-delivery-payment-logic) | COD confirmation and accounting |
| [10. Dashboard](#10-admin-dashboard-and-reporting) | Aggregation and analytics |
| [11. Frontend](#11-frontend-architecture) | Routes, components and API integration |
| [12. Reliability](#12-reliability-performance-and-observability) | Pool, indexing, errors and logs |
| [13. Testing](#13-testing-and-database-isolation) | Automated tests and safeguards |
| [14. Interview](#14-interview-preparation) | Explanation, questions and answers |
| [15. Limits](#15-known-limitations-and-next-steps) | Honest project scope and future work |

---

## 1. Project overview

### The problem

A cloud kitchen operates without needing a customer-facing dining room. It still needs a way to publish its menu, receive digital orders, manage food preparation, track deliveries, collect payments, and understand sales. This application combines customer-facing ordering with a kitchen administration dashboard.

### Actors

| Actor | Responsibilities |
|---|---|
| Visitor | Browse public menu and food details, register or sign in |
| Customer | Manage own addresses/cart, place orders, track progress, cancel when permitted and view own payments |
| Administrator | Manage menu and categories, handle all orders, update statuses, confirm COD, view dashboard |

```mermaid
flowchart TD
    V["Visitor"] --> B["Browse food"]
    V --> L["Register / login"]
    L --> R{"Authenticated role?"}
    R -->|Customer| C["Customer interface"]
    C --> A["Manage delivery address"]
    C --> M["Select food and quantities"]
    A --> CH["Checkout"]
    M --> CH
    CH --> O["Order + pending payment"]
    O --> T["Track order and payment"]
    R -->|Admin| AD["Admin interface"]
    AD --> CA["Manage categories and menu"]
    AD --> Q["Manage orders"]
    Q --> K["Prepare, dispatch and deliver"]
    K --> P["Confirm collected COD"]
    P --> D["Dashboard revenue"]
    K --> T
```

### Core design principles

1. Separate customer functionality from admin operations, while using one authoritative backend.
2. Treat PostgreSQL as the source of truth, never accept client-side prices as final.
3. Protect operations based on the authenticated user and their current database role.
4. Keep orders, payments and history consistent using transactions and database constraints.
5. Preserve the original purchase details even when the menu changes.
6. Test both ordinary success cases and invalid/failure cases.

---

## 2. Architecture

### 2.1 Overall system

```mermaid
flowchart TB
    subgraph CLIENT["Frontend — React"]
        CP["Customer pages"]
        AP["Admin pages"]
        RT["React Router, layouts and guards"]
        CP --> RT
        AP --> RT
        RT --> HTTP["Service functions / HTTP client"]
    end
    subgraph BACKEND["Backend — Express"]
        ROUTE["Resource routes"]
        MID["Auth, roles, validation"]
        CT["Controllers"]
        SV["Services"]
        MOD["Models"]
        PO["Connection pool"]
        ROUTE --> MID --> CT --> SV --> MOD --> PO
        SV --> TX["Shared transaction helper"]
        TX --> PO
        MID -. Errors .-> EH["Central error handler"]
        CT -. Errors .-> EH
    end
    HTTP -->|"JSON + bearer token when protected"| ROUTE
    PO --> DB[("PostgreSQL")]
    BACKEND -. "Structured logs and request IDs" .-> OPS["Diagnostics"]
```

This is a **layered monolithic application**: the backend runs as one deployable Express service with logically separated modules. It is not a microservices architecture. Separating concerns makes it easier to maintain, test and change the implementation without duplicating the same logic across UI components or endpoints.

### 2.2 One API request, step by step

Example: a customer fetching their order history.

```mermaid
sequenceDiagram
    participant Browser as React Orders page
    participant Client as Frontend API service
    participant API as Express route
    participant Auth as Auth and role middleware
    participant Ctrl as Controller
    participant Svc as Order service
    participant Model as Order model
    participant DB as PostgreSQL
    Browser->>Client: Load orders (page/status)
    Client->>API: GET /api/orders + Bearer token
    API->>Auth: Verify token and current user
    Auth->>DB: Fetch user by token subject
    DB-->>Auth: User and stored role
    alt Authorized customer and valid query
        Auth->>Ctrl: Attach req.user; continue
        Ctrl->>Svc: Retrieve authenticated user's orders
        Svc->>Model: Query scoped to user ID
        Model->>DB: Parameterized SELECT, count and pagination
        DB-->>Model: Rows
        Model-->>Svc: Result
        Svc-->>Ctrl: Order data
        Ctrl-->>Client: 200 JSON + pagination
        Client-->>Browser: Render list or empty state
    else Unauthorized or invalid input
        Auth-->>API: Reject
        API-->>Client: 401 / 403 / 400
        Client-->>Browser: Error or authentication flow
    end
```

The route identifies the operation; the controller coordinates the HTTP response; the service decides whether an operation is allowed; the model runs SQL. Middleware handles common concerns rather than copying authentication and validation code into each route.

### 2.3 Example response

The observed paginated public/menu and admin/order endpoints use the following style:

```json
{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 0,
    "totalPages": 0
  }
}
```

Some responses also include a message, and response nesting varies by resource. A zero-result request is a successful empty list, not necessarily an error. Use the exact controller contract rather than assuming all endpoints have identical wrappers.

---

## 3. Folder structure and file responsibilities

### 3.1 Backend map

```text
backend/
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   │   ├── env.js
│   │   └── db.js
│   ├── routes/
│   │   └── resource-specific route modules
│   ├── controllers/
│   │   └── resource-specific controller modules
│   ├── services/
│   │   ├── order.service.js
│   │   └── payment.service.js
│   ├── models/
│   │   ├── user.model.js
│   │   ├── address.model.js
│   │   ├── cart.model.js
│   │   ├── payment.model.js
│   │   └── other resource models
│   ├── validators/
│   │   ├── payment.validator.js
│   │   └── dashboard.validator.js
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── role.middleware.js
│   │   ├── validate.middleware.js
│   │   ├── notFound.middleware.js
│   │   └── errorHandler.js
│   ├── utils/
│   │   ├── AppError.js
│   │   ├── asyncHandler.js
│   │   ├── generateToken.js
│   │   └── withTransaction.js
│   └── database/
│       ├── migrations/001_users.sql ... 012_menu_search_indexes.sql
│       ├── seeds/001_menu_seed.sql
│       └── checks/integrity_checks.sql
├── scripts/
│   ├── createAdmin.js
│   ├── testDb.js
│   ├── testConnectionPool.js
│   ├── testTransactions.js
│   ├── testApiPerformance.js
│   └── other diagnostic scripts
├── tests/
│   ├── config/database.js
│   ├── fixtures/
│   ├── helpers/
│   ├── integration/
│   └── security/jwt.test.js
├── docs/performance-baseline.md
├── package.json
├── .env
└── .env.test
```

| File or directory | Why it exists |
|---|---|
| `app.js` | Creates/configures Express, installs middleware, mounts API routes, then 404 and error handling |
| `server.js` | Starts after DB connectivity check; handles listener errors, OS signals and closing HTTP/database resources |
| `config/env.js` | Loads the selected environment, validates required values, ports, origin and token configuration before startup |
| `config/db.js` | Creates a reusable PostgreSQL pool and configures connection management |
| `routes/` | Connects HTTP methods/paths with middleware and controller handlers |
| `controllers/` | Reads validated inputs, calls application functions, formats HTTP status/JSON |
| `services/` | Coordinates domain operations, transitions, checkout and payment rules |
| `models/` | Encapsulates data-access functions and SQL; can use a transaction client when needed |
| `validators/` | Validates IDs, statuses, pagination, input fields and query filters |
| `auth.middleware.js` | Verifies bearer JWT and fetches current active user |
| `role.middleware.js` | Rejects callers whose current role is not permitted |
| `validate.middleware.js` | Returns structured validation errors |
| `notFound.middleware.js` | Handles unmatched routes after all route mounts |
| `errorHandler.js` | Converts thrown errors to consistent public responses; hides internal 5xx details |
| `AppError.js` | Represents expected application errors with status codes |
| `asyncHandler.js` | Forwards rejected async handlers into error handling |
| `generateToken.js` | Issues a signed JWT with a subject and expiration |
| `withTransaction.js` | Centralizes transaction begin, commit, rollback and client release |
| `migrations/` | Defines reproducible database schema and indexes |
| `seeds/` | Provides repeatable demo menu data |
| `checks/` | Queries persisted data for logical violations/inconsistent constraints |
| `tests/` | Real automated API, database and security behavior checks |
| `scripts/` | Local setup, admin creation and diagnostics; not necessarily part of the automated test runner |

**Typical navigation:** to understand an order-status change, read `order.routes.js` → order controller → `order.service.js` → order and payment models → relevant SQL migrations → order tests. For a payment list, follow `payment.routes.js` → payment query validator → payment controller → payment service → `payment.model.js` (`findAllPayments`).

### 3.2 Frontend map

```text
frontend/
├── src/
│   ├── routes/
│   │   ├── AppRoutes.jsx
│   │   ├── ProtectedRoute.jsx
│   │   └── PublicRoute.jsx
│   ├── layouts/
│   │   ├── AuthLayout.jsx
│   │   ├── CustomerLayout.jsx
│   │   └── AdminLayout.jsx
│   ├── pages/
│   │   ├── auth/          Login.jsx, Register.jsx
│   │   ├── customer/      Home, Menu, FoodDetails, Cart, Addresses,
│   │   │                  Checkout, OrderSuccess, Orders, OrderDetails,
│   │   │                  Payments, Profile
│   │   ├── admin/         Dashboard, Categories, MenuItems, Orders,
│   │   │                  OrderDetails, Payments
│   │   └── NotFound.jsx
│   ├── components/
│   │   ├── common/        Shared UI, ErrorBoundary.jsx
│   │   └── admin/         MenuFilters, MenuItemTable, AdminOrderInformation,
│   │                      AdminOrderItems, OrderStatusUpdateModal,
│   │                      AdminOrderPayment, AdminPaymentTable,
│   │                      PaymentFilters, PaymentDetailsModal
│   ├── services/
│   │   ├── order.service.js
│   │   ├── payment.service.js
│   │   └── other API service modules
│   └── utils/
│       └── orderTransitions.js
├── scripts/testOrderTransitions.js
└── package.json
```

| Layer | Responsibility |
|---|---|
| Pages | Route-level screens; coordinate fetching, filters, actions and display |
| Layouts | Keep appropriate navigation and shared page framing for each audience |
| Routes | URL mapping, role restrictions, lazy loading and not-found fallback |
| Components | Reusable tables, inputs, badges, pagination, dialogs and display sections |
| Services | Encapsulate URLs, HTTP calls and query parameters instead of scattering them across UI |
| Utilities | Consistent helper logic, formatting, and allowed next order actions |
| Authentication state | Determines which session/role is active and drives protected UI; inspect implementation for exact storage and lifecycle |

Example: `pages/admin/Payments.jsx` coordinates data from `services/payment.service.js`, passes filters to `PaymentFilters.jsx`, renders `AdminPaymentTable.jsx`, and opens `PaymentDetailsModal.jsx` for selected records. This separates page orchestration from UI components.

---

## 4. Database design and relationships

### 4.1 Entity-relationship diagram

The ten application tables recorded during development are shown below. This ER diagram uses meaningful fields and logical relationships, not every column or SQL type. The migration files define the exact constraints.

```mermaid
erDiagram
    USERS ||--o{ ADDRESSES : has
    USERS ||--o| CARTS : owns
    USERS ||--o{ ORDERS : places
    USERS o|--o{ ORDER_STATUS_HISTORY : changes
    CATEGORIES ||--o{ MENU_ITEMS : groups
    CARTS ||--o{ CART_ITEMS : contains
    MENU_ITEMS ||--o{ CART_ITEMS : selected
    ORDERS ||--|{ ORDER_ITEMS : contains
    MENU_ITEMS o|--o{ ORDER_ITEMS : historical_reference
    ADDRESSES o|--o{ ORDERS : delivery_reference
    ORDERS ||--|{ PAYMENTS : records
    ORDERS ||--|{ ORDER_STATUS_HISTORY : records

    USERS {
        bigint id PK
        string name
        string email UK
        string phone UK
        string role
        boolean is_active
    }
    ADDRESSES {
        bigint id PK
        bigint user_id FK
        boolean is_default
    }
    CATEGORIES {
        bigint id PK
        string name
        string slug
        boolean is_active
    }
    MENU_ITEMS {
        bigint id PK
        bigint category_id FK
        string name
        string slug
        decimal price
        decimal discount_price
        boolean is_veg
        boolean is_available
        boolean is_featured
    }
    CARTS {
        bigint id PK
        bigint user_id FK
    }
    CART_ITEMS {
        bigint id PK
        bigint cart_id FK
        bigint menu_item_id FK
        int quantity
    }
    ORDERS {
        bigint id PK
        bigint user_id FK
        bigint address_id FK
        string order_number UK
        string status
        decimal subtotal
        decimal discount_amount
        decimal tax_amount
        decimal delivery_fee
        decimal total_amount
    }
    ORDER_ITEMS {
        bigint id PK
        bigint order_id FK
        bigint menu_item_id FK
        string item_name
        decimal unit_price
        int quantity
        decimal total_price
    }
    PAYMENTS {
        bigint id PK
        bigint order_id FK
        string payment_method
        string payment_status
        decimal amount
        decimal refunded_amount
        string currency
        timestamp paid_at
    }
    ORDER_STATUS_HISTORY {
        bigint id PK
        bigint order_id FK
        bigint changed_by FK
        string old_status
        string new_status
        string note
        timestamp created_at
    }
```

The order-to-items, order-to-payment and order-to-history minimums in this diagram express business invariants checked by the application/integrity tests; a foreign key alone does not guarantee a parent has at least one child. Payment rows can represent different payment records in the schema, but a normal demonstrated COD order has one COD payment. A cart may not exist until the application actually creates one.

### 4.2 Why these tables?

| Table | Purpose and important rule |
|---|---|
| users | Account identity, password hash, current role, unique email/phone, active flag |
| addresses | A customer's saved delivery locations; at most one default address per user |
| categories | Organized menu sections, slugs and visibility |
| menu_items | Catalog prices, discounts, dietary flag, availability and featured flag |
| carts | User-owned shopping cart; at most one per user |
| cart_items | Item and quantity associations; no duplicate product row in the same cart |
| orders | Order identifier, status, customer/address information, financial totals and timestamps |
| order_items | Snapshot of item name, effective unit price and quantity at checkout |
| payments | Amount, status, method, currency and optional gateway/refund metadata |
| order_status_history | Auditable changes including old/new status, actor, note and timestamp |

### 4.3 Relational integrity

- **Primary keys** uniquely identify rows.
- **Foreign keys** connect dependent rows, e.g. cart items to carts and order items to orders.
- **Unique constraints/indexes** protect email, phone, order numbers and one-cart/default-address rules (as applicable).
- **Check constraints** restrict quantities, valid values and monetary ranges where defined.
- **Generated values:** the recorded `order_items` migration computes `total_price` as `unit_price * quantity`; quantity must be between 1 and 99 and unit price must be positive.
- **Referential actions:** the recorded order-items migration restricts deletion of an order with items and sets the historical item's menu reference to NULL if its menu item is deleted. This preserves the stored name and price.
- Monetary columns use PostgreSQL decimal/numeric types. Many API amounts arrive as strings (e.g. `"679.35"`), not JavaScript numbers. Be consistent about decimal parsing and rounding.

### 4.4 Why both cart items and order items?

A cart is editable and represents what the customer intends to purchase. An order is a committed record. If a menu item is renamed or its price changes tomorrow, yesterday's order must still display the original food name and amount.

Order items therefore store a snapshot. The order also preserves delivery address information so a later edit to a saved address does not silently change the historical delivery destination.

### 4.5 Migration order

The observed sequence was `001_users`, `002_addresses`, `003_categories`, `004_menu_items`, `005_carts`, `006_cart_items`, `007_orders`, `008_order_items`, `009_payments`, `010_order_status_history`, `011_performance_indexes`, `012_menu_search_indexes`.

The order matters because referenced tables must exist before foreign keys are defined. `012` created the `pg_trgm` extension and menu search indexes. Versioned migrations are different from seed data: migrations define structure; seeds populate optional example records.

---

## 5. Authentication and authorization

### 5.1 Authentication flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as React login
    participant API as Auth API
    participant DB as Users table
    U->>F: Email + password
    F->>API: POST /api/auth/login
    API->>API: Validate input
    API->>DB: Find user by email
    DB-->>API: User + password hash
    API->>API: Compare password with bcrypt hash
    alt Valid active account
        API->>API: Sign HS256 JWT with string user ID as sub and expiry
        API-->>F: Token + account data
        F->>F: Initialize authenticated session
        F-->>U: Open role-appropriate pages
    else Invalid credentials or disabled
        API-->>F: 401 / 403
        F-->>U: Display error
    end
```

Registration validates name/email/password, prevents duplicate accounts, stores a password hash and creates a customer account. A registration request supplying an admin role does not grant public admin privileges (verified by tests).

### 5.2 Every protected request

```mermaid
flowchart TD
    S["Incoming request"] --> B{"Bearer token present?"}
    B -->|No| U["401 Authentication required"]
    B -->|Yes| V{"Valid signature, algorithm and token time?"}
    V -->|No| U
    V -->|Yes| ID{"Valid string user ID?"}
    ID -->|No| U
    ID -->|Yes| DB["Read current user from PostgreSQL"]
    DB --> E{"User exists?"}
    E -->|No| U
    E -->|Yes| AC{"Account active?"}
    AC -->|No| D["403 Forbidden"]
    AC -->|Yes| R{"Current database role allowed?"}
    R -->|No| D
    R -->|Yes| OW{"Object belongs to caller if customer-only?"}
    OW -->|No| NF["Not found / denied"]
    OW -->|Yes or admin operation| OK["Continue to business logic"]
```

The observed token-generation code sets `sub: String(userId)`, restricts signing to HS256 and uses the configured expiry. Authentication verifies the allowed algorithm and checks that the subject contains a valid positive PostgreSQL BIGINT-compatible ID. It fetches the actual database user rather than trusting a role in a JWT payload.

Benefits:
- A disabled or deleted user is not permitted simply because an older token exists.
- Forged role claims do not turn a customer into an administrator.
- Route-level RBAC and resource ownership checks solve different problems. RBAC checks the type of user; ownership checks whether the specific object belongs to the user.

**JWT is signed, not an encrypted password vault.** Do not embed passwords or secrets in JWT claims. Keep keys outside source; use HTTPS when deploying. UI route guards improve navigation but are not the security boundary: the API must enforce every access decision.

### 5.3 HTTP status codes demonstrated

| Status | Meaning | Example |
|---|---|---|
| 200 | Successful retrieval/update | Menu list or updated order |
| 201 | New resource created | Customer registration, placed order |
| 400 | Invalid request | Invalid filter or malformed JSON |
| 401 | Missing/invalid/expired authentication | Protected route without token |
| 403 | Authenticated but not allowed | Customer accessing admin payments |
| 404 | Missing resource or inaccessible ownership-scoped object | Another customer's order |
| 409 | State or uniqueness conflict | Duplicate email, invalid status jump, early COD confirmation |
| 413 | Request payload too large | Oversized JSON submission |
| 429 | Rate limit exceeded | Repeated login attempts |
| 500 | Unexpected server error | Failed transaction with safe public message |

---

## 6. Menu, address and cart management

### 6.1 Menu and categories

```mermaid
flowchart TD
    A["Admin creates or changes category / menu item"] --> V["Validate input and prices"]
    V --> D["Store in PostgreSQL"]
    D --> Q["Customer requests public menu"]
    Q --> F["Filter available items in active categories"]
    F --> S["Apply search, sorting, pagination"]
    S --> P["Compute/display selling price"]
    P --> UI["Customer selects food"]
```

Example seeded menu:

| Item | Original price | Discount price | Selling price |
|---|---:|---:|---:|
| Chicken Biryani | ₹249 | ₹199 | ₹199 |
| Margherita Pizza | ₹299 | ₹249 | ₹249 |
| Veg Burger | ₹149 | ₹119 | ₹119 |
| Paneer Butter Masala | ₹279 | — | ₹279 |
| Cold Coffee | ₹129 | — | ₹129 |

The selling price is the discount price when present, otherwise the normal price. The public menu excludes unavailable items; admins can see them and restore availability. A featured-item endpoint exposes featured available items according to catalog rules. Search, pagination and whitelisted sort options allow the UI to query only relevant rows.

### 6.2 Delivery addresses

A customer manages their own saved addresses. A default address makes checkout easier. The address model uses transactional behavior where updates must maintain the default-address invariant. Database integrity checks look for users with multiple defaults and users who have addresses but no default. During checkout the server must verify that the selected address belongs to the caller.

### 6.3 Cart logic

```mermaid
flowchart TD
    I["Customer selects food / quantity"] --> A["Authenticated cart API"]
    A --> V{"Valid item, quantity and availability?"}
    V -->|No| ER["Reject and show reason"]
    V -->|Yes| C["Find or create customer's cart"]
    C --> M["Add, update or remove cart item"]
    M --> R["Read cart joined to current menu data"]
    R --> T["Calculate subtotal, discount and availability"]
    T --> U["Return items, totals and can_checkout"]
    U --> UI["Update cart UI"]
```

The observed cart API returns totals such as `unique_items`, `total_quantity`, `original_subtotal`, `total_discount`, `subtotal`, and `unavailable_items`, plus `can_checkout`. Database rules and transactional changes protect one cart per user and one row per product in that cart.

Do not equate a cart with a reservation. Food can become unavailable or increase in price between adding it and checkout. The backend must revalidate the cart at checkout; the UI's prior estimate is not proof that an order can be created.

---

## 7. Checkout: order placement and atomicity

This is the most important backend workflow to understand for an interview.

### 7.1 Checkout sequence

```mermaid
sequenceDiagram
    participant C as React Checkout
    participant A as Orders API
    participant S as Order service
    participant T as withTransaction/client
    participant D as PostgreSQL
    C->>A: POST /api/orders (address, COD, valid token)
    A->>A: Validate role and body
    A->>S: Place customer order
    S->>T: Begin transaction
    T->>D: BEGIN
    S->>D: Read customer's address and cart through transaction client
    S->>D: Check current catalog prices and availability
    alt Valid non-empty cart and address
        S->>S: Calculate authoritative totals
        S->>D: Insert order with delivery snapshot
        S->>D: Insert order item snapshots
        S->>D: Insert pending COD payment
        S->>D: Insert initial status history
        S->>D: Clear cart items
        T->>D: COMMIT
        S-->>A: Complete order
        A-->>C: 201 Created
    else Invalid data or any write fails
        T->>D: ROLLBACK
        S-->>A: Application / database error
        A-->>C: Safe error response
    end
    T->>T: Release pooled client
```

The exact query sequence may differ in the current code; the atomic invariant is what matters. Cart clearing, order items, payment and initial status must succeed together. If an error occurs, the cart and all other persisted records must remain consistent.

### 7.2 Pricing working example

The development logs recorded an order total of **₹679.35** with:

- Original subtotal: ₹797.00
- Discount: ₹150.00
- Discounted subtotal: ₹647.00
- Delivery fee: ₹0.00
- Tax: ₹32.35
- Final amount: ₹679.35

One illustrative cart combination matching those numbers is two Chicken Biryani and one Margherita Pizza:

| Item | Quantity | Original subtotal | Selling subtotal |
|---|---:|---:|---:|
| Chicken Biryani | 2 | ₹498.00 | ₹398.00 |
| Margherita Pizza | 1 | ₹299.00 | ₹249.00 |
| Total | 3 | ₹797.00 | ₹647.00 |

```text
originalSubtotal = sum(original unit price × quantity)
discountedSubtotal = sum(effective selling unit price × quantity)
discountAmount = originalSubtotal - discountedSubtotal

tax = 647.00 × 5% = 32.35  (observed example)
total = originalSubtotal - discountAmount + deliveryFee + tax
      = 797.00 - 150.00 + 0.00 + 32.35
      = 679.35
```

Another recorded order had subtotal ₹149, discount ₹30, delivery ₹40, tax ₹5.95 and total ₹164.95. These examples indicate the implemented pricing logic, not a statement about legal tax rules. Verify the fee threshold, rates and rounding in the order service; they are intentionally not guessed here.

**Why calculate on the server?** A browser can be manipulated. Accepting a client-supplied total could allow ordering expensive items for a lower amount. The server should use persisted menu data and validated quantities to determine the charge.

### 7.3 Central transaction helper

```mermaid
flowchart TD
    S["Acquire client from pool"] --> B["BEGIN"]
    B --> C["Run callback using same client"]
    C --> Q{"All operations successful?"}
    Q -->|Yes| COM["COMMIT"]
    Q -->|No| R["ROLLBACK; preserve original error"]
    COM --> F["Release client"]
    R --> E{"Connection still usable?"}
    E -->|Yes| F
    E -->|No| DIS["Discard broken client on release"]
    F --> END["Return result or propagate error"]
    DIS --> END
```

Simplified illustrations (not drop-in source):

```js
// Use the transaction client for every related database operation.
return withTransaction(async (client) => {
  // Verify the user's cart and address.
  // Create order, item snapshots, pending COD payment, history.
  // Clear cart only within the same transaction.
  return completedOrder;
});
```

The helper was introduced to consolidate the repeated client acquisition, transaction and release logic in order/payment/address/cart operations. A model that accidentally calls `pool.query()` instead of the passed transaction client can execute outside the transaction; keeping this boundary consistent is essential.

### 7.4 ACID in practical terms

| Property | Project example |
|---|---|
| Atomicity | Checkout completes all writes or rolls back the group |
| Consistency | Valid order totals, relationships and payment states remain within business and DB constraints |
| Isolation | Concurrent transactions must avoid conflicting updates to shared rows; verify row locks and unique constraints for each race-sensitive operation |
| Durability | Committed orders remain stored in PostgreSQL according to its configured durability behavior |

A database connection pool does not automatically provide atomicity. A transaction on one acquired client groups statements; appropriate locking/constraints and state re-checks protect contested changes.

### 7.5 Verified rollback scenario

A dedicated automated checkout rollback suite temporarily induced a database failure during checkout, then verified:

1. The failed request did not create a partial order.
2. The customer cart stayed intact.
3. No failed checkout appeared in order history.
4. The connection recovered after the failure.
5. Retrying after removing the test failure created exactly one complete order with correct totals, pending COD and cleared cart.

The suite passed 16 tests. This is stronger evidence than merely checking a successful order.

---

## 8. Order lifecycle and cancellation

### 8.1 Main state machine

```mermaid
stateDiagram-v2
    [*] --> pending: Checkout succeeds
    pending --> confirmed: Admin accepts
    pending --> cancelled: Eligible cancellation
    confirmed --> preparing: Kitchen starts
    preparing --> ready: Packed
    ready --> out_for_delivery: Dispatched
    out_for_delivery --> delivered: Delivered
    delivered --> [*]
    cancelled --> [*]
```

This diagram shows the demonstrated progression and pending cancellation. It does not assert additional cancellation transitions that are not confirmed by the excerpts. Check the backend transition map and frontend `orderTransitions.js` for the exact permitted set.

| State | Meaning |
|---|---|
| pending | Order submitted; awaiting kitchen action |
| confirmed | Kitchen accepted |
| preparing | Food being prepared |
| ready | Food packed/ready |
| out_for_delivery | Food dispatched |
| delivered | Order delivered; terminal |
| cancelled | Order cancelled; terminal |

The UI displays allowed actions instead of a free-form arbitrary status selector. Backend validation remains authoritative, so a manipulated browser cannot bypass a state rule. The logs show a direct pending → delivered change returning 409 and tests verify that preparing cannot be cancelled, terminal states have no next action, and duplicate cancellation is rejected.

### 8.2 Admin status update

```mermaid
flowchart TD
    A["Admin requests status update"] --> R["Authenticate, authorize, validate"]
    R --> L["Load order and current state in transaction"]
    L --> X{"Order exists and transition permitted?"}
    X -->|No| E["404 / 409; no changes"]
    X -->|Yes| U["Update order status and relevant timestamp"]
    U --> H["Append status history with actor and note"]
    H --> C["Commit"]
    C --> V["Refresh order details / dashboard"]
```

Example verified history for one order: null → pending (customer) → confirmed → preparing → ready → out_for_delivery → delivered (admin). History records the actor, previous status, next status, note and creation time. This supports tracking and investigating the recorded progression.

### 8.3 Customer cancellation

```mermaid
flowchart TD
    C["Customer requests cancellation"] --> O{"Order belongs to customer?"}
    O -->|No| NF["404"]
    O -->|Yes| S{"Current state allows cancellation?"}
    S -->|No| CON["409"]
    S -->|Yes| TX["Begin / use transaction"]
    TX --> U["Set order cancelled and cancellation details"]
    U --> P["Mark pending COD payment failed"]
    P --> H["Append history"]
    H --> Q{"All writes succeeded?"}
    Q -->|Yes| OK["Commit and return updated order"]
    Q -->|No| RB["Rollback and return error"]
```

Order items are preserved after cancellation: the order is a historical record, not a shopping cart to be deleted. The cancellation tests checked invalid reasons, cross-customer access, duplicate cancellation, status history and the payment update.

---

## 9. Cash-on-delivery payment logic

### 9.1 Order state is not payment state

| Situation | Order status | Payment status |
|---|---|---|
| Customer places COD order | pending | pending |
| Kitchen preparing | preparing | pending |
| Delivered but collection not confirmed | delivered | pending |
| Admin confirms cash received | delivered | paid |
| Pending order cancelled | cancelled | failed |

The observed payment model also supports fields for refunded amount, gateway order/payment IDs, transaction ID, failure reason and currency; schema fields do not prove a real online payment gateway or refund execution is implemented. COD is the demonstrated working payment method.

### 9.2 COD confirmation

```mermaid
flowchart TD
    A["PATCH /api/payments/admin/order/:orderId/confirm"] --> R["Authenticate admin and validate order ID"]
    R --> TX["Start transaction and retrieve relevant records"]
    TX --> D{"Order delivered?"}
    D -->|No| E["409: COD confirmation not allowed"]
    D -->|Yes| P{"Eligible COD record?"}
    P -->|Already paid| I["Return existing paid result"]
    P -->|Missing or not eligible| ER["Reject based on business rule"]
    P -->|Pending| U["Mark payment paid and set paid_at"]
    U --> COM["Commit"]
    COM --> V["Refresh dashboard and payment history"]
    I --> V
```

The recorded payment model contains a `FOR UPDATE` query for a COD payment row. Rechecking the record inside an appropriate transaction helps manage concurrent confirmation. The exact duplicate-record/rejection rules should be confirmed against `payment.service.js`.

**Idempotency:** repeating a successful confirmation returned the same paid record and original `paid_at` in testing. That protects against unnecessarily recording another payment from a duplicate request. The frontend also disables the confirmation action for already-paid records. This specific business operation was demonstrated as idempotent; do not claim that every POST/PATCH operation has general idempotency support.

### 9.3 Admin payment filtering

`GET /api/payments/admin` supports observed query parameters `status`, `paymentMethod`, `search`, `page` and `limit`. The model joins payments, orders and users; it searches and filters using bound values and returns a separate pagination count. An invalid status produced 400. A customer attempting admin access produced 403.

### 9.4 Reconciliation

The following sample is an illustration of the recorded four-order development dataset, not real business revenue:

| Order | Order status | Payment status | Amount |
|---|---|---|---:|
| 1 | delivered | paid | ₹679.35 |
| 2 | cancelled | failed | ₹164.95 |
| 3 | cancelled | failed | ₹679.35 |
| 4 | delivered | paid | ₹679.35 |

All four recorded COD amounts matched their corresponding order totals. Revenue from the two paid orders was ₹1,358.70, with no pending or refunded amount in the dataset. Failed/cancelled COD records are not counted as collected revenue.

---

## 10. Admin dashboard and reporting

```mermaid
flowchart LR
    O[("orders")] --> Q["Order status counts + recent orders"]
    P[("payments")] --> R["Revenue, pending amount, refunds"]
    P --> S["Daily collections by paid_at"]
    U[("users")] --> C["Customer statistics"]
    M[("menu_items + categories")] --> A["Menu availability and categories"]
    I[("order_items + orders")] --> B["Popular delivered items"]
    Q --> API["Dashboard API"]
    R --> API
    S --> API
    C --> API
    A --> API
    B --> API
    API --> UI["Admin cards, lists and charts"]
```

The dashboard is restricted to admins. PostgreSQL performs aggregation rather than downloading complete tables into the browser.

| Report | Observed logic |
|---|---|
| Order counts | Count rows by order status |
| Revenue/payment counts | Use payment status, collected amounts and refunds rather than counting cancelled/unpaid orders as money |
| Customers | Count customer-role users, active/inactive, and those created in the last 30 days |
| Menu | Join menu items to categories; count available items only when both item and category are active |
| Recent orders | Join customer information; sort by created_at DESC and id DESC, limit results |
| Popular items | Group delivered order items by reference/name, sum quantity and item sales, count distinct orders |
| Daily sales | Generate a complete series of dates in Asia/Kolkata, left join INR collections by paid_at, fill empty days with zero |

For refunds, distinguish **gross collections** from **net collected revenue**, and explain how timestamps/currency affect reports. The recorded daily-sales query labels its sum `gross_collections` and includes paid/refunded/partially-refunded payment statuses. Its purpose is gross historical collections, not net daily revenue. Verify the revenue-statistics formula in the current dashboard model before changing financial rules.

---

## 11. Frontend architecture

### 11.1 Page and role routing

```mermaid
flowchart TD
    R["React Router AppRoutes"] --> C["CustomerLayout"]
    R --> A["PublicRoute + AuthLayout"]
    R --> AD["ProtectedRoute: admin"]
    C --> PUB["Public: Home / Menu / FoodDetails"]
    C --> PR["ProtectedRoute: customer"]
    PR --> CP["Cart / Addresses / Checkout / Orders / Payments / Profile"]
    A --> LG["Login / Register"]
    AD --> AL["AdminLayout"]
    AL --> P["Dashboard / Categories / MenuItems / Orders / Payments"]
    R --> NF["NotFound"]
```

The recorded routing code includes paths `/`, `/menu`, `/menu/:id`, `/cart`, `/addresses`, `/checkout`, `/order-success/:id`, `/orders`, `/orders/:id`, `/payments`, `/profile`, `/login`, `/register`, `/admin/dashboard`, `/admin/categories`, `/admin/menu-items`, `/admin/orders`, `/admin/orders/:id` and `/admin/payments`. The `/admin` index navigates to its dashboard.

### 11.2 UI data flow

```mermaid
flowchart LR
    E["User changes filter / performs action"] --> S["Page state"]
    S --> API["API service"]
    API --> B["Backend validation + response"]
    B --> ST["Update data, error or loading state"]
    ST --> UI["Render table/cards/status badges"]
    UI --> E
```

The frontend should render loading, error, empty, and populated states rather than treating an empty array as a failure. Dialogs collect and confirm actions; the backend response determines final success. Pagination and filters are naturally represented in page state and API query parameters.

### 11.3 Code splitting and failure handling

Previously the production frontend build had a single main chunk of approximately 1,032 kB and reported a warning. The route refactor introduced `React.lazy` and dynamic imports for 20 page components. The recorded optimized build produced a roughly 369 kB main chunk and a separate roughly 460 kB Dashboard chunk, with no oversized chunk warning. Those are minified build outputs; total downloaded bytes depend on navigation and shared chunks.

```mermaid
flowchart LR
    U["Navigate to route"] --> L["Request lazy page module"]
    L --> Q{"Loaded?"}
    Q -->|Not yet| SP["Suspense: PageLoader"]
    Q -->|Yes| P["Render page inside layout"]
    L -->|Import/render error| EB["ErrorBoundary fallback"]
```

Lazy loading defers code for pages until needed. `Suspense` displays a loader; route-level `ErrorBoundary` provides a rendering-error fallback. It does not catch every rejected asynchronous event by itself, so API services and UI actions still need explicit error handling.

The frontend helper `orderTransitions.js` exposes functions such as `getAllowedNextStatuses`, `canTransitionTo`, `getOrderActions`, `isTerminalOrder` and `canConfirmCodPayment`. This avoids duplicating action logic across components, while the server provides the actual enforcement.

---

## 12. Reliability, performance and observability

### 12.1 Pooling

```mermaid
flowchart TD
    REQ["Concurrent API requests / transactions"] --> POOL["Shared pg pool"]
    POOL --> Q{"Idle connection available?"}
    Q -->|Yes| C["Reuse client"]
    Q -->|No, below max| N["Establish client"]
    Q -->|No, at max| W["Wait within configured timeout"]
    C --> DB[("PostgreSQL")]
    N --> DB
    W --> C
    DB --> REL["Release client after work"]
    REL --> POOL
```

Pooling avoids establishing a new database connection for every request. The recorded development pool allowed 10 connections; the test pool allowed 5. A concurrency test executed 20 concurrent transactions, ending with 10 idle and 0 busy/waiting connections. This demonstrates bounded connection reuse in the tested scenario rather than proving all load conditions are handled.

If multiple backend instances are added, every instance has its own pool. Total connections across instances and other database clients must fit the database connection budget. Timeouts reduce the impact of queries indefinitely holding resources; inspect the centralized env and pool settings for actual configured values.

### 12.2 Indexes

Indexes accelerate applicable lookups and sort patterns but add storage and write overhead. The project includes foreign-key and status indexes, order creation date indexes, and later performance/search migrations.

| Access pattern | Why index it |
|---|---|
| Orders of a customer | Restrict by user_id |
| Admin orders by status | Restrict by status, often sort by time |
| Payment lookup by order | Find associated payment records |
| Payment collections by date | Range scan by paid_at when supported by the relevant index |
| Status timeline | Fetch history by order_id, order by time |
| Menu search | Trigram indexes can help suitable substring search predicates |

Observed PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)` queries returned around 0.10–0.22 ms execution time for selected order/payment queries on four orders and four payments. Sequential scans were used on these tiny tables, which is reasonable. Do not present those timings as production-scale benchmarks or assume adding an index forces the planner to use it.

A test database had 42 indexes after migrations 001–012. The earlier development database had 34 before the additional index migrations. Verify the current counts and plans when demonstrating the project.

### 12.3 Error handling and logging

```mermaid
flowchart TD
    R["Request arrives"] --> ID["Assign request ID"]
    ID --> M["Middleware + route"]
    M --> OK{"Successful?"}
    OK -->|Yes| SU["Send response"]
    OK -->|No| E["Central error handler / validation response"]
    E --> ER["Safe HTTP error"]
    SU --> L["Log status and duration"]
    ER --> L
    L --> O["Structured diagnostic log"]
```

The backend returns a request ID header, and a tested 404 response also included `requestId` in JSON. Not every observed error body contained it, so callers should use the header for correlation. Structured logs record useful request information such as method, path, status, duration and user ID without intentionally logging credentials. Review logs and error sanitization before a public deployment; development stack traces were observed.

Observed safeguards include Helmet headers, controlled CORS origin, payload size limits and login rate limiting. The 11th repeated invalid login received 429 in one local test. Rate limiting and headers are complementary controls, **not proof of complete security**.

### 12.4 Environment and process lifecycle

```mermaid
flowchart TD
    START["Start process"] --> ENV{"Environment valid?"}
    ENV -->|No| FAIL["Fail fast"]
    ENV -->|Yes| DB{"Database check succeeds?"}
    DB -->|No| FAIL
    DB -->|Yes| PORT{"HTTP listener starts?"}
    PORT -->|No| STOP["Close pool and exit nonzero"]
    PORT -->|Yes| RUN["Serve API"]
    RUN --> SIG["SIGINT / SIGTERM"]
    SIG --> CLOSE["Close HTTP server; close pool"]
    CLOSE --> EXIT["Exit"]
```

A missing DB password originally prevented startup through validation. A duplicate process listening on port 5000 produced `EADDRINUSE` and graceful cleanup with exit code 1. A successful shutdown using Ctrl+C closed the HTTP server and DB pool. Keep the backend terminal running when calling curl from a separate terminal; Ctrl+C stops the running server.

### 12.5 SQL and access boundaries

User-provided values should be bound as SQL parameters (e.g. `WHERE id = $1`) rather than concatenated into SQL. Dynamic structural SQL such as sort directions or columns must come from validated allowlists; values cannot safely stand in for arbitrary SQL identifiers. The observed payment-query code builds conditions using numbered placeholders and binds search values. The JWT suite tested various invalid/tampered tokens and authorization failures. Full SQL-injection resistance across all endpoints requires a completed test/audit and should not be assumed from a few parameterized queries.

---

## 13. Testing and database isolation

### 13.1 Test architecture

```mermaid
flowchart LR
    T["npm test / NODE_ENV=test"] --> ENV["Load .env.test and validate safety"]
    ENV --> DBCHK["Verify test DB and role"]
    DBCHK --> RESET["Reset and seed disposable test database"]
    RESET --> FIX["Create test users and fixtures"]
    FIX --> API["Exercise real Express APIs"]
    API --> DB[("cloud_kitchen_test")]
    API --> ASSERT["Assert status, response, persisted state"]
    DB --> ASSERT
    ASSERT --> CLEAN["Close test pool"]
    DBCHK -. "Reject development database identity" .-> DEV[("cloud_kitchen — not used by tests")]
```

Use a separate disposable database and user because tests may reset tables and create failure fixtures. The recorded PostgreSQL grant checks confirmed that the test role could not connect to the development DB and the development role could not connect to the test DB. The two environments loaded different .env files, database names and roles. Test execution uses sequential file concurrency to avoid shared-reset interference.

### 13.2 What was tested?

| Area | Example scenarios |
|---|---|
| Health | App, database, request ID, unknown route |
| Authentication | Valid/invalid login, registration, no public admin registration, inactive user |
| Addresses | Creation, default management, ownership and invalid inputs |
| Categories/menu | CRUD, visibility, prices, search, filtering, pagination, RBAC |
| Cart | Cart uniqueness, quantity operations, empty states, totals and availability |
| Orders | Checkout, correct totals, snapshots, customer ownership, admin search, cancellation/history |
| Payments | Order/payment consistency, COD business rules, permissions |
| Dashboard | Aggregated metrics, data fixtures and admin restrictions |
| Transactions | Commit, rollback, original error preservation and recovery |
| Checkout rollback | No partial data, preserve cart, successful retry |
| JWT security | Invalid/tampered/expired tokens, unsupported algorithms, deleted or inactive user, forged role claims |
| Frontend transition helper | Allowed transitions, terminal states, valid COD-confirmation actions |

### 13.3 Recorded evidence

| Verification | Result at documented baseline |
|---|---|
| Backend automated suite | 353/353 passed across 13 suites (~21.9 s in the final recorded run) |
| JWT security suite | 25/25 passed |
| Checkout rollback suite | 16/16 passed |
| Standalone transaction test | 10/10 passed, including 20 concurrent transactions |
| SQL integrity checks | 31/31 passed on recorded data: zero violations |
| Frontend transition helper | 19/19 passed |
| Frontend lint and production build | Passed with zero lint warnings/errors in recorded optimized build |
| Runtime dependency audit | Reported zero production vulnerabilities at that point; later full audit showed two moderate dev-only advisories involving nodemon/minimatch |

The table records an earlier development run. See the [implementation progress report](implementation-progress.md) for the latest regression runs and source coverage. The frontend suite uses Vitest and jsdom for component, route and API session tests.

### 13.4 Useful local commands

From `backend/`, after confirming you have a correctly isolated test database:

```bash
npm test
npm run test:auth
node scripts/testConnectionPool.js
node scripts/testTransactions.js
```

Diagnostic scripts may have their own environment selection or database effects. Read each one first; set `NODE_ENV=test` and verify database identity before any script that mutates data.

Read-only integrity audit against your development DB:

```bash
psql -h localhost -U cloud_kitchen_user -d cloud_kitchen \
  -v ON_ERROR_STOP=1 -f src/database/checks/integrity_checks.sql
```

Review the result rows for violations; a script that prints FAIL rows does not necessarily return a nonzero process status unless it explicitly raises an error.

From `frontend/`:

```bash
node scripts/testOrderTransitions.js
npm run lint
npm run build
```

---

## 14. Interview preparation

### 14.1 Thirty-second introduction

> I built a full-stack Cloud Kitchen application using React, Express and PostgreSQL. Customers can browse a dynamic menu, manage their cart and delivery addresses, place COD orders and track their delivery. Administrators have separate role-protected screens for managing menu items, processing orders, confirming payments and viewing business analytics. On the backend I used layered REST APIs, JWT authentication, relational constraints, and transactions to keep orders, payments and carts consistent. At the recorded development baseline, 353 backend tests and 31 database integrity checks passed.

Use the test figures only while the results remain accurate; distinguish local engineering tests from real user adoption or production performance.

### 14.2 Two-minute technical walkthrough

> The frontend uses React with separate customer and admin layouts. Protected routes are based on the user's session, and pages call REST APIs through service functions. The backend is a layered Express application: routes handle URL mapping, middleware handles authentication and validation, controllers manage HTTP responses, services implement business rules, and models handle PostgreSQL queries.
>
> I designed ten relational tables. Each customer has a cart, addresses, and orders; every order records item snapshots, a payment, and a status history. The key design decision was atomic checkout. The backend recalculates pricing using current menu data, writes the order and related records, and clears the cart only within a committed transaction. A shared transaction helper makes rollback and client release consistent across operations.
>
> The admin workflow is a state machine from pending through delivered, with allowed cancellation and explicit status history. COD payments are confirmed separately after delivery. This prevents a premature payment from appearing as revenue and makes repeated payment confirmation safe in the tested case.
>
> I also added request logging, health checks, connection pooling, indexes, environment validation and automated tests against an isolated PostgreSQL test database. I validated failure recovery by forcing a checkout error and verifying that it produced no partial order and preserved the customer's cart. On the frontend, I reduced the initial bundle by splitting route-level page code.

### 14.3 Frequently asked interview questions

| Question | Answer in your own words |
|---|---|
| Why PostgreSQL instead of MongoDB? | Orders, payments, users, addresses and items have clear relationships and integrity requirements. PostgreSQL provides relational joins, numeric columns, constraints and transactions suitable for this model. MongoDB could also support transactions, but the relational model fit this project. |
| Is this MVC or microservices? | It is a layered monolith with MVC-style resource modules and an explicit service/data-access separation. The frontend and API are separate applications, not multiple independently deployable backend services. |
| What is the hardest technical problem? | Keeping checkout atomic when several database writes and cart clearing must happen together, including failure recovery. Explain the rollback/failure test. |
| Why not calculate totals in React? | React can estimate and display them, but clients can alter requests. The server must use persisted prices and quantities and own the final financial calculation. |
| What happens if a food item is removed after an order? | Historical name and effective price are stored in the order item. The observed FK can set the original menu reference to NULL without removing the historical row. |
| What if a customer adds an item that is later unavailable? | The backend rechecks availability at checkout and rejects invalid purchase attempts while preserving cart data. |
| What are ACID properties? | Atomicity: all checkout writes or none. Consistency: valid constraints/business invariants. Isolation: concurrent operations need correct transaction scope and conflict handling. Durability: committed records persist according to database configuration. |
| What is a database connection pool? | A reusable bounded set of connections. Queries borrow connections instead of creating a TCP/database session for every request. Transactions reserve one client for their related statements. |
| Why release a client in finally? | Otherwise failures can leak checked-out clients, causing requests to queue until the pool is exhausted. A broken client may need to be discarded. |
| Can you guarantee concurrent checkout won't duplicate? | The backend uses transactions and database constraints; tests verified no partial orders and repeated checkout after clearing was rejected. For simultaneous submissions, describe the exact locking/unique/idempotency guarantees only after checking the code and concurrency tests. |
| How is password storage handled? | Passwords are hashed with bcryptjs, not stored as plaintext. Login compares the supplied password against the stored hash. |
| What is the difference between authentication and authorization? | Authentication verifies who is calling; authorization determines whether that user can perform the requested operation and access that particular resource. |
| Why use the database role rather than a JWT role claim? | A token can become stale when a role or account is changed. The validated token subject identifies a user whose current role and active status are fetched from the database. |
| How do you prevent customers seeing other customers' orders? | The customer endpoint scopes retrieval to the authenticated user's ID. Tests verified ownership failures, including cross-customer reading and cancellation. |
| What if a customer calls an admin API directly? | Server-side middleware checks the allowed role and returns 403 for an authenticated customer, independently of frontend navigation. |
| How do you prevent SQL injection? | Bind all externally supplied data in parameterized SQL and validate inputs; use fixed allowlists for SQL structure. Do not claim every route has been audited unless verified. |
| Why use HTTP 409 for invalid transition? | The request is valid in format but conflicts with the current resource state. A pending order cannot jump directly to delivered. |
| Why separate order and payment statuses? | A delivered order may still have an unconfirmed COD payment. Delivery fulfillment and collection are different facts. |
| Why use a status-history table? | The current status alone loses the sequence and actor. History stores each change with timestamp, actor and optional explanation. |
| Is payment confirmation idempotent? | For the observed COD confirmation endpoint, confirming an already paid record returned the existing result with the same paid_at. Broader payment/idempotency semantics need separate verification. |
| What is the difference between gross and net collections? | Gross represents recorded collections before refunds; net subtracts refunded amounts as defined by the reporting rule. Unpaid/failed payments are not collections. |
| Why add indexes? | They help appropriate filters, joins and sorting avoid costly scans at larger scale. They also consume storage and slow writes. Explain the actual query plan rather than saying indexes always make every query faster. |
| Why does EXPLAIN show Seq Scan despite indexes? | The planner estimates a full scan of a tiny table is cheaper than an index lookup. Our four-row dataset is not sufficient evidence for production performance. |
| What are request IDs useful for? | Correlating an API failure in the frontend with backend logs, particularly when many requests happen together. |
| Why use lazy loading? | It splits route code so the visitor doesn't need to load admin/dashboard modules initially. The recorded main chunk declined from ~1,032 kB to ~369 kB. |
| How do you test without risking development data? | Use separate test credentials and database with restricted CONNECT privileges, guarded environment selection, fixtures and reset logic. Verify the target before running destructive tests. |
| Is this production-ready? | It has tested core COD workflows and backend controls. Deployment infrastructure, load/security verification, browser tests, backups and operational readiness still need confirmation. |

### 14.4 Strongest challenge story (STAR)

**Situation:** Checkout changes several related tables. A failure after inserting an order but before creating a payment or clearing the cart could leave inconsistent records.

**Task:** Ensure order creation, item snapshots, COD payment, status history and cart cleanup behave as one logical operation.

**Action:** Use a shared database transaction helper, pass the same client through related operations, roll back on any failure, and release/discard connections appropriately. Write a test that induces a mid-checkout database failure and verifies original state plus recovery on retry.

**Result:** The dedicated rollback suite passed 16 checks; the transaction script passed 10 checks including 20 concurrent transactions without remaining busy/waiting connections; the full recorded backend run passed 353 tests. SQL integrity checks also reported zero violations in 31 categories. These are local repeatable correctness results, not production traffic numbers.

### 14.5 Whiteboard explanation

Draw four boxes first:

```text
React UI  →  Express routes / middleware
                    ↓
             Service business rules
                    ↓
             Models → PostgreSQL
```

Then choose **one** detailed flow (checkout is the best):
1. JWT confirms identity and customer access.
2. Read owned address/cart and validate item availability.
3. Calculate prices from database data.
4. Group order, snapshots, payment and history, plus cart cleanup, in one transaction.
5. Commit all writes or roll back on failure.
6. Admin advances the order state; after delivery confirms COD.
7. Dashboard derives collections from eligible payment records.

For a deeper database discussion, draw users → carts/cart_items and users → orders → order_items/payments/history, then explain why snapshots and transactions preserve purchase details.

### 14.6 Resume-ready bullets

Adapt these to your actual contributions and current test results:

- Developed a full-stack Cloud Kitchen platform with React, Node.js, Express and PostgreSQL, implementing role-based customer ordering, menu management, order tracking, COD payments and administrative analytics.
- Designed a relational database and transactional checkout workflow with historical price/address snapshots, order-state enforcement, payment reconciliation and rollback recovery.
- Built automated API and JWT security regression tests, reaching 353 passing tests at the documented baseline; validated data integrity through 31 SQL checks and improved initial frontend loading through route-level code splitting.

### 14.7 Demonstration plan for an interviewer

| Time | Show |
|---|---|
| First 30 seconds | Customer menu and login; explain roles |
| Next minute | Add food, select address, place COD order and inspect total |
| Next minute | Admin view, update order through permitted stages, confirm payment |
| Next 30 seconds | Customer sees order timeline and payment status |
| Final minute | Show backend folder layers, database ER diagram, and actual fresh test output |

Avoid showing live credentials in the terminal, source, screenshots or browser. Use only demonstration data.

---

## 15. Known limitations and next steps

Use the [API reference](api.md) for current routes and payloads, and the [implementation progress report](implementation-progress.md) for verification results.

- **Online payments:** COD is demonstrated. Gateway-related columns alone do not establish a working Razorpay/Stripe integration, webhook verification or actual refunds.
- **Frontend validation:** Browser-level accessibility, responsive layout and end-to-end checkout remain outside the current test suite.
- **Security:** The backend suite covers JWT, SQL inputs, resource ownership, role checks, validation, rate limits, headers, CORS and sensitive responses. Account-enumeration resistance remains a separate review item.
- **Dependencies:** CI audits both application lockfiles. Use the progress report for the results of the latest local audit.
- **Migrations:** The migration runner applies numbered SQL files in a transaction and records their filenames in `schema_migrations`. Add a numbered SQL file for each future schema change.
- **Performance:** Measurements were made with a tiny local dataset. Add representative load, volume, concurrency and query-plan testing before claiming scale.
- **Operations:** Docker Compose has been exercised with HTTPS and a fresh database on loopback. GitHub-hosted CI, image publication, an actual deployment, and operational backup and restore drills remain separate steps. See the [deployment runbook](deployment.md).

**Key takeaway:** The most valuable parts of this project are not just CRUD screens. Explain the decision to store historical order data, enforce authorization and state transitions on the server, calculate prices authoritatively, implement all-or-nothing checkout, and test the failure cases.
