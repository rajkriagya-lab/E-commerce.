# E-commerce Project Audit

## Integration repair update (2026-12-16)

- Updated Axios default API base to port 5001, normalized a trailing slash, kept credentialed HttpOnly-cookie requests, removed the unused localStorage JWT interceptor, and made network errors explain that the API host is unreachable.
- Aligned the backend environment example's `BACKEND_URL` to port 5001.
- Rechecked authentication, seller registration and role guards. Auth paths and methods match. Admin access requires an active ADMIN user; seller access also requires a Seller row, and seller operations require approval.
- Verification after these edits: frontend lint and production build pass; `git diff --check` passes. Endpoint response testing remains blocked by the live database schema error shown in the user's screenshot.
- Files changed in this repair: `frontend/src/lib/api.js`, `backend/.env.example`, and this audit report. The existing account lifecycle Prisma migration is still not applied; no database change was made.

**Scope:** Static inspection of the current workspace on 2026-12-16. No application code or database was changed for this audit. The local Prisma schema validates; the database was not reachable for a live schema check. The supplied error screenshot is direct evidence that the connected database is missing `User.emailVerified`.

## Executive summary

The project is a substantial React + Express + Prisma marketplace prototype with customer, seller, and admin flows. The existing frontend production build and lint passed in the previous validation run; `npx prisma validate --config ./prisma.config.js` also reports a valid schema. The main blocker is **CRITICAL**: the deployed Neon database is behind the schema/client and registration fails with Prisma `P2022` (“column `emailVerified` does not exist”). The account lifecycle migration is present but has not been applied. An attempt to deploy it was blocked by automatic safety review because it alters the remote database; explicit approval is required.

This is a static audit. A route declaration does not prove that its handler, database, credentials, or external payment provider works at runtime. Payment callbacks and live Neon connectivity were not tested.

## Architecture and stack

- **Frontend:** React, Vite, React Router, TanStack Query, Axios, React Hook Form, Zod, Sonner, Lucide. Tailwind is **not** configured; styling is project CSS.
- **Backend:** Node.js ESM, Express 5, REST endpoints, Prisma 7, Neon PostgreSQL adapter, JWT, bcryptjs, cookie-parser, CORS, Helmet, express-rate-limit, express-validator, Zod, Cloudinary, Nodemailer.
- **Payments:** COD, eSewa, Khalti integration code is present. Provider credentials and callbacks need live configuration and testing.
- **Currency:** NPR / `NPR`; money columns generally use `Decimal(12,2)`.
- **Entry points:** `frontend/src/main.jsx` → `App.jsx` → `routes/AppRoutes.jsx`; `backend/index.js` → `backend/src/server.js` → `src/app.js`. Backend feature route/controller code remains primarily in the legacy `backend/routes` and `backend/controller` trees; `backend/src` contains compatibility facades for those modules.

## Folder and documentation inspection

The frontend has `components`, `layouts`, `pages`, `routes`, `services`/`lib`, and static assets, plus existing flat page modules and wrappers. The backend has `config`, `controller` (including `admin` and `seller`), `routes`, `middleware`, `services`, `utils`, `Prisma/migrations`, generated Prisma client, and the newer `src/` layer. Readme/API docs exist in both app folders. Package scripts are present; backend has no configured lint or automated test script. Frontend lint/build scripts exist.

Environment examples contain placeholders, not real secrets. Do not commit `.env` or `.env.local`. Frontend `.env.local` currently points at `http://localhost:5001/api`; frontend Axios fallback is still port 5000. Backend `.env.example` lists `BACKEND_URL=http://localhost:5000` while `PORT` is 5001, so the examples disagree and should be aligned.

## Endpoint inventory

