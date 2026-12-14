import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import api, { getApiError } from "../lib/api";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
  SkeletonBlock,
} from "../components/common/States";

const price = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
export default function CartPage() {
  const client = useQueryClient();
  const navigate = useNavigate();
  const cart = useQuery({
    queryKey: ["cart"],
    queryFn: async () => (await api.get("/cart")).data.cart,
  });
  const update = useMutation({
    mutationFn: ({ id, quantity }) =>
      api.patch(`/cart/items/${id}`, { quantity }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["cart"] }),
    onError: (error) => toast.error(getApiError(error)),
  });
  const remove = useMutation({
    mutationFn: (id) => api.delete(`/cart/items/${id}`),
    onSuccess: () => client.invalidateQueries({ queryKey: ["cart"] }),
    onError: (error) => toast.error(getApiError(error)),
  });
  if (cart.isPending)
    return (
      <main className="store-container customer-page">
        <div className="cart-layout"><ListSkeleton rows={3}/><div className="summary-panel"><SkeletonBlock className="skeleton-heading"/><SkeletonBlock className="skeleton-line"/><SkeletonBlock className="skeleton-line medium"/><SkeletonBlock className="skeleton-action"/></div></div>
      </main>
    );
  if (cart.isError)
    return (
      <main className="store-container customer-page">
        <ErrorState message={getApiError(cart.error)} onRetry={cart.refetch} />
      </main>
    );
  const items = cart.data?.items || [];
  return (
    <main className="store-container customer-page">
      <span className="eyebrow">Your bag</span>
      <h1>Shopping cart</h1>
      {items.length ? (
        <div className="cart-layout">
          <section className="cart-items">
            {items.map((item) => {
              const product = item.product;
              const image = product.image?.[0]?.url;
              return (
                <article className="cart-item" key={item.id}>
                  <Link to={`/products/${product.slug}`} className="cart-thumb">
                    {image && <img src={image} alt={product.name} />}
                  </Link>
                  <div className="cart-item-copy">
                    <Link
                      to={`/products/${product.slug}`}
                      className="product-name"
                    >
                      {product.name}
                    </Link>
                    <span className="muted">{product.seller?.storeName}</span>
                    <strong>{price(item.unitPrice || product.price)}</strong>
                    <div className="quantity-control">
                      <button
                        onClick={() =>
                          update.mutate({
                            id: item.id,
                            quantity: Math.max(1, item.quantity - 1),
                          })
                        }
                        aria-label="Decrease quantity"
                      >
                        <Minus size={13} />
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        onClick={() =>
                          update.mutate({
                            id: item.id,
                            quantity: item.quantity + 1,
                          })
                        }
                        aria-label="Increase quantity"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                  <button
                    className="remove-button"
                    onClick={() => remove.mutate(item.id)}
                    aria-label="Remove item"
                  >
                    <Trash2 size={17} />
                  </button>
                </article>
              );
            })}
          </section>
          <aside className="summary-panel">
            <h2>Order summary</h2>
            <div>
              <span>Subtotal</span>
              <strong>{price(cart.data.subtotal)}</strong>
            </div>
            <div>
              <span>Delivery</span>
              <strong>{price(cart.data.shippingFee)}</strong>
            </div>
            <hr />
            <div className="summary-total">
              <span>Total</span>
              <strong>{price(cart.data.total)}</strong>
            </div>
            <button
              className="button button-primary"
              onClick={() => navigate("/checkout")}
            >
              Continue to checkout
            </button>
            <p>Final charges are confirmed by the marketplace at checkout.</p>
          </aside>
        </div>
      ) : (
        <EmptyState
          title="Your cart is empty"
          message="Browse the marketplace and add something you love."
        >
          <Link to="/products">Browse products</Link>
        </EmptyState>
      )}
    </main>
  );
}
