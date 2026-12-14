import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import api, { getApiError } from "../lib/api";
import { ErrorState, LoadingState } from "../components/common/States";

const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
export default function SellerDashboardPage() {
  const analytics = useQuery({
    queryKey: ["seller-analytics"],
    queryFn: async () => (await api.get("/sellers/analytics")).data.analytics,
    retry: false,
  });
  if (analytics.isPending)
    return (
      <main className="store-container dashboard-page">
        <LoadingState label="Loading seller dashboard" />
      </main>
    );
  if (analytics.isError)
    return (
      <main className="store-container dashboard-page">
        <ErrorState
          message={getApiError(analytics.error)}
          onRetry={analytics.refetch}
        />
      </main>
    );
  const data = analytics.data;
  const stats = [
    ["Revenue", money(data.totalRevenue)],
    ["Orders", data.totalOrders],
    ["Pending orders", data.pendingOrders],
    ["Products", data.totalProducts],
  ];
  const monthly = data.monthlyRevenue || [];
  const peak = Math.max(1, ...monthly.map((item) => Number(item.revenue) || 0));
  return (
    <main className="store-container dashboard-page">
      <div className="dashboard-top">
        <div>
          <span className="eyebrow">Seller workspace</span>
          <h1>Store overview</h1>
          <p>Performance and recent order activity for your store.</p>
        </div>
        <Link className="button button-primary" to="/seller/products">
          Manage products
        </Link>
      </div>
      <div className="stat-grid">
        {stats.map(([label, value]) => (
          <article className="stat-card" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </div>
      <section className="chart-panel">
        <div className="panel-heading">
          <h2>Monthly revenue</h2>
          <span>Delivered orders</span>
        </div>
        {monthly.length ? (
          <div
            className="revenue-chart"
            role="img"
            aria-label={`Monthly revenue: ${monthly.map((item) => `${item.month} ${money(item.revenue)}`).join(", ")}`}
          >
            {monthly.map((item) => (
              <div
                className="revenue-column"
                key={item.month}
                title={`${item.month}: ${money(item.revenue)}`}
              >
                <strong>{money(item.revenue)}</strong>
                <span
                  style={{
                    height: `${Math.max(3, ((Number(item.revenue) || 0) / peak) * 100)}%`,
                  }}
                />
                <small>{item.month}</small>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">
            Revenue appears after delivered orders are recorded.
          </p>
        )}
      </section>
      <section className="chart-panel">
        <div className="panel-heading">
          <h2>Recent orders</h2>
          <Link to="/seller/orders">Order management</Link>
        </div>
        {data.recentOrders?.length ? (
          <div className="responsive-table">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Buyer</th>
                  <th>Items</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((row) => (
                  <tr key={row.id}>
                    <td>{row.order?.id?.slice(0, 8)?.toUpperCase()}</td>
                    <td>{row.order?.shippingName || "—"}</td>
                    <td>
                      {row.items?.reduce(
                        (sum, item) => sum + item.quantity,
                        0,
                      ) || 0}
                    </td>
                    <td>{row.status}</td>
                    <td>{new Date(row.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">No seller orders are available yet.</p>
        )}
      </section>
    </main>
  );
}
