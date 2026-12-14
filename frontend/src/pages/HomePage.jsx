import {
  ArrowRight,
  ArrowUpRight,
  Headphones,
  House,
  Shirt,
  Sparkles,
  Trophy,
  Utensils,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "../lib/api";
import {
  CategoryGridSkeleton,
  EmptyState,
  ErrorState,
  ProductGridSkeleton,
} from "../components/common/States";
import ProductCard from "../components/Product/ProductCard";

const icons = [Headphones, Shirt, House, Sparkles, Trophy, Utensils];

export default function HomePage() {
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get("/categories")).data.categories || [],
  });
  const products = useQuery({
    queryKey: ["products", "featured"],
    queryFn: async () => {
      const response = await api.get("/products/featured");
      const data = response.data.data;
      return Array.isArray(data)
        ? data
        : data?.products || response.data.products || [];
    },
  });
  return (
    <>
      <main className="store-container home-page">
        <section className="campaign-hero">
          <div className="hero-photo" aria-hidden="true" />
          <div className="hero-content">
            <span className="eyebrow">A better way to shop Nepal</span>
            <h1>
              Good things.
              <br />
              Better prices.
            </h1>
            <p>
              Discover thoughtful picks for every part of your day, from sellers
              across Nepal.
            </p>
            <Link to="/products" className="button button-primary">
              Explore collection <ArrowRight size={16} />
            </Link>
          </div>
          <span className="hero-note">
            Discover something worth keeping <ArrowUpRight size={15} />
          </span>
        </section>

        <section className="section-block">
          <div className="section-heading">
            <div>
              <h2>Shop by category</h2>
              <p>A little something for every kind of day</p>
            </div>
            <Link to="/categories" className="subtle-link">
              All categories <ArrowRight size={15} />
            </Link>
          </div>
          {categories.isPending ? (
            <CategoryGridSkeleton />
          ) : categories.isError ? (
            <ErrorState
              message="Categories could not be loaded."
              onRetry={categories.refetch}
            />
          ) : categories.data.length ? (
            <div className="category-grid">
              {categories.data.slice(0, 6).map((category, index) => {
                const Icon = icons[index % icons.length];
                return (
                  <Link
                    to={`/category/${category.slug}`}
                    className="category-tile"
                    key={category.id}
                  >
                    <span className={`category-icon tone-${index % 6}`}>
                      <Icon size={22} />
                    </span>
                    <span>{category.name}</span>
                    <ArrowUpRight className="category-arrow" size={15} />
                  </Link>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="Categories are on the way"
              message="There are no active categories to show yet."
            />
          )}
        </section>

        <section className="section-block popular-section">
          <div className="section-heading">
            <div>
              <h2>Popular right now</h2>
              <p>Explore products available from our marketplace</p>
            </div>
            <Link to="/products" className="subtle-link">
              View all <ArrowRight size={15} />
            </Link>
          </div>
          {products.isPending ? (
            <ProductGridSkeleton />
          ) : products.isError ? (
            <ErrorState
              message="Products could not be loaded."
              onRetry={products.refetch}
            />
          ) : products.data.length ? (
            <div className="product-grid">
              {products.data.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No featured products yet"
              message="New products will appear here once sellers publish them."
            />
          )}
        </section>
      </main>
    </>
  );
}
