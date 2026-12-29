import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Heart,
  MapPin,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import api from "../../lib/api";

function Brand() {
  return (
    <Link to="/" className="brand">
      <span>nexa</span>
      <small>MARKET</small>
    </Link>
  );
}

export default function Navbar() {
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get("/categories")).data.categories || [],
    staleTime: 300_000,
  });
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
  const submitSearch = (event) => {
    event.preventDefault();
    const q = search.trim();
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
  };
  const categoryLinks = categories.data?.slice(0, 6) || [];
  return (
    <header className="site-header">
      <div className="header-main store-container">
        <button
          className="icon-button mobile-menu-trigger"
          onClick={() => setMenuOpen(true)}
          aria-label="Open navigation"
        >
          <Menu size={21} />
        </button>
        <Brand />
        <form className="header-search" onSubmit={submitSearch}>
          <Search size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products, brands and categories"
            aria-label="Search marketplace"
          />
          <button type="submit">Search</button>
        </form>
        <button className="location-link" type="button">
          <MapPin size={17} />
          <span>
            <small>Deliver to</small>
            <strong>Kathmandu</strong>
          </span>
        </button>
        <Link to="/account" className="header-action">
          <UserRound size={19} />
          <span>Account</span>
        </Link>
        <Link to="/wishlist" className="header-action">
          <span className="header-action-icon">
            <Heart size={19} />
            {wishlist.data?.items?.length > 0 && (
              <b>{wishlist.data.items.length}</b>
            )}
          </span>
          <span>Wishlist</span>
        </Link>
        <Link to="/cart" className="header-action">
          <span className="header-action-icon">
            <ShoppingBag size={19} />
            {cart.data?.itemCount > 0 && <b>{cart.data.itemCount}</b>}
          </span>
          <span>Cart</span>
        </Link>
      </div>
      <form className="mobile-search store-container" onSubmit={submitSearch}>
        <Search size={17} />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search products and more"
          aria-label="Search marketplace"
        />
        <button aria-label="Submit search">
          <Search size={17} />
        </button>
      </form>
      <nav className="category-nav">
        <div className="store-container category-nav-inner">
          <Link to="/categories" className="all-categories">
            All categories
          </Link>
          {categoryLinks.map((category) => (
            <Link key={category.id} to={`/category/${category.slug}`}>
              {category.name}
            </Link>
          ))}
          <Link to="/products" className="nav-deals">
            Shop all
          </Link>
        </div>
      </nav>
      {menuOpen && (
        <div className="mobile-drawer">
          <button
            className="drawer-scrim"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation"
          />
          <aside>
            <div className="drawer-head">
              <Brand />
              <button
                className="icon-button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
              >
                <X size={21} />
              </button>
            </div>
            <Link to="/account" onClick={() => setMenuOpen(false)}>
              My account
            </Link>
            <Link to="/cart" onClick={() => setMenuOpen(false)}>
              Shopping cart
            </Link>
            <Link to="/wishlist" onClick={() => setMenuOpen(false)}>
              Wishlist
            </Link>
            <hr />
            {categoryLinks.map((category) => (
              <Link
                key={category.id}
                to={`/category/${category.slug}`}
                onClick={() => setMenuOpen(false)}
              >
                {category.name}
              </Link>
            ))}
          </aside>
        </div>
      )}
    </header>
  );
}
