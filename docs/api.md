# Cloud Kitchen API

Use `http://localhost:5000/api` for the standalone backend, or `http://localhost:8080/api` with local Docker Compose. In production, use `https://<your-domain>/api`. The paths in the endpoint tables are relative to `/api`.

Send JSON request bodies with `Content-Type: application/json`. For protected endpoints, send the token returned by registration or login as `Authorization: Bearer <token>`. Customer resources are scoped to the authenticated user. The API checks the account's current role and active status in PostgreSQL.

Use strings for PostgreSQL bigint identifiers in request bodies to preserve integer precision. Monetary fields in responses may be fixed-point decimal strings. Prices and order totals are in Indian rupees. The server calculates checkout totals using the current cart and menu prices.

## Responses and limits

Most successful endpoints return HTTP 200 with `success`, `message` and, where applicable, `data`. Registration and resource creation return 201. Paginated endpoints return `data` as an array and a top-level `pagination` object with `page`, `limit`, `total` and `totalPages`. Lists with pagination accept a positive `page` and a `limit` from 1 to 100.

Errors return `success: false` and a `message`. Validation errors include an `errors` array with `field` and `message`. Read `X-Request-ID` from the response for support and log correlation. Authentication and protected responses include `Cache-Control: no-store`.

| Status | Meaning |
| --- | --- |
| 400 | Invalid JSON, invalid fields, or request violates a business rule |
| 401 | Authentication required or credentials rejected |
| 403 | Role denied or account disabled |
| 404 | Unknown route or resource unavailable to the caller |
| 409 | Record conflict, such as a duplicate email or a conflicting state change |
| 413 | Request exceeds the 1 MB body limit |
| 429 | Rate limit reached |
| 500 | Unexpected server error |
| 503 | Database health check failed |

The general API limit is 300 requests per minute per IP, excluding application liveness. Registration permits five requests per hour per IP. Login permits ten unsuccessful attempts per 15 minutes per IP. Check `RateLimit` and `Retry-After` on a rate-limited response.

## Service and authentication

| Method | Path | Access | Request or response |
| --- | --- | --- | --- |
| GET | `/health` | Public | Process liveness, uptime and timestamp |
| GET | `/health/db` | Public | Database reachability |
| POST | `/auth/register` | Public | Required `name`, `email`, `password` and optional `phone`. Returns `data.user` and `data.token`. |
| POST | `/auth/login` | Public | `email`, `password`. Returns `data.user` and `data.token`. |
| GET | `/auth/me` | Authenticated | Returns `data.user`. |
| GET | `/auth/admin/test` | Admin | Returns the authenticated administrator in `data.user`. |

The unprefixed `GET /` returns a service banner when called directly on Express.

## Categories

| Method | Path | Access | Request or response |
| --- | --- | --- | --- |
| GET | `/categories` | Public | Active categories |
| GET | `/categories/:id` | Public | Active category |
| GET | `/categories/admin` | Admin | Categories including inactive entries |
| POST | `/categories` | Admin | Required `name`, optional `description`, `imageUrl` and `displayOrder` |
| PATCH | `/categories/:id` | Admin | Partial update of category creation fields |
| PATCH | `/categories/:id/status` | Admin | Boolean `isActive` |
| DELETE | `/categories/:id` | Admin | Delete a category with no menu items |

## Menu

| Method | Path | Access | Request or response |
| --- | --- | --- | --- |
| GET | `/menu` | Public | Paginated menu |
| GET | `/menu/featured` | Public | Paginated featured menu |
| GET | `/menu/:id` | Public | Menu item details |
| GET | `/menu/admin` | Admin | Paginated administrative menu |
| POST | `/menu` | Admin | Required `categoryId`, `name` and `price` |
| PATCH | `/menu/:id` | Admin | Partial update of menu creation fields |
| PATCH | `/menu/:id/availability` | Admin | Boolean `isAvailable` |
| PATCH | `/menu/:id/featured` | Admin | Boolean `isFeatured` |
| DELETE | `/menu/:id` | Admin | Delete a menu item |

Optional creation fields are `description`, `discountPrice`, `imageUrl`, `isVeg`, `isAvailable`, `isFeatured` and `preparationTime` in minutes. Image URLs use HTTP or HTTPS. List filters include `categoryId`, `isVeg`, `isFeatured`, `search`, `minPrice`, `maxPrice`, `sort`, `page` and `limit`. Sort options are `newest`, `oldest`, `price_asc`, `price_desc`, `name_asc` and `name_desc`.

