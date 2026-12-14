import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import api, { getApiError } from "../lib/api";
import { ErrorState, LoadingState } from "../components/common/States";

const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
export default function AdminDashboardPage() {
  const dashboard = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: async () => (await api.get("/admin/dashboard")).data.dashboard,
    retry: false,
  });
  if (dashboard.isPending)
    return (
      <main className="store-container dashboard-page">
        <LoadingState label="Loading admin dashboard" />
      </main>
    );
  if (dashboard.isError)
    return (
      <main className="store-container dashboard-page">
        <ErrorState
          message={getApiError(dashboard.error)}
          onRetry={dashboard.refetch}
        />
      </main>
    );
  const data = dashboard.data;
  const stats = [
    ["Active customers", data.totalUsers],
    ["Sellers", data.totalSellers],
    ["Products", data.totalProducts],
    ["Orders", data.totalOrders],
    ["Paid revenue", money(data.totalRevenue)],
    ["Seller approvals", data.pendingSellerApprovals],
    ["Product approvals", data.pendingProductApprovals],
    ["Pending payments", data.pendingPayments],
  ];
  return (
    <main className="store-container dashboard-page">
      <div className="dashboard-top">
        <div>
          <span className="eyebrow">Administration</span>
          <h1>Marketplace overview</h1>
          <p>
            Current counts and recent activity from the marketplace database.
          </p>
        </div>
        <Link className="button button-primary" to="/admin/approvals">
          Review approvals
        </Link>
      </div>
      <div className="stat-grid admin-stat-grid">
        {stats.map(([label, value]) => (
          <article className="stat-card" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </div>
      <div className="admin-tables">
        <section className="chart-panel">
          <div className="panel-heading">
            <h2>Recent orders</h2>
          </div>
          {data.recentOrders?.length ? (
            <div className="responsive-table">
              <table>
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td>{order.id.slice(0, 8).toUpperCase()}</td>
                      <td>{order.user?.name || order.user?.email}</td>
                      <td>{money(order.total)}</td>
                      <td>{order.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="muted">No orders to display.</p>
          )}
        </section>
        <section className="chart-panel">
          <div className="panel-heading">
            <h2>New customers</h2>
          </div>
          {data.recentUsers?.length ? (
            <div className="admin-user-list">
              {data.recentUsers.map((user) => (
                <div key={user.id}>
                  <span>
                    <strong>{user.name}</strong>
                    <small>{user.email}</small>
                  </span>
                  <small>{user.role}</small>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">No customers to display.</p>
          )}
        </section>
      </div>
    </main>
  );
}
