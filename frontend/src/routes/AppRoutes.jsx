import { lazy, Suspense } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { LoadingState } from "../components/common/States";
import MainLayout from "../layouts/MainLayout";
import AuthLayout from "../layouts/AuthLayout";
import SellerLayout from "../layouts/SellerLayout";
import AdminLayout from "../layouts/AdminLayout";
import ProtectedRoute from "./ProtectedRoute";
import RoleRoute from "./RoleRoute";

const HomePage = lazy(() => import("../pages/customer/Home"));
const ShopPage = lazy(() => import("../pages/customer/Shop"));
const CategoryPage = lazy(() => import("../pages/customer/Category"));
const ProductPage = lazy(() => import("../pages/customer/ProductDetails"));
const CartPage = lazy(() => import("../pages/customer/Cart"));
const WishlistPage = lazy(() => import("../pages/customer/Wishlist"));
const CheckoutPage = lazy(() => import("../pages/customer/Checkout"));
const OrderSuccessPage = lazy(() => import("../pages/customer/OrderSuccess"));
const AuthLoginPage = lazy(() => import("../pages/auth/Login"));
const AuthRegisterPage = lazy(() => import("../pages/auth/Register"));
const ForgotPasswordPage = lazy(() => import("../pages/auth/ForgotPassword"));
const ResetPasswordPage = lazy(() => import("../pages/auth/ResetPassword"));
const VerifyEmailPage = lazy(() => import("../pages/auth/VerifyEmail"));
const ProfilePage = lazy(() => import("../pages/customer/Profile"));
const AddressesPage = lazy(() => import("../pages/customer/Addresses"));
const SecurityPage = lazy(() => import("../pages/customer/Security"));
const NotificationsPage = lazy(() => import("../pages/customer/Notifications"));
const AboutPage = lazy(() => import("../pages/customer/About"));
const ContactPage = lazy(() => import("../pages/customer/Contact"));
const FAQPage = lazy(() => import("../pages/customer/FAQ"));
const PrivacyPolicyPage = lazy(() => import("../pages/customer/PrivacyPolicy"));
const TermsPage = lazy(() => import("../pages/customer/Terms"));
const OrdersPage = lazy(() => import("../pages/customer/MyOrders"));
const OrderDetailPage = lazy(() => import("../pages/customer/OrderDetails"));
const TrackOrderPage = lazy(() => import("../pages/customer/TrackOrder"));
const SellerRegisterPage = lazy(() => import("../pages/seller/SellerRegister"));
const SellerDashboardPage = lazy(() => import("../pages/seller/SellerDashboard"));
const SellerProductsPage = lazy(() => import("../pages/seller/SellerProducts"));
const AddProductPage = lazy(() => import("../pages/seller/AddProduct"));
const EditProductPage = lazy(() => import("../pages/seller/EditProduct"));
const SellerOrdersPage = lazy(() => import("../pages/seller/SellerOrders"));
const SellerOrderDetailsPage = lazy(() => import("../pages/seller/SellerOrderDetails"));
const SellerProfilePage = lazy(() => import("../pages/seller/SellerProfile"));
const SellerSettingsPage = lazy(() => import("../pages/seller/SellerSettings"));
const InventoryPage = lazy(() => import("../pages/seller/Inventory"));
const SellerAnalyticsPage = lazy(() => import("../pages/seller/SellerAnalytics"));
const EarningsPage = lazy(() => import("../pages/seller/Earnings"));
const PayoutsPage = lazy(() => import("../pages/seller/Payouts"));
const AdminDashboardPage = lazy(() => import("../pages/admin/AdminDashboard"));
const AdminApprovalsPage = lazy(() => import("../pages/admin/ProductApproval"));
const AdminUsersPage = lazy(() => import("../pages/admin/Users"));
const AdminSellersPage = lazy(() => import("../pages/admin/Sellers"));
const AdminProductsPage = lazy(() => import("../pages/admin/Products"));
const AdminCategoriesPage = lazy(() => import("../pages/admin/Categories"));
const AdminOrdersPage = lazy(() => import("../pages/admin/Orders"));
const AdminPaymentsPage = lazy(() => import("../pages/admin/Payments"));
const AdminCouponsPage = lazy(() => import("../pages/admin/Coupons"));
const AdminReviewsPage = lazy(() => import("../pages/admin/Reviews"));
const AdminPayoutsPage = lazy(() => import("../pages/admin/PayoutManagement"));
const AdminReportsPage = lazy(() => import("../pages/admin/Reports"));
const AdminNotificationsPage = lazy(() => import("../pages/admin/Notifications"));
const AdminUserDetailsPage = lazy(() => import("../pages/admin/UserDetails"));
const AdminSellerDetailsPage = lazy(() => import("../pages/admin/SellerDetails"));
const AdminOrderDetailsPage = lazy(() => import("../pages/admin/OrderDetails"));
const AdminPaymentDetailsPage = lazy(() => import("../pages/admin/PaymentDetails"));
const AdminPayoutDetailsPage = lazy(() => import("../pages/admin/PayoutDetails"));
const CategoriesPage = lazy(() => import("../pages/CategoriesPage"));

