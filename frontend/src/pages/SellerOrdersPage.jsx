import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import api, { getApiError } from "../lib/api";
import { ErrorState, LoadingState } from "../components/common/States";

const nextStatus = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};
export default function SellerOrdersPage() {
  const client = useQueryClient();
  const orders = useQuery({
    queryKey: ["seller-orders"],
    queryFn: async () => (await api.get("/sellers/orders")).data.orders || [],
    retry: false,
  });
  const update = useMutation({
    mutationFn: ({ id, ...values }) =>
      api.patch(`/sellers/orders/${id}/status`, values),
    onSuccess: ({ data }) => {
      toast.success(data.message || "Order updated");
      client.invalidateQueries({ queryKey: ["seller-orders"] });
    },
    onError: (error) => toast.error(getApiError(error)),
  });
  if (orders.isPending)
    return (
      <main className="store-container dashboard-page">
        <LoadingState label="Loading seller orders" />
      </main>
    );
  if (orders.isError)
    return (
      <main className="store-container dashboard-page">
        <ErrorState
          message={getApiError(orders.error)}
          onRetry={orders.refetch}
        />
      </main>
    );
  return (
    <main className="store-container dashboard-page">
      <div className="dashboard-top">
        <div>
          <span className="eyebrow">Seller workspace</span>
          <h1>Orders</h1>
          <p>
            Review fulfillment progress for orders containing your products.
          </p>
        </div>
      </div>
      <section className="chart-panel">
        {orders.data.length ? (
          <div className="responsive-table">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Buyer</th>
                  <th>Items</th>
                  <th>Status</th>
                  <th>Next step</th>
                </tr>
              </thead>
              <tbody>
                {orders.data.map((order) => {
                  const options = nextStatus[order.status] || [];
                  return (
                    <tr key={order.id}>
                      <td><Link to={`/seller/orders/${order.id}`}>{order.order?.id?.slice(0, 8).toUpperCase()}</Link></td>
                      <td>
                        {order.order?.shippingName ||
                          order.order?.user?.name ||
                          "—"}
                      </td>
                      <td>
                        {(order.items || [])
                          .map(
                            (item) => `${item.productName} × ${item.quantity}`,
                          )
                          .join(", ")}
                      </td>
                      <td>
                        <span className="status-pill">{order.status}</span>
                      </td>
                      <td>
                        {options.length ? (
                          <select
                            className="status-select"
                            value=""
                            onChange={(event) =>
                              (() => {
                                const status = event.target.value;
                                if (status === "CANCELLED" && !window.confirm("Cancel this seller order? Stock will be returned.")) return;
                                const values = { id: order.id, status };
                                if (status === "SHIPPED") {
                                  const shippingCarrier = window.prompt("Shipping carrier name (optional):") || "";
                                  const trackingNumber = window.prompt("Tracking number (optional):") || "";
                                  values.shippingCarrier = shippingCarrier;
                                  values.trackingNumber = trackingNumber;
                                }
                                update.mutate(values);
                              })()
                            }
                          >
                            <option value="" disabled>
                              Update status
                            </option>
                            {options.map((status) => (
                              <option key={status}>{status}</option>
                            ))}
                          </select>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">No seller orders to show yet.</p>
        )}
      </section>
    </main>
  );
}
