import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useParams, Link, useNavigate } from "react-router-dom";
import { SlidersHorizontal, X } from "lucide-react";
import api from "../lib/api";
import ProductCard from "../components/Product/ProductCard";
import {
  EmptyState,
  ErrorState,
  ProductGridSkeleton,
} from "../components/common/States";

export default function CatalogPage() {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const query = useMemo(
    () => new URLSearchParams(location.search),
    [location.search],
  );
  const search = query.get("q") || "";
  const [sort, setSort] = useState("newest");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const pageKey = slug || (search ? `search:${search}` : "all");
  const [pages, setPages] = useState({});
  const page = pages[pageKey] || 1;
  const setPage = (nextPage) =>
    setPages((current) => ({
      ...current,
      [pageKey]:
        typeof nextPage === "function"
          ? nextPage(current[pageKey] || 1)
          : nextPage,
    }));
  const [filtersOpen, setFiltersOpen] = useState(false);
  const category = slug || selectedCategory;
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get("/categories")).data.categories || [],
  });
  const products = useQuery({
    queryKey: [
      "products",
      { search, category, sort, minPrice, maxPrice, page },
    ],
    queryFn: async () => {
      const response = await api.get("/products", {
        params: {
          search: search || undefined,
          category: category || undefined,
          sort,
          minPrice: minPrice || undefined,
          maxPrice: maxPrice || undefined,
          page,
          limit: 24,
        },
      });
      return {
        products: response.data.data?.products || [],
        pagination: response.data.data?.pagination,
      };
    },
  });
  const title = search
    ? `Results for “${search}”`
    : category
      ? categories.data?.find((item) => item.slug === category)?.name ||
        category
          .split("-")
          .map((word) => word[0]?.toUpperCase() + word.slice(1))
          .join(" ")
      : "Shop all products";
  const filters = (
    <>
      <label>
        Category
        <select
          value={category}
          onChange={(event) => {
            if (slug)
              navigate(
                event.target.value
                  ? `/category/${event.target.value}`
                  : "/products",
              );
            else setSelectedCategory(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All categories</option>
          {(categories.data || []).map((item) => (
            <option value={item.slug} key={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Minimum price
        <input
          type="number"
          min="0"
          value={minPrice}
          onChange={(event) => {
            setMinPrice(event.target.value);
            setPage(1);
          }}
          placeholder="Rs. 0"
        />
      </label>
      <label>
        Maximum price
        <input
          type="number"
          min="0"
          value={maxPrice}
          onChange={(event) => {
            setMaxPrice(event.target.value);
            setPage(1);
          }}
          placeholder="No limit"
        />
      </label>
    </>
  );
  return (
    <main className="store-container catalog-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>{title}</span>
      </nav>
      <div className="section-heading catalog-heading">
        <div>
          <h1>{title}</h1>
          <p>Browse products currently available across Nepal</p>
        </div>
        <div className="catalog-actions">
          <button
            className="filter-trigger"
            onClick={() => setFiltersOpen(true)}
          >
            <SlidersHorizontal size={15} /> Filters
          </button>
          <label className="sort-control">
            <span>Sort</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              aria-label="Sort products"
            >
              <option value="newest">Newest</option>
              <option value="priceLow">Price: low to high</option>
              <option value="priceHigh">Price: high to low</option>
              <option value="name">Name</option>
            </select>
          </label>
        </div>
      </div>
      <div className="catalog-layout">
        <aside className="filter-panel">
          <h2>Filters</h2>
          {filters}
        </aside>
        <div className="catalog-results">
          {products.isPending ? (
            <ProductGridSkeleton count={6} />
          ) : products.isError ? (
            <ErrorState
              message="We could not load products. Please try again."
              onRetry={products.refetch}
            />
          ) : products.data.products.length ? (
            <>
              <div className="product-grid">
                {products.data.products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              {products.data.pagination?.totalpages > 1 && (
                <div className="pagination">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((value) => value - 1)}
                  >
                    Previous
                  </button>
                  <span>
                    Page {page} of {products.data.pagination.totalpages}
                  </span>
                  <button
                    disabled={page >= products.data.pagination.totalpages}
                    onClick={() => setPage((value) => value + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          ) : (
            <EmptyState
              title="No matching products"
              message="Try another search or adjust your filters."
            />
          )}
        </div>
      </div>
      {filtersOpen && (
        <div className="filter-drawer">
          <button
            className="filter-scrim"
            onClick={() => setFiltersOpen(false)}
            aria-label="Close filters"
          />
          <aside>
            <div className="drawer-head">
              <h2>Filter products</h2>
              <button
                className="icon-button"
                onClick={() => setFiltersOpen(false)}
                aria-label="Close filters"
              >
                <X size={20} />
              </button>
            </div>
            {filters}
            <button
              className="button button-primary"
              onClick={() => setFiltersOpen(false)}
            >
              Show results
            </button>
          </aside>
        </div>
      )}
    </main>
  );
}