function NotFound() {
  return <main className="store-container not-found"><span className="eyebrow">404 · Page not found</span><h1>This page isn’t here.</h1><p>Try searching the marketplace or return to the homepage.</p><Link className="button button-primary" to="/">Back to home</Link></main>;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<LoadingState label="Loading page" />}>
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<AuthLoginPage />} />
          <Route path="/register" element={<AuthRegisterPage mode="register" />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage mode="forgot" />} />
          <Route path="/reset-password" element={<ResetPasswordPage mode="reset" />} />
          <Route path="/verify-email" element={<VerifyEmailPage mode="verify" />} />
        </Route>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ShopPage />} />
          <Route path="/search" element={<ShopPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faq" element={<FAQPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/category/:slug" element={<CategoryPage />} />
          <Route path="/orders/success" element={<OrderSuccessPage />} />
          <Route path="/products/:slug" element={<ProductPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/account" element={<ProfilePage />} />
            <Route path="/account/security" element={<SecurityPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/orders/:id" element={<OrderDetailPage />} />
            <Route path="/track-order/:id" element={<TrackOrderPage />} />
            <Route element={<RoleRoute roles={["CUSTOMER", "SELLER"]} />}>
              <Route path="/account/addresses" element={<AddressesPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
            </Route>
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route element={<RoleRoute roles={["CUSTOMER"]} />}>
              <Route path="/seller/register" element={<SellerRegisterPage />} />
            </Route>
            <Route element={<RoleRoute roles={["SELLER"]} />}>
              <Route element={<SellerLayout />}>
                <Route path="/seller/dashboard" element={<SellerDashboardPage />} />
                <Route path="/seller/products" element={<SellerProductsPage />} />
                <Route path="/seller/products/new" element={<AddProductPage />} />
                <Route path="/seller/products/:id/edit" element={<EditProductPage />} />
                <Route path="/seller/orders" element={<SellerOrdersPage />} />
                <Route path="/seller/orders/:id" element={<SellerOrderDetailsPage />} />
                <Route path="/seller/profile" element={<SellerProfilePage />} />
                <Route path="/seller/settings" element={<SellerSettingsPage />} />
                <Route path="/seller/inventory" element={<InventoryPage />} />
                <Route path="/seller/analytics" element={<SellerAnalyticsPage />} />
                <Route path="/seller/earnings" element={<EarningsPage />} />
                <Route path="/seller/payouts" element={<PayoutsPage />} />
              </Route>
            </Route>
            <Route element={<RoleRoute roles={["ADMIN"]} />}>
              <Route element={<AdminLayout />}>
                <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                <Route path="/admin/approvals" element={<AdminApprovalsPage />} />
                <Route path="/admin/users" element={<AdminUsersPage />} />
                <Route path="/admin/users/:id" element={<AdminUserDetailsPage />} />
                <Route path="/admin/sellers" element={<AdminSellersPage />} />
                <Route path="/admin/sellers/:id" element={<AdminSellerDetailsPage />} />
                <Route path="/admin/products" element={<AdminProductsPage />} />
                <Route path="/admin/categories" element={<AdminCategoriesPage />} />
                <Route path="/admin/orders" element={<AdminOrdersPage />} />
                <Route path="/admin/orders/:id" element={<AdminOrderDetailsPage />} />
                <Route path="/admin/payments" element={<AdminPaymentsPage />} />
                <Route path="/admin/payments/:id" element={<AdminPaymentDetailsPage />} />
                <Route path="/admin/coupons" element={<AdminCouponsPage />} />
                <Route path="/admin/reviews" element={<AdminReviewsPage />} />
                <Route path="/admin/payouts" element={<AdminPayoutsPage />} />
                <Route path="/admin/payouts/:id" element={<AdminPayoutDetailsPage />} />
                <Route path="/admin/reports" element={<AdminReportsPage />} />
                <Route path="/admin/notifications" element={<AdminNotificationsPage />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
