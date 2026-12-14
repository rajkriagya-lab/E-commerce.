import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../lib/api";
import {
  EmptyState,
  ErrorState,
  CategoryGridSkeleton,
} from "../components/common/States";

export default function CategoriesPage() {
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get("/categories")).data.categories || [],
  });
  return (
    <main className="store-container catalog-page">
      <span className="eyebrow">Find your next favorite</span>
      <div className="section-heading catalog-heading">
        <div>
          <h1>Shop by category</h1>
          <p>Browse departments across Nexa Market.</p>
        </div>
      </div>
      {categories.isPending ? (
      <CategoryGridSkeleton />
      ) : categories.isError ? (
        <ErrorState
          message="Categories could not be loaded."
          onRetry={categories.refetch}
        />
      ) : categories.data.length ? (
        <div className="category-list-grid">
          {categories.data.map((category) => (
            <Link
              className="category-list-card"
              to={`/category/${category.slug}`}
              key={category.id}
            >
              <span>
                <strong>{category.name}</strong>
                <small>{category._count?.products ?? 0} products</small>
              </span>
              <ArrowUpRight size={18} />
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No categories yet"
          message="Active categories will appear here."
        />
      )}
    </main>
  );
}
