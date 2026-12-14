import { lazy, Suspense } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import Navbar from "./components/Layout/Navbar";
import Footer from "./components/Layout/Footer";
import AnnouncementBar from "./components/Layout/AnnouncementBar";
import MobileNavbar from "./components/Layout/MobileNavbar";
import { LoadingState } from "./components/common/States";

const HomePage = lazy(() => import("./pages/HomePage"));
const CatalogPage = lazy(() => import("./pages/CatalogPage"));
const ProductPage = lazy(() => import("./pages/ProductPage"));
const CartPage = lazy(() => import("./pages/CartPage"));
const WishlistPage = lazy(() => import("./pages/WishlistPage"));
const CheckoutPage = lazy(() => import("./pages/CheckoutPage"));
const AuthPage = lazy(() => import("./pages/AuthPage"));
const RecoveryPage = lazy(() => import("./pages/RecoveryPage"));
const AccountPage = lazy(() => import("./pages/AccountPage"));
const OrdersPage = lazy(() => import("./pages/OrdersPage"));
const OrderDetailPage = lazy(() => import("./pages/OrderDetailPage"));
const SellerRegisterPage = lazy(() => import("./pages/SellerRegisterPage"));
const SellerDashboardPage = lazy(() => import("./pages/SellerDashboardPage"));
const SellerProductsPage = lazy(() => import("./pages/SellerProductsPage"));
const SellerOrdersPage = lazy(() => import("./pages/SellerOrdersPage"));
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage"));
const AdminApprovalsPage = lazy(() => import("./pages/AdminApprovalsPage"));
const CategoriesPage = lazy(() => import("./pages/CategoriesPage"));
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false },
  },
});

function NotFound() {
  return (
    <main className="store-container not-found">
      <span className="eyebrow">404 · Page not found</span>
      <h1>This page isn’t here.</h1>
      <p>Try searching the marketplace or return to the homepage.</p>
      <Link className="button button-primary" to="/">
        Back to home
      </Link>
    </main>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster position="top-right" richColors />
      <AnnouncementBar />
      <Navbar />
      <Suspense fallback={<LoadingState label="Loading page" />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<CatalogPage />} />
          <Route path="/search" element={<CatalogPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/category/:slug" element={<CatalogPage />} />
          <Route path="/products/:slug" element={<ProductPage />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route
            path="/forgot-password"
            element={<RecoveryPage mode="forgot" />}
          />
          <Route
            path="/reset-password"
            element={<RecoveryPage mode="reset" />}
          />
          <Route
            path="/verify-email"
            element={<RecoveryPage mode="verify" />}
          />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/seller/register" element={<SellerRegisterPage />} />
          <Route path="/seller/dashboard" element={<SellerDashboardPage />} />
          <Route path="/seller/products" element={<SellerProductsPage />} />
          <Route path="/seller/orders" element={<SellerOrdersPage />} />
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/approvals" element={<AdminApprovalsPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Footer />
      <MobileNavbar />
    </QueryClientProvider>
  );
}
