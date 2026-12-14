import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { toast } from "sonner";
import api, { getApiError } from "../lib/api";
import ProductCard from "../components/Product/ProductCard";
import {
  EmptyState,
  ErrorState,
  ProductGridSkeleton,
} from "../components/common/States";

export default function WishlistPage() {
  const client = useQueryClient();
  const wishlist = useQuery({
    queryKey: ["wishlist"],
    queryFn: async () => (await api.get("/wishlist")).data.wishlist,
  });
  const remove = useMutation({
    mutationFn: (id) => api.delete(`/wishlist/items/${id}`),
    onSuccess: () => client.invalidateQueries({ queryKey: ["wishlist"] }),
    onError: (error) => toast.error(getApiError(error)),
  });
  if (wishlist.isPending)
    return (
      <main className="store-container customer-page">
        <ProductGridSkeleton count={4} />
      </main>
    );
  if (wishlist.isError)
    return (
      <main className="store-container customer-page">
        <ErrorState
          message={getApiError(wishlist.error)}
          onRetry={wishlist.refetch}
        />
      </main>
    );
  const products = (wishlist.data?.items || [])
    .map((item) => item.product)
    .filter(Boolean);
  return (
    <main className="store-container customer-page">
      <span className="eyebrow">Saved for later</span>
      <h1>Your wishlist</h1>
      {products.length ? (
        <div className="product-grid">
          {products.map((product) => (
            <div className="wishlist-card" key={product.id}>
              <ProductCard product={product} />
              <button
                className="remove-button wishlist-remove"
                onClick={() => remove.mutate(product.id)}
                aria-label={`Remove ${product.name}`}
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Your wishlist is empty"
          message="Save products you love and find them here later."
        />
      )}
    </main>
  );
}
