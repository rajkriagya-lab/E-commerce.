# Backend API reference

All routes are mounted under `/api`. Authenticated endpoints accept the HTTP-only `token` cookie or a Bearer token. JSON responses follow the existing `{ success, message, ... }` convention.

## Customer and shared routes

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | Public | Customer account and session |
| GET | `/auth/me` | Signed in | Current user |
| POST | `/auth/refresh` | Signed in | Refresh session |
| POST | `/auth/forgot-password`, `/auth/reset-password` | Public, rate limited | Password reset |
| POST | `/auth/verify-email` | Public | Verify email token |
| POST | `/auth/verify-email/resend` | Signed in, rate limited | Resend verification |
| GET, PATCH | `/users/me` | Signed in | Profile and profile update; `PATCH` accepts avatar multipart upload |
| GET | `/users/account` | Signed in | Account information |
| PATCH | `/users/password` | Signed in | Change password |
| DELETE | `/users/me` | Signed in | Close account and anonymize profile |
| GET, POST | `/address` | Customer or seller | List or create address |
| PATCH, DELETE | `/address/:id` | Address owner | Update or delete address |
| PATCH | `/address/:id/default` | Address owner | Set default address |
| GET | `/categories`, `/categories/search?q=...`, `/categories/hierarchy` | Public | Category list, search, hierarchy |
| GET | `/categories/:id`, `/categories/slug/:slug`, `/categories/slug/:slug/products` | Public | Category detail and products |
| POST, PATCH, DELETE | `/categories` and `/categories/:id` | Admin | Manage category hierarchy |
| GET | `/products` | Public | Browse, search, filter, sort and paginate |
| GET | `/products/featured`, `/products/trending`, `/products/new-arrivals` | Public | Curated product lists |
| GET | `/products/slug/:slug`, `/products/:id`, `/products/:id/related`, `/products/:id/availability` | Public | Product detail and availability |
| POST | `/products/:id/report` | Customer or seller | Report product for admin review |
| POST, PATCH, DELETE | `/products` and `/products/:id` | Approved seller or admin | Manage products; seller ownership enforced |
| GET, POST | `/cart`, `/cart/items` | Customer or seller | View cart or add item |
| PATCH, DELETE | `/cart/items/:itemId` | Cart owner | Update/remove item |
| DELETE | `/cart` | Cart owner | Clear cart |
| GET, POST | `/wishlist`, `/wishlist/items` | Customer or seller | View or add wishlist item |
| GET, DELETE | `/wishlist/items/:productId` | Wishlist owner | Check/remove item |
| DELETE | `/wishlist` | Wishlist owner | Clear wishlist |
| POST | `/orders` | Customer or seller | Checkout with server pricing, stock reservation and optional `couponCode` |
| GET | `/orders/my`, `/orders/:id` | Order owner | Order history and detail |
| PATCH | `/orders/:id/cancel` | Order owner | Cancel eligible order |
| POST | `/orders/:id/return` | Order owner | Request a return |
| GET | `/payments/history`, `/payments/orders/:orderId` | Owner or admin | Payment history/status |
| POST | `/payments/orders/:orderId/initiate`, `/verify` | Owner or admin | Initiate and server-verify online payment |
| POST | `/payments/orders/:orderId/refund` | Order owner | Submit refund request |
| GET | `/reviews/product/:productId` | Public | Approved reviews and average rating |
| GET, POST | `/reviews/mine`, `/reviews` | Customer or seller | List or submit verified-purchase review |
| PATCH, DELETE | `/reviews/:id` | Review owner | Update or delete review |
| POST | `/reviews/:id/report` | Customer or seller | Report a review |
| POST | `/coupons/validate` | Customer or seller | Validate coupon for current subtotal |
| GET, PATCH, DELETE | `/notifications` and `/notifications/:id` | Signed in | Notification inbox and read/delete controls |
| POST, DELETE | `/uploads/images` | Signed in | Upload multiple validated images or delete owned Cloudinary image |

Checkout accepts `COD`, `ESEWA`, or `KHALTI`. Shipping is configured through `DEFAULT_SHIPPING_FEE_NPR` and `FREE_SHIPPING_THRESHOLD_NPR`.

## Seller routes

