
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  UserRound,
  Heart,
  ShoppingCart,
  Menu,
  X,
  MapPin,
  Headphones,
  Package,
  ChevronDown,
} from "lucide-react";

const categories = [
  "Electronics",
  "Fashion",
  "Home & Living",
  "Beauty",
  "Sports",
  "Groceries",
  "Accessories",
];

function TopBar() {
  return (
    <div className="hidden bg-gray-950 text-gray-300 md:block">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-2 text-xs">
        <div className="flex items-center gap-5">
          <span className="flex items-center gap-1">
            <MapPin size={13} />
            Deliver to Nepal
          </span>
          <span>Free delivery on selected orders</span>
        </div>

        <div className="flex items-center gap-5">
          <Link to="/help" className="hover:text-white">
            Help Center
          </Link>
          <Link to="/seller/register" className="hover:text-white">
            Become a Seller
          </Link>
          <Link to="/track-order" className="hover:text-white">
            Track Order
          </Link>
        </div>
      </div>
    </div>
  );
}

function MainHeader({ onMenuClick }) {
  const [search, setSearch] = useState("");

  const handleSearch = (e) => {
    e.preventDefault();

    if (search.trim()) {
      window.location.href = `/search?q=${encodeURIComponent(search)}`;
    }
  };

  return (
    <div className="border-b border-gray-100 bg-white">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4 md:px-6">

        {/* Mobile Menu Button */}
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-gray-700 hover:bg-gray-100 lg:hidden"
          aria-label="Open menu"
        >
          <Menu size={23} />
        </button>

        {/* Logo */}
        <Link to="/" className="shrink-0">
          <span className="text-2xl font-extrabold tracking-tight text-gray-950">
            Nexa<span className="text-orange-500">.</span>
          </span>
          <span className="hidden text-[10px] tracking-[3px] text-gray-400 sm:block">
            MARKETPLACE
          </span>
        </Link>

        {/* Search Bar */}
        <form
          onSubmit={handleSearch}
          className="mx-auto hidden max-w-2xl flex-1 md:flex"
        >
          <div className="flex w-full items-center rounded-xl border border-gray-200 bg-gray-50 px-4 transition focus-within:border-orange-400 focus-within:bg-white">
            <Search size={19} className="text-gray-400" />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products, brands and more..."
              className="w-full bg-transparent px-3 py-3 text-sm text-gray-800 outline-none placeholder:text-gray-400"
            />

            <button
              type="submit"
              className="rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
            >
              Search
            </button>
          </div>
        </form>

        {/* Header Actions */}
        <div className="ml-auto flex items-center gap-2 sm:gap-4">

          <Link
            to="/account"
            className="hidden items-center gap-2 text-gray-700 transition hover:text-orange-500 sm:flex"
          >
            <UserRound size={21} />
            <div className="hidden xl:block">
              <p className="text-xs text-gray-400">Welcome</p>
              <p className="text-sm font-semibold">My Account</p>
            </div>
          </Link>

          <Link
            to="/wishlist"
            className="relative rounded-lg p-2 text-gray-700 transition hover:bg-orange-50 hover:text-orange-500"
            aria-label="Wishlist"
          >
            <Heart size={22} />
          </Link>

          <Link
            to="/cart"
            className="relative rounded-lg p-2 text-gray-700 transition hover:bg-orange-50 hover:text-orange-500"
            aria-label="Shopping cart"
          >
            <ShoppingCart size={23} />
            <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-orange-500 text-[10px] font-bold text-white">
              0
            </span>
          </Link>
        </div>
      </div>

      {/* Mobile Search */}
      <form onSubmit={handleSearch} className="px-4 pb-4 md:hidden">
        <div className="flex items-center rounded-lg border border-gray-200 bg-gray-50 px-3">
          <Search size={18} className="text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full bg-transparent px-3 py-3 text-sm outline-none"
          />
          <button type="submit" className="text-sm font-semibold text-orange-500">
            Search
          </button>
        </div>
      </form>
    </div>
  );
}

function CategoryNav() {
  return (
    <nav className="hidden border-b border-gray-100 bg-white lg:block">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6">
        <div className="flex items-center gap-8">
          <Link
            to="/categories"
            className="flex items-center gap-2 py-4 text-sm font-semibold text-gray-900 hover:text-orange-500"
          >
            <Menu size={17} />
            All Categories
            <ChevronDown size={15} />
          </Link>

          {categories.map((category) => (
            <Link
              key={category}
              to={`/category/${category.toLowerCase().replaceAll(" ", "-")}`}
              className="whitespace-nowrap py-4 text-sm text-gray-600 transition hover:text-orange-500"
            >
              {category}
            </Link>
          ))}
        </div>

        <Link
          to="/deals"
          className="whitespace-nowrap text-sm font-bold text-orange-500 hover:text-orange-600"
        >
          Today's Deals
        </Link>
      </div>
    </nav>
  );
}

function MobileMenu({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-label="Close menu"
      />

      <div className="absolute left-0 top-0 h-full w-[85%] max-w-sm overflow-y-auto bg-white shadow-xl">
        <div className="flex items-center justify-between border-b p-5">
          <Link to="/" onClick={onClose} className="text-2xl font-extrabold">
            Nexa<span className="text-orange-500">.</span>
          </Link>

          <button onClick={onClose} aria-label="Close menu">
            <X size={23} />
          </button>
        </div>

        <div className="space-y-1 p-5">
          <Link
            to="/account"
            onClick={onClose}
            className="flex items-center gap-3 rounded-lg p-3 font-medium hover:bg-gray-100"
          >
            <UserRound size={19} /> My Account
          </Link>

          <Link
            to="/orders"
            onClick={onClose}
            className="flex items-center gap-3 rounded-lg p-3 font-medium hover:bg-gray-100"
          >
            <Package size={19} /> My Orders
          </Link>

          <Link
            to="/help"
            onClick={onClose}
            className="flex items-center gap-3 rounded-lg p-3 font-medium hover:bg-gray-100"
          >
            <Headphones size={19} /> Help Center
          </Link>
        </div>

        <div className="border-t p-5">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">
            Shop by Category
          </h3>

          <div className="space-y-1">
            {categories.map((category) => (
              <Link
                key={category}
                to={`/category/${category.toLowerCase().replaceAll(" ", "-")}`}
                onClick={onClose}
                className="block rounded-lg px-3 py-3 text-sm text-gray-700 hover:bg-orange-50 hover:text-orange-500"
              >
                {category}
              </Link>
            ))}
          </div>
        </div>

        <div className="border-t p-5">
          <Link
            to="/seller/register"
            onClick={onClose}
            className="block rounded-lg bg-orange-500 p-3 text-center text-sm font-semibold text-white hover:bg-orange-600"
          >
            Become a Seller
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full">
      <TopBar />

      <MainHeader
        onMenuClick={() => setMobileMenuOpen(true)}
      />

      <CategoryNav />

      <MobileMenu
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />
    </header>
  );
}
