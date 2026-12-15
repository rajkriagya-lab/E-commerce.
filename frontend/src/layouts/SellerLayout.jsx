import { NavLink, Outlet } from "react-router-dom";

const links = [
  ["/seller/dashboard", "Overview"],
  ["/seller/products", "Products"],
  ["/seller/orders", "Orders"],
  ["/seller/analytics", "Analytics"],
  ["/seller/earnings", "Earnings"],
  ["/seller/inventory", "Inventory"],
  ["/seller/profile", "Store profile"],
  ["/seller/payouts", "Payouts"],
];

export default function SellerLayout() {
  return (
    <div className="portal-layout">
      <nav className="portal-nav" aria-label="Seller dashboard">
        <strong>Seller workspace</strong>
        {links.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
      </nav>
      <Outlet />
    </div>
  );
}
