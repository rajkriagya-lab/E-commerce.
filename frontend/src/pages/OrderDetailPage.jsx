import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import api, { getApiError } from "../lib/api";
import { ErrorState, LoadingState } from "../components/common/States";

const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
export default function OrderDetailPage() {
  const { id } = useParams();
  const client = useQueryClient();
  const order = useQuery({
    queryKey: ["order", id],
    queryFn: async () => (await api.get(`/orders/${id}`)).data.order,
    retry: false,
  });
  const cancel = useMutation({
    mutationFn: () => api.patch(`/orders/${id}/cancel`),
    onSuccess: ({ data }) => {
      toast.success(data.message || "Order cancelled");
      client.invalidateQueries({ queryKey: ["order", id] });
      client.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (error) => toast.error(getApiError(error)),
  });
  const returnOrder = useMutation({
    mutationFn: (reason) => api.post(`/orders/${id}/return`, { reason }),
    onSuccess: ({ data }) => {
      toast.success(data.message || "Return request submitted");
      client.invalidateQueries({ queryKey: ["order", id] });
    },
    onError: (error) => toast.error(getApiError(error)),
  });
  if (order.isPending)
    return (
      <main className="store-container customer-page">
        <LoadingState label="Loading order" />
      </main>
    );
  if (order.isError)
    return (
      <main className="store-container customer-page">
        <ErrorState
          message={getApiError(order.error)}
          onRetry={order.refetch}
        />
      </main>
    );
  const data = order.data;
  return (
    <main className="store-container customer-page">
      <nav className="breadcrumbs">
        <Link to="/orders">My orders</Link>
        <span>/</span>
        <span>{data.id.slice(0, 8).toUpperCase()}</span>
      </nav>
      <div className="order-detail-heading">
        <div>
          <span className="eyebrow">Order details</span>
          <h1>Order {data.id.slice(0, 8).toUpperCase()}</h1>
          <p>Placed {new Date(data.createdAt).toLocaleString()}</p>
        </div>
        <span className="status-pill">{data.status}</span>
      </div>
      <div className="order-detail-grid">
        <section className="chart-panel">
          <h2>Items</h2>
          {(data.items || []).map((item) => (
            <div className="order-detail-item" key={item.id}>
              <span>
                <strong>{item.productName || item.name}</strong>
                <small>Qty {item.quantity}</small>
              </span>
              <strong>{money(item.lineTotal)}</strong>
            </div>
          ))}
          <div className="order-totals">
            <span>
              Subtotal <b>{money(data.subtotal)}</b>
            </span>
            <span>
              Delivery <b>{money(data.shippingFee)}</b>
            </span>
            {Number(data.discountAmount) > 0 && (
              <span>
                Discount <b>−{money(data.discountAmount)}</b>
              </span>
            )}
            <span>
              Total <b>{money(data.total)}</b>
            </span>
          </div>
        </section>
        <aside className="chart-panel">
          <h2>Delivery</h2>
          <p>{data.shippingName}</p>
          <p>
            {data.shippingStreet}, {data.shippingCity}
          </p>
          <p>{data.shippingDistrict || data.shippingProvince}</p>
          <p>{data.shippingPhone}</p>
          {data.sellerOrders?.length > 0 && <div className="seller-tracking-list">{data.sellerOrders.map((sellerOrder) => <article key={sellerOrder.id}><strong>{sellerOrder.seller?.storeName || "Marketplace seller"} · {sellerOrder.status}</strong><p>{sellerOrder.shippingCarrier || "Carrier pending"}{sellerOrder.trackingNumber ? ` · ${sellerOrder.trackingNumber}` : " · Tracking pending"}</p></article>)}</div>}
          <hr />
          <h2>Payment</h2>
          {data.returnRequest ? <p className="muted">Return request: {data.returnRequest.status}</p> : data.status === "DELIVERED" ? <button className="button button-outline" disabled={returnOrder.isPending} onClick={() => { const reason = window.prompt("Why would you like to return this order?"); if (reason?.trim()) returnOrder.mutate(reason.trim()); }}>{returnOrder.isPending ? "Submitting…" : "Request a return"}</button> : null}
          <p>
            {data.paymentMethod} · {data.paymentStatus}
          </p>
          {["PENDING", "CONFIRMED"].includes(data.status) && (
            <button
              className="button button-outline"
              onClick={() => {
                if (window.confirm("Cancel this order?")) cancel.mutate();
              }}
              disabled={cancel.isPending}
            >
              {cancel.isPending ? "Cancelling…" : "Cancel order"}
            </button>
          )}
        </aside>
      </div>
    </main>
  );
}
