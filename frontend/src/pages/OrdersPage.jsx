import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import api, { getApiError } from "../lib/api";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "../components/common/States";

const price = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
export default function OrdersPage() {
  const orders = useQuery({
    queryKey: ["orders"],
    queryFn: async () => (await api.get("/orders/my")).data.orders || [],
    retry: false,
  });
  if (orders.isPending)
    return (
      <main className="store-container customer-page">
        <ListSkeleton rows={4} />
      </main>
    );
  if (orders.isError)
    return (
      <main className="store-container customer-page">
        <ErrorState
          message={getApiError(orders.error)}
          onRetry={orders.refetch}
        />
      </main>
    );
  return (
    <main className="store-container customer-page">
      <span className="eyebrow">Your purchases</span>
      <h1>My orders</h1>
      {orders.data.length ? (
        <div className="order-list">
          {orders.data.map((order) => (
            <Link
              className="order-card"
              to={`/orders/${order.id}`}
              key={order.id}
            >
              <div>
                <strong>Order {order.id.slice(0, 8).toUpperCase()}</strong>
                <span>{new Date(order.createdAt).toLocaleDateString()}</span>
              </div>
              <div>
                <span className="status-pill">{order.status}</span>
                <strong>{price(order.total)}</strong>
              </div>
              <div className="order-item-list">
                {(order.items || []).slice(0, 3).map((item) => (
                  <span key={item.id}>
                    {item.productName || item.name} × {item.quantity}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No orders yet"
          message="When you place an order, its progress will appear here."
        />
      )}
    </main>
  );
}
