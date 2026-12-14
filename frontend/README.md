# Nexa Market frontend

React and Vite storefront for the Nexa Market multi-vendor marketplace.

## Run locally

1. Start the backend in `../backend` with `npm run dev` (default API: `http://localhost:5000`).
2. Install frontend dependencies with `npm install`.
3. Copy `.env.example` to `.env` only if you need to change the API URL. The default is `http://localhost:5000/api`.
4. Run `npm run dev` from `frontend` (default storefront: `http://localhost:5173`). Keep both servers running while using the app.

Build with `npm run build`; check code style with `npm run lint`.

## Current API integration

The frontend uses the configured API for public category and product discovery, account sign in and registration, delivery addresses, cart, wishlist, order history, checkout, seller applications, and eSewa/Khalti payment initiation. Authenticated API calls include credentials for the backend's HTTP-only session cookie. The backend remains responsible for authorization and final pricing/stock checks.

The current backend does not expose a storefront announcement or delivery-location preference endpoint. The header therefore labels Kathmandu as a display default and checkout calculates the shipping amount from the backend cart response. A database with no approved products or active categories displays an empty state.