## Addresses and cart

| Method | Path | Access | Request or response |
| --- | --- | --- | --- |
| GET | `/addresses` | Customer | Saved addresses |
| GET | `/addresses/default` | Customer | Default address |
| GET | `/addresses/:id` | Customer | Address details |
| POST | `/addresses` | Customer | Create a delivery address |
| PATCH | `/addresses/:id` | Customer | Partial update of address fields |
| PATCH | `/addresses/:id/default` | Customer | Make the address the default |
| DELETE | `/addresses/:id` | Customer | Delete a saved address |
| GET | `/cart` | Customer | Cart items and totals |
| POST | `/cart/items` | Customer | `menuItemId` and optional integer `quantity` from 1 to 99 |
| PATCH | `/cart/items/:id` | Customer | Integer `quantity` from 1 to 99, using the cart item ID |
| DELETE | `/cart/items/:id` | Customer | Remove one cart item |
| DELETE | `/cart` | Customer | Clear the cart |

Address creation requires `fullName`, `phone`, `addressLine1`, `city`, `state` and `pincode`. Optional fields are `label` (`home`, `office` or `other`), `addressLine2`, `landmark` and boolean `isDefault`. Use a 10-digit Indian mobile number and 6-digit PIN code.

## Orders

| Method | Path | Access | Request or response |
| --- | --- | --- | --- |
| POST | `/orders` | Customer | `addressId`, optional `paymentMethod` (`cod`) and optional `customerNote` |
| GET | `/orders` | Customer | Paginated order history. Filters include `status`, `page` and `limit`. |
| GET | `/orders/:id` | Customer | Order details and status history |
| PATCH | `/orders/:id/cancel` | Customer | Cancel an eligible order with an optional `reason` |
| GET | `/orders/admin` | Admin | Paginated list with `status`, `search`, `page` and `limit` |
| GET | `/orders/admin/:id` | Admin | Order details and status history |
| PATCH | `/orders/admin/:id/status` | Admin | Update an eligible order with `status` and optional `note` |

Fulfillment progresses from `pending` → `confirmed` → `preparing` → `ready` → `out_for_delivery` → `delivered`. A pending or confirmed order may be cancelled.

## Payments and reporting

| Method | Path | Access | Request or response |
| --- | --- | --- | --- |
| GET | `/payments` | Customer | Payment history |
| GET | `/payments/:id` | Customer | Payment details |
| GET | `/payments/admin` | Admin | Paginated payments with `status`, `paymentMethod`, `search`, `page` and `limit` |
| GET | `/payments/admin/:id` | Admin | Payment details |
| GET | `/payments/admin/order/:orderId` | Admin | Payments for an order |
| PATCH | `/payments/admin/order/:orderId/confirm` | Admin | Confirm a pending COD payment after delivery |
| GET | `/dashboard/overview` | Admin | Overview metrics |
| GET | `/dashboard/orders` | Admin | Order metrics |
| GET | `/dashboard/revenue` | Admin | Revenue metrics |
| GET | `/dashboard/customers` | Admin | Customer metrics |
| GET | `/dashboard/menu` | Admin | Menu metrics |
| GET | `/dashboard/recent-orders` | Admin | Recent orders with optional `limit` from 1 to 100 |
| GET | `/dashboard/popular-items` | Admin | Popular items with optional `limit` from 1 to 100 |
| GET | `/dashboard/daily-sales` | Admin | Daily sales with optional `days` from 1 to 365 |

Payment status filters accept `pending`, `processing`, `paid`, `failed`, `refunded` and `partially_refunded`. The payment method filter accepts `cod`, `upi`, `card` and `net_banking`. New customer orders currently support only `cod`.

## Example requests

```bash
curl --fail-with-body 'http://localhost:5000/api/menu?sort=price_asc&limit=20'

curl --fail-with-body http://localhost:5000/api/orders \
  -H "Authorization: Bearer $CLOUD_KITCHEN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"addressId":"1","paymentMethod":"cod","customerNote":"Leave at reception"}'
```

For the order example, sign in as a customer and use a saved address ID and a cart with available items.