Static parsing found **167 backend route declarations**: GET 72, POST 50, PATCH 26, DELETE 19. The frontend has **75 direct Axios API call occurrences across 30 files**, plus APIs called through service/helpers and dynamic admin endpoints. Counts are declarations/occurrences, not unique tested integrations. The complete method/path inventory is in [Appendix A](#appendix-a-route-declarations); handler names are visible in the linked route files. Routes with inline `router.use(protect, authorized(...))` inherit that middleware for subsequent routes in that router.

Major route files: `backend/routes/auth.Routes.js`, `product.Routes.js`, `category.routes.js`, `user.routes.js`, `address.routes.js`, `cart.routes.js`, `wishlist.routes.js`, `order.routes.js`, `payment.routes.js`, `review.routes.js`, `coupon.routes.js`, `notification.routes.js`, `upload.routes.js`, `seller.routes.js`, and `admin.routes.js`.

### Feature status summary

| Area | Implemented routes/features | Assessment |
|---|---|---|
| Authentication | Register, login, logout, refresh, me, forgot/reset password, verify/resend email | Implemented in handlers. Blocked at runtime by DB schema drift; SMTP needed for email delivery. |
| Products | Listing/search/filter, featured/trending/new, slug/detail, related, availability, seller CRUD, report, upload | Routes and database operations exist. Seller ownership/status checks exist; live DB/provider not tested. |
| Categories | Browse, search, hierarchy, slug/detail, seller categories, admin CRUD | Implemented in routes/controllers. |
| Cart/wishlist | Read/add/update/remove/clear; wishlist check | Implemented; role-protected. |
| Orders | Create/list/detail/cancel/status/return, seller order status/tracking, admin management | Implemented; permissions are split between customer ownership, seller scope, and admin. |
| Payments | Initiate, status/history, provider callback/verify, refund request/admin refund, COD | Code exists. Provider-side verification is present; no live callback/transaction test was performed. |
| Seller | Registration/store, profile/verification, products, inventory, orders, analytics, payouts | Seller record is required; selling operations require `APPROVED`. A direct `User.role` update alone does not create or approve a `Seller`. |
| Admin | Dashboard, users, sellers/approval, product moderation, orders, payments, categories, coupons, reviews, payouts, reports | Routes/handlers exist; a database user needs role `ADMIN` and active status. |
| Reviews/notifications | Product reviews, mine, create/edit/delete/report; notification list/read/read-all/delete | Implemented. No admin notification broadcast endpoint found. |

## Frontend/backend integration findings

| Feature | Frontend call(s) | Backend route(s) | Result |
|---|---|---|---|
| Login/register | `AuthPage.jsx`: `POST /auth/login`, `POST /auth/register` | `/api/auth/login`, `/api/auth/register` | Paths/methods match. **Runtime broken** while DB lacks `emailVerified`. Backend sets an HttpOnly cookie and returns `user`, not `token`; cookie auth is enabled with Axios `withCredentials`, but frontend's `localStorage` token branch is unused. |
| Current user | `ProtectedRoute.jsx`, `AccountPage.jsx`: `GET /auth/me` | `GET /api/auth/me` | Match; handler reads current user from DB on each request, so role changes require fresh client session/query. |
| Categories/products | `Navbar.jsx`, `HomePage.jsx`, `CatalogPage.jsx`, `ProductPage.jsx`: `/categories`, `/products`, `/products/featured`, `/products/slug/:slug` | Corresponding GET routes | Match based on inspected calls. |
| Cart/wishlist | `CartPage.jsx`, `WishlistPage.jsx`, nav components | `/cart`, `/cart/items`, `/wishlist`, `/wishlist/items` | Match; requires authenticated customer/seller role. |
| Checkout | `CheckoutPage.jsx`: `/orders`, `/payments/orders/:id/initiate`, `/coupons/validate` | Matching POST routes | Match by route/method; payment gateway flow is not live-tested. |
| Account/address | `AccountPage.jsx`: `/users/me`, `/address` | `PATCH /api/users/me`, address CRUD | Match. |
| Customer orders | Order pages: `/orders/my`, `/orders/:id`, `/orders/:id/cancel`, `/orders/:id/return` | Matching GET/PATCH/POST routes | Match. |
| Seller/admin | Dashboard/resource pages use `/sellers/*` and `/admin/*` endpoints | Seller/admin route modules | Broadly match; role and seller approval requirements apply. Dynamic generic pages need per-action runtime verification. |

No comprehensive one-to-one count of *correctly integrated unique endpoints* is defensible from static occurrence counts because several pages construct paths dynamically and some service requests were not inlined in the grep. Do not interpret 75 calls as 75 unique endpoints or tested integrations.

## Database audit

Schema contains User/Role/Status, Seller, Category hierarchy, Product/images/variants, Address, Cart/items, Wishlist/items, Order/items, SellerOrder, Payment, Review, Coupon/redemption, Notification, SellerPayout, AuthToken, StockMovement, ProductReport, OrderReturnRequest, and ReviewReport. The `Store` concept is represented by `Seller` (storeName/storeSlug), not a separate model. Inventory is represented by product stock plus `StockMovement`, not a separate inventory table.

Relationships include unique user-seller, user-cart, user-wishlist, order-payment, coupon-redemption/order, and product/user review constraints; common child collections use cascade deletion. Important indexes exist for user/order dates, product/status, seller/order, payout state, and moderation queues. Product, order, payment, payout, coupon and line-item monetary amounts use decimal precision. Stock mutation correctness still depends on transaction behavior in handlers and was not stress-tested.

**Migration mismatch:** schema and generated client include `User.emailVerified` and `User.deletedAt`; `20261214120000_user_account_lifecycle/migration.sql` adds both, marks existing accounts verified, then defaults new accounts to unverified. The screenshot proves the live database lacks at least `emailVerified`. Prisma validation passes locally; it does not validate the remote database. The migration is non-destructive but changes Neon and is awaiting explicit authorization after auto-review blocked deployment.

## Authentication and security

- Passwords are hashed with bcrypt; registration enforces 8–72 bytes. JWT is verified in `protect`; the user is loaded from DB for each protected request. Cookie is HttpOnly, `secure` in production, `sameSite: strict`; expiry derives from token generation settings.
- Role middleware checks `ADMIN`, `SELLER`, `CUSTOMER`; seller middleware separately requires a Seller row and approval for selling operations. Directly changing role does not create seller records. Admin requires `User.status = ACTIVE` and fresh `/auth/me` data.
- Auth, seller-auth, and admin/user routes have rate limiting in relevant modules; Helmet and CORS are configured. No global validation middleware is wired across all route bodies; review individual handler validation before launch. CSRF defenses rely mainly on SameSite cookie behavior; no universal CSRF token middleware is wired.
- Ownership checks appear in several handlers/middleware, but need endpoint-by-endpoint adversarial tests before claiming all order/product ownership paths are safe. Some seller routes use dedicated seller-scoped handlers.
- Upload code uses Multer and Cloudinary; verify file size/type limits and cleanup behavior against current configuration before production.
- Payment service verifies provider responses server-side; never treat client redirect alone as payment proof.
- No secrets were copied into this report.

## Dashboards and UI

Customer pages cover account/address, cart, wishlist, checkout, orders/details/tracking, review submission and notifications. Seller pages cover dashboard, products, orders, inventory, profile, analytics and payouts. Admin pages cover dashboard, users, sellers, products/categories/orders/payments/coupons/reviews/payouts/reports. Some routes are wrappers reusing shared screens; admin notification view is the signed-in user's inbox, not broadcast management. No browser-based responsive/accessibility review was run in this audit. Loading/error/empty states exist in many data pages but require a route-by-route UI review.

## Findings by severity

### CRITICAL

1. **Registration/login database schema mismatch.** `emailVerified` is queried/created by the generated Prisma client but absent in Neon. Registration fails with P2022; login/auth queries can fail for the same reason. Apply the reviewed account lifecycle migration after explicit approval.

### HIGH

1. **Seller authorization depends on the Seller table and approval state.** Changing only `User.role` does not grant seller dashboard data access. Create/register the seller profile and have it approved.
2. **Remote migration deployment is blocked pending approval.** Local schema validity is not evidence the remote database matches.
3. **Live database and payment integrations remain unverified.** Network/provider checks were unavailable/blocked; route presence is not a successful transaction.

### MEDIUM

1. Backend example has `PORT=5001` but `BACKEND_URL=http://localhost:5000`; frontend Axios fallback is 5000 while local `.env.local` is 5001. Align defaults and examples.
2. Frontend stores `data.token` if present, but backend auth responds with an HttpOnly cookie and `user`, no token. Cookie mode is configured, so remove or document the unused local token branch and keep all auth requests credentialed.
3. Full request schema validation is not consistently attached to routes. Add validators to route handlers incrementally.
4. Static endpoint occurrence counts cannot establish unique endpoint coverage; dynamic generic admin calls need manual integration tests.

### LOW

1. Tailwind is listed in the expected stack but project styling currently uses CSS.
2. No automated backend lint/test scripts or verified UI accessibility report were found.

## Build and test results

- Frontend `npm run lint`: passed in this audit run.
- Frontend `npm run build`: passed in this audit run.
- Backend Prisma schema validation: passed (`npx prisma validate --config ./prisma.config.js`).
- Backend JavaScript syntax checks across entry point, `src`, controllers, routes, middleware, services, and utilities: passed.
- `git diff --check`: passed (line-ending warnings only).
- Neon migration deployment: **not applied**; automatic safety review blocked remote schema modification without explicit user authorization.
- No destructive DB command or payment transaction was run. Automated API/integration tests and browser checks were not run.

## Top 10 fixes, in priority order

1. Approve/apply `20261214120000_user_account_lifecycle` to Neon; then verify registration and login.
2. Confirm `DATABASE_URL` runtime and `DIRECT_URL` migration targets point to the same intended Neon database/schema without sharing their values.
3. Restart backend and check health endpoint; inspect server logs for DB errors.
4. Create/approve seller accounts through the seller workflow; set admin role only for a trusted active account.
5. Align all port/API URL examples and defaults on 5001.
6. Test authentication cookie behavior in the actual browser origin and clear stale cached session after role changes.
7. Add automated API tests for owner isolation on customer orders and seller products/orders.
8. Add route-level Zod validation for remaining write endpoints.
9. Run eSewa/Khalti sandbox initiation, callback, server verification, and refund tests.
10. Add backend lint/test scripts and responsive/accessibility smoke checks.

**Recommended next step:** authorize the non-destructive Prisma migration, then retry registration and login before changing any roles. After auth works, validate an admin account and seller approval flow separately.

## Appendix A: route declarations

All endpoints are mounted under `/api`. The static method/path inventory is generated from the Express router declarations. For middleware/handler names and request/response contracts, see the cited route module and its imported controller. `:id`, `:slug`, and similar segments are URL parameters.

| Method | Endpoint | Route file |
|---|---|---|
| POST | `/api/address/` | `backend/routes/address.routes.js` |
| GET | `/api/address/` | `backend/routes/address.routes.js` |
| PATCH | `/api/address/:id` | `backend/routes/address.routes.js` |
| DELETE | `/api/address/:id` | `backend/routes/address.routes.js` |
| PATCH | `/api/address/:id/default` | `backend/routes/address.routes.js` |
| GET | `/api/admin/dashboard` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/users` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/users/:id` | `backend/routes/admin.routes.js` |
| PATCH | `/api/admin/users/:id` | `backend/routes/admin.routes.js` |
| POST | `/api/admin/users/:id/suspend` | `backend/routes/admin.routes.js` |
| POST | `/api/admin/users/:id/activate` | `backend/routes/admin.routes.js` |
| DELETE | `/api/admin/users/:id` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/sellers/pending` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/sellers` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/sellers/:id` | `backend/routes/admin.routes.js` |
| POST | `/api/admin/sellers/:id/approve` | `backend/routes/admin.routes.js` |
| POST | `/api/admin/sellers/:id/reject` | `backend/routes/admin.routes.js` |
| POST | `/api/admin/sellers/:id/suspend` | `backend/routes/admin.routes.js` |
| POST | `/api/admin/sellers/:id/activate` | `backend/routes/admin.routes.js` |
| POST | `/api/admin/sellers/:id/verify-documents` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/products/pending` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/products/reports` | `backend/routes/admin.routes.js` |
| PATCH | `/api/admin/products/reports/:reportId` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/products` | `backend/routes/admin.routes.js` |
| POST | `/api/admin/products/:id/approve` | `backend/routes/admin.routes.js` |
| POST | `/api/admin/products/:id/reject` | `backend/routes/admin.routes.js` |
| POST | `/api/admin/products/:id/feature` | `backend/routes/admin.routes.js` |
| DELETE | `/api/admin/products/:id/feature` | `backend/routes/admin.routes.js` |
| PATCH | `/api/admin/products/:id` | `backend/routes/admin.routes.js` |
| DELETE | `/api/admin/products/:id` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/orders` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/orders/returns` | `backend/routes/admin.routes.js` |
| PATCH | `/api/admin/orders/returns/:id` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/orders/:id` | `backend/routes/admin.routes.js` |
| PATCH | `/api/admin/orders/:id/status` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/payments` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/payments/statistics` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/payments/:id` | `backend/routes/admin.routes.js` |
| POST | `/api/admin/payments/:id/verify` | `backend/routes/admin.routes.js` |
| POST | `/api/admin/payments/:id/refund` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/categories` | `backend/routes/admin.routes.js` |
| POST | `/api/admin/categories` | `backend/routes/admin.routes.js` |
| PATCH | `/api/admin/categories/:id` | `backend/routes/admin.routes.js` |
| DELETE | `/api/admin/categories/:id` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/coupons` | `backend/routes/admin.routes.js` |
| POST | `/api/admin/coupons` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/coupons/:id/stats` | `backend/routes/admin.routes.js` |
| PATCH | `/api/admin/coupons/:id` | `backend/routes/admin.routes.js` |
| DELETE | `/api/admin/coupons/:id` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/reviews/reported` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/reviews` | `backend/routes/admin.routes.js` |
| POST | `/api/admin/reviews/:id/approve` | `backend/routes/admin.routes.js` |
| POST | `/api/admin/reviews/:id/hide` | `backend/routes/admin.routes.js` |
| DELETE | `/api/admin/reviews/:id` | `backend/routes/admin.routes.js` |
| PATCH | `/api/admin/reviews/reports/:reportId` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/payouts` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/payouts/:id` | `backend/routes/admin.routes.js` |
| PATCH | `/api/admin/payouts/:id/status` | `backend/routes/admin.routes.js` |
| GET | `/api/admin/reports/:type` | `backend/routes/admin.routes.js` |
| POST | `/api/auth/register` | `backend/routes/auth.Routes.js` |
| POST | `/api/auth/login` | `backend/routes/auth.Routes.js` |
| POST | `/api/auth/logout` | `backend/routes/auth.Routes.js` |
| POST | `/api/auth/forgot-password` | `backend/routes/auth.Routes.js` |
| POST | `/api/auth/reset-password` | `backend/routes/auth.Routes.js` |
| POST | `/api/auth/verify-email` | `backend/routes/auth.Routes.js` |
| POST | `/api/auth/verify-email/resend` | `backend/routes/auth.Routes.js` |
| GET | `/api/auth/me` | `backend/routes/auth.Routes.js` |
| POST | `/api/auth/refresh` | `backend/routes/auth.Routes.js` |
| GET | `/api/cart/` | `backend/routes/cart.routes.js` |
| POST | `/api/cart/items` | `backend/routes/cart.routes.js` |
| PATCH | `/api/cart/items/:itemId` | `backend/routes/cart.routes.js` |
| DELETE | `/api/cart/items/:itemId` | `backend/routes/cart.routes.js` |
| DELETE | `/api/cart/` | `backend/routes/cart.routes.js` |
| GET | `/api/categories/` | `backend/routes/category.routes.js` |
| GET | `/api/categories/search` | `backend/routes/category.routes.js` |
| GET | `/api/categories/hierarchy` | `backend/routes/category.routes.js` |
| GET | `/api/categories/slug/:slug` | `backend/routes/category.routes.js` |
| GET | `/api/categories/slug/:slug/products` | `backend/routes/category.routes.js` |
| GET | `/api/categories/seller/:sellerId` | `backend/routes/category.routes.js` |
| GET | `/api/categories/:id` | `backend/routes/category.routes.js` |
| POST | `/api/categories/` | `backend/routes/category.routes.js` |
| PATCH | `/api/categories/:id` | `backend/routes/category.routes.js` |
| DELETE | `/api/categories/:id` | `backend/routes/category.routes.js` |
| POST | `/api/coupons/validate` | `backend/routes/coupon.routes.js` |
| GET | `/api/coupons/` | `backend/routes/coupon.routes.js` |
| POST | `/api/coupons/` | `backend/routes/coupon.routes.js` |
| GET | `/api/coupons/:id/stats` | `backend/routes/coupon.routes.js` |
| PATCH | `/api/coupons/:id` | `backend/routes/coupon.routes.js` |
| DELETE | `/api/coupons/:id` | `backend/routes/coupon.routes.js` |
| GET | `/api/notifications/` | `backend/routes/notification.routes.js` |
| PATCH | `/api/notifications/read-all` | `backend/routes/notification.routes.js` |
| PATCH | `/api/notifications/:id/read` | `backend/routes/notification.routes.js` |
| DELETE | `/api/notifications/:id` | `backend/routes/notification.routes.js` |
| POST | `/api/orders/` | `backend/routes/order.routes.js` |
| GET | `/api/orders/` | `backend/routes/order.routes.js` |
| GET | `/api/orders/my` | `backend/routes/order.routes.js` |
| GET | `/api/orders/:id` | `backend/routes/order.routes.js` |
| POST | `/api/orders/:id/return` | `backend/routes/order.routes.js` |
| PATCH | `/api/orders/:id/cancel` | `backend/routes/order.routes.js` |
| PATCH | `/api/orders/:id/status` | `backend/routes/order.routes.js` |
| GET | `/api/payments/callback` | `backend/routes/payment.routes.js` |
| GET | `/api/payments/history` | `backend/routes/payment.routes.js` |
| GET | `/api/payments/orders/:orderId` | `backend/routes/payment.routes.js` |
| POST | `/api/payments/orders/:orderId/initiate` | `backend/routes/payment.routes.js` |
| POST | `/api/payments/orders/:orderId/verify` | `backend/routes/payment.routes.js` |
| POST | `/api/payments/orders/:orderId/refund` | `backend/routes/payment.routes.js` |
| GET | `/api/products/` | `backend/routes/product.Routes.js` |
| GET | `/api/products/featured` | `backend/routes/product.Routes.js` |
| GET | `/api/products/trending` | `backend/routes/product.Routes.js` |
| GET | `/api/products/new-arrivals` | `backend/routes/product.Routes.js` |
| GET | `/api/products/slug/:slug` | `backend/routes/product.Routes.js` |
| GET | `/api/products/:id/related` | `backend/routes/product.Routes.js` |
| POST | `/api/products/:id/report` | `backend/routes/product.Routes.js` |
| GET | `/api/products/:id/availability` | `backend/routes/product.Routes.js` |
| GET | `/api/products/:id` | `backend/routes/product.Routes.js` |
| POST | `/api/products/` | `backend/routes/product.Routes.js` |
| PATCH | `/api/products/:id` | `backend/routes/product.Routes.js` |
| DELETE | `/api/products/:id` | `backend/routes/product.Routes.js` |
| GET | `/api/reviews/product/:productId` | `backend/routes/review.routes.js` |
| GET | `/api/reviews/mine` | `backend/routes/review.routes.js` |
| POST | `/api/reviews/` | `backend/routes/review.routes.js` |
| PATCH | `/api/reviews/:id` | `backend/routes/review.routes.js` |
| POST | `/api/reviews/:id/report` | `backend/routes/review.routes.js` |
| DELETE | `/api/reviews/:id` | `backend/routes/review.routes.js` |
| POST | `/api/sellers/register` | `backend/routes/seller.routes.js` |
| POST | `/api/sellers/login` | `backend/routes/seller.routes.js` |
| POST | `/api/sellers/forgot-password` | `backend/routes/seller.routes.js` |
| POST | `/api/sellers/reset-password` | `backend/routes/seller.routes.js` |
| POST | `/api/sellers/verify-email` | `backend/routes/seller.routes.js` |
| POST | `/api/sellers/logout` | `backend/routes/seller.routes.js` |
| POST | `/api/sellers/refresh` | `backend/routes/seller.routes.js` |
| GET | `/api/sellers/auth-status` | `backend/routes/seller.routes.js` |
| GET | `/api/sellers/me` | `backend/routes/seller.routes.js` |
| GET | `/api/sellers/profile` | `backend/routes/seller.routes.js` |
| PATCH | `/api/sellers/profile` | `backend/routes/seller.routes.js` |
| GET | `/api/sellers/verification` | `backend/routes/seller.routes.js` |
| GET | `/api/sellers/analytics` | `backend/routes/seller.routes.js` |
| GET | `/api/sellers/products` | `backend/routes/seller.routes.js` |
| POST | `/api/sellers/products` | `backend/routes/seller.routes.js` |
| GET | `/api/sellers/products/:id` | `backend/routes/seller.routes.js` |
| PATCH | `/api/sellers/products/:id` | `backend/routes/seller.routes.js` |
| DELETE | `/api/sellers/products/:id` | `backend/routes/seller.routes.js` |
| POST | `/api/sellers/products/:id/submit` | `backend/routes/seller.routes.js` |
| GET | `/api/sellers/inventory` | `backend/routes/seller.routes.js` |
| PATCH | `/api/sellers/inventory/:productId` | `backend/routes/seller.routes.js` |
| GET | `/api/sellers/inventory/:productId/movements` | `backend/routes/seller.routes.js` |
| GET | `/api/sellers/orders` | `backend/routes/seller.routes.js` |
| GET | `/api/sellers/orders/:id` | `backend/routes/seller.routes.js` |
| PATCH | `/api/sellers/orders/:id/status` | `backend/routes/seller.routes.js` |
| GET | `/api/sellers/payouts/account` | `backend/routes/seller.routes.js` |
| GET | `/api/sellers/payouts/balance` | `backend/routes/seller.routes.js` |
| GET | `/api/sellers/payouts` | `backend/routes/seller.routes.js` |
| POST | `/api/sellers/payouts` | `backend/routes/seller.routes.js` |
| GET | `/api/sellers/payouts/:id` | `backend/routes/seller.routes.js` |
| GET | `/api/sellers/:slug` | `backend/routes/seller.routes.js` |
| POST | `/api/uploads/images` | `backend/routes/upload.routes.js` |
| DELETE | `/api/uploads/images` | `backend/routes/upload.routes.js` |
| GET | `/api/users/me` | `backend/routes/user.routes.js` |
| GET | `/api/users/account` | `backend/routes/user.routes.js` |
| PATCH | `/api/users/password` | `backend/routes/user.routes.js` |
| DELETE | `/api/users/me` | `backend/routes/user.routes.js` |
| PATCH | `/api/users/me` | `backend/routes/user.routes.js` |
| GET | `/api/wishlist/` | `backend/routes/wishlist.routes.js` |
| POST | `/api/wishlist/items` | `backend/routes/wishlist.routes.js` |
| GET | `/api/wishlist/items/:productId` | `backend/routes/wishlist.routes.js` |
| DELETE | `/api/wishlist/items/:productId` | `backend/routes/wishlist.routes.js` |
| DELETE | `/api/wishlist/` | `backend/routes/wishlist.routes.js` |