Seller login is separate and a seller account must be approved for selling operations. Registration is submitted by an authenticated customer.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/sellers/register`, `/sellers/login`, `/sellers/logout`, `/sellers/refresh` | Customer for registration; seller for session | Seller account and session |
| POST | `/sellers/forgot-password`, `/sellers/reset-password`, `/sellers/verify-email` | Public, rate limited | Seller auth recovery/verification |
| GET | `/sellers/auth-status`, `/sellers/verification` | Signed in seller | Seller and approval status |
| GET, PATCH | `/sellers/profile` | Seller account | Store/business profile |
| GET | `/sellers/:slug` | Public | Approved store and products |
| GET, POST | `/sellers/products` | Approved seller | List/create own products |
| GET, PATCH, DELETE | `/sellers/products/:id` | Approved owner | Read/update/delete own product |
| POST | `/sellers/products/:id/submit` | Approved owner | Submit product for admin review |
| GET | `/sellers/inventory` | Approved seller | Inventory and low/out-of-stock filters |
| PATCH | `/sellers/inventory/:productId` | Approved owner | Adjust stock/SKU with movement record |
| GET | `/sellers/inventory/:productId/movements` | Approved owner | Stock movement history |
| GET | `/sellers/orders`, `/sellers/orders/:id` | Approved seller | Own seller orders only |
| PATCH | `/sellers/orders/:id/status` | Approved owner | Advance own fulfillment status |
| GET | `/sellers/analytics` | Approved seller | Own sales and order statistics |
| GET | `/sellers/payouts/account`, `/balance`, `/` | Approved seller | Own bank account, available balance and history |
| POST | `/sellers/payouts` | Approved seller | Request payout |
| GET | `/sellers/payouts/:id` | Payout owner | Payout detail |

## Admin routes

Every `/admin/*` route requires `protect` and `authorized("ADMIN")`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/dashboard` | Marketplace counts and revenue charts |
| GET, PATCH, DELETE | `/admin/users`, `/admin/users/:id` | Search, inspect, update, anonymize users |
| POST | `/admin/users/:id/suspend`, `/activate` | Suspend/reactivate users |
| GET | `/admin/sellers`, `/admin/sellers/pending`, `/admin/sellers/:id` | Seller queue and performance |
| POST | `/admin/sellers/:id/approve`, `/reject`, `/suspend`, `/activate`, `/verify-documents` | Seller approval workflow |
| GET | `/admin/products`, `/admin/products/pending`, `/admin/products/reports` | Product review queues |
| POST, PATCH, DELETE | `/admin/products/:id/approve`, `/reject`, `/feature`, `/admin/products/:id` | Product moderation |
| PATCH | `/admin/products/reports/:reportId` | Resolve/dismiss product report |
| GET, PATCH | `/admin/orders`, `/admin/orders/:id`, `/admin/orders/:id/status` | Order management |
| GET, PATCH | `/admin/orders/returns`, `/admin/orders/returns/:id` | Return review |
| GET | `/admin/payments`, `/admin/payments/statistics`, `/admin/payments/:id` | Payment management/statistics |
| POST | `/admin/payments/:id/verify`, `/refund` | Provider verification/refund decision |
| GET, POST, PATCH, DELETE | `/admin/categories`, `/admin/categories/:id` | Category hierarchy management |
| GET, POST, PATCH, DELETE | `/admin/coupons`, `/admin/coupons/:id` | Coupon management and statistics |
| GET | `/admin/reviews`, `/admin/reviews/reported` | Review moderation queue |
| POST, DELETE | `/admin/reviews/:id/approve`, `/hide`, `/admin/reviews/:id` | Approve, hide or delete review |
| PATCH | `/admin/reviews/reports/:reportId` | Resolve/dismiss review report |
| GET, PATCH | `/admin/payouts`, `/admin/payouts/:id` | Payout queue and processing |
| GET | `/admin/reports/:type` | Date-filtered JSON/CSV sales, order, customer, seller, product or payment report |

## Environment and database

Required settings are documented in `.env.example`. SMTP is required for email delivery; Cloudinary is required for image operations; eSewa/Khalti merchant keys are required for online payments; `PAYOUT_ENCRYPTION_KEY` must be a 32-byte hex key before payout requests can be stored.

The checked-in initial SQL migration was generated from the marketplace schema and has **not** been applied. It creates the schema and is intended for a fresh database. The follow-up `20261214120000_user_account_lifecycle` migration adds `User.emailVerified` and `User.deletedAt`; it marks pre-existing accounts verified to preserve access, while new accounts default to unverified. If the Neon database already has these tables, baseline its existing state instead of applying the initial migration as-is. Review the target database and migration state before running `npm run db:deploy`; this project has not applied either migration during this audit.

There is no `test` script in `package.json`. Validation performed for this implementation is Prisma schema validation, client generation, JavaScript syntax checks, route-module imports, and schema-to-migration diff checks.
