# E-Commers API

Express API backed by PostgreSQL and Prisma. API routes use the `/api` prefix. Authentication uses an HTTP-only `token` cookie; send requests with credentials enabled.

## Setup

1. Copy `.env.example` to `.env` and fill in the database, JWT, frontend, and Cloudinary settings.
2. Install dependencies with `npm install`.
3. Review `Prisma/migrations` and apply the checked-in migration with `npm run db:deploy` only to a fresh database. For an existing database, establish a baseline before deployment.
4. Generate the Prisma client with `npm run db:generate`.
5. Create the first admin once with the `ADMIN_*` values from `.env` using `npm run db:admin`.
6. Start the development server with `npm run dev`.

The Prisma schema is `Prisma/schema.prisma`. `DATABASE_URL` is used by the Neon runtime adapter and `DIRECT_URL` by Prisma migrations. Keep both connection strings private.

## API routes and operations

See [API.md](./API.md) for the complete route list, access rules, environment requirements, payment configuration, and migration guidance. Review migration SQL and the target database state before applying it. Public registration creates customer accounts; bootstrap the first administrator with `npm run db:admin`.
