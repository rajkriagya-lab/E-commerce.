# E-Commers API

Express API backed by PostgreSQL and Prisma. API routes use the `/api` prefix. Authentication uses an HTTP-only `token` cookie; send requests with credentials enabled.

## Setup

1. Copy `.env.example` to `.env` and fill in the database, JWT, frontend, and Cloudinary settings.
2. Install dependencies with `npm install`.
3. Create and apply the initial database migration with `npm run db:migrate`.
4. Generate the Prisma client with `npm run db:generate`.
5. Create the first admin once with the `ADMIN_*` values from `.env` using `npm run db:admin`.
6. Start the development server with `npm run dev`.

The Prisma schema is `Prisma/schema.prisma`. `DATABASE_URL` is used by the Neon runtime adapter and `DIRECT_URL` by Prisma migrations. Keep both connection strings private.

## API routes

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create customer account |
| POST | `/api/auth/login` | Public | Sign in |
| POST | `/api/auth/logout` | Public | Clear session cookie |
| GET | `/api/auth/me` | Signed in | Current user |
| POST | `/api/auth/refresh` | Signed in | Extend the current session |
| GET, POST | `/api/address` | Customer or seller | List or create saved addresses |
| PATCH, DELETE | `/api/address/:id` | Address owner | Update or delete address |
| PATCH | `/api/address/:id/default` | Address owner | Set default address |
| GET | `/api/products` | Public | Search and browse approved products |
| GET | `/api/products/:id` | Public | Product detail |
| POST, PATCH, DELETE | `/api/products` | Seller or admin | Manage products |
| GET, POST, PATCH, DELETE | `/api/categories` | Public reads; admin writes | Manage categories |
| POST | `/api/sellers/register` | Customer | Create seller store |
| GET | `/api/sellers/me` | Seller | Current store |
| GET | `/api/sellers/:slug` | Public | Store page and approved products |
| GET | `/api/cart` | Customer or seller | View current cart |
| POST | `/api/cart/items` | Customer or seller | Add product and quantity |
| PATCH, DELETE | `/api/cart/items/:itemId` | Cart owner | Change or remove item |
| DELETE | `/api/cart` | Cart owner | Empty cart |
| POST | `/api/orders` | Customer or seller | Place order with `{ "addressId": "...", "paymentMethod": "COD" }` |
| GET | `/api/orders` | Admin | Paginated order list; optional `?status=PENDING` |
| GET | `/api/orders/my` | Customer or seller | Paginated order history |
| GET | `/api/orders/:id` | Owner or admin | Order detail |
| PATCH | `/api/orders/:id/cancel` | Order owner | Cancel eligible order |
| PATCH | `/api/orders/:id/status` | Admin | Advance order status |

Checkout currently supports cash on delivery. Configure a payment provider before accepting online payments. Shipping fees are currently zero; set a business shipping policy before production use.

## Important

After changing the Prisma schema, apply a migration to the target database before starting the API. Do not run migrations against production without reviewing the generated migration first. Public registration always creates a customer account; use the one-time admin bootstrap command for the first administrator.
