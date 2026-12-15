import { NavLink, Outlet } from "react-router-dom";

const links = [
  ["/admin/dashboard", "Overview"],
  ["/admin/approvals", "Approvals"],
  ["/admin/users", "Users"],
  ["/admin/sellers", "Sellers"],
  ["/admin/products", "Products"],
  ["/admin/categories", "Categories"],
  ["/admin/orders", "Orders"],
  ["/admin/payments", "Payments"],
  ["/admin/coupons", "Coupons"],
  ["/admin/reviews", "Reviews"],
  ["/admin/payouts", "Payouts"],
  ["/admin/reports", "Reports"],
  ["/admin/notifications", "Notifications"],
];

export default function AdminLayout() {
  return (
    <div className="portal-layout">
      <nav className="portal-nav" aria-label="Admin dashboard">
        <strong>Administration</strong>
        {links.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
      </nav>
      <Outlet />
    </div>
  );
}
