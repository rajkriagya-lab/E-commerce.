import { Heart, Home, LayoutGrid, ShoppingBag, UserRound } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "../../lib/api";

const items = [
  { to: "/", label: "Home", Icon: Home, end: true },
  { to: "/categories", label: "Categories", Icon: LayoutGrid },
  { to: "/wishlist", label: "Wishlist", Icon: Heart },
  { to: "/cart", label: "Cart", Icon: ShoppingBag },
  { to: "/account", label: "Account", Icon: UserRound },
];
export default function MobileNavbar() {
  const session = useQuery({
    queryKey: ["session"],
    queryFn: async () => (await api.get("/auth/me")).data.user,
    staleTime: 300_000,
    retry: false,
  });
  const canUseCart = ["CUSTOMER", "SELLER"].includes(session.data?.role);
  const cart = useQuery({
    queryKey: ["cart"],
    queryFn: async () => (await api.get("/cart")).data.cart,
    enabled: session.isSuccess && canUseCart,
    staleTime: 30_000,
  });
  const wishlist = useQuery({
    queryKey: ["wishlist"],
    queryFn: async () => (await api.get("/wishlist")).data.wishlist,
    enabled: session.isSuccess && canUseCart,
    staleTime: 30_000,
  });
  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
      {items.map(({ to, label, Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => (isActive ? "active" : "")}
        >
          <span className="mobile-nav-icon">
            <Icon size={19} />
            {label === "Cart" && cart.data?.itemCount > 0 && (
              <b>{cart.data.itemCount}</b>
            )}
            {label === "Wishlist" && wishlist.data?.items?.length > 0 && (
              <b>{wishlist.data.items.length}</b>
            )}
          </span>
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
