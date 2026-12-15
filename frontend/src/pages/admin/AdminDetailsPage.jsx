import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import api, { getApiError } from "../../lib/api";
import { ErrorState, LoadingState } from "../../components/common/States";

const resources = {
  users: { endpoint: (id) => `/admin/users/${id}`, key: "user", title: "User" },
  sellers: { endpoint: (id) => `/admin/sellers/${id}`, key: "seller", title: "Seller" },
  orders: { endpoint: (id) => `/admin/orders/${id}`, key: "order", title: "Order" },
  payments: { endpoint: (id) => `/admin/payments/${id}`, key: "payment", title: "Payment" },
  payouts: { endpoint: (id) => `/admin/payouts/${id}`, key: "payout", title: "Payout" },
};

export default function AdminDetailsPage({ resource }) {
  const { id } = useParams();
  const cfg = resources[resource];
  const query = useQuery({ queryKey: ["admin-detail", resource, id], queryFn: async () => (await api.get(cfg.endpoint(id))).data[cfg.key], retry: false });
  if (query.isPending) return <main className="store-container dashboard-page"><LoadingState label={`Loading ${cfg.title.toLowerCase()}`} /></main>;
  if (query.isError) return <main className="store-container dashboard-page"><ErrorState message={getApiError(query.error)} onRetry={query.refetch} /></main>;
  const data = query.data;
  const fields = resource === "users"
    ? [["Name", data.name], ["Email", data.email], ["Phone", data.phone], ["Role", data.role], ["Status", data.status], ["Email verified", data.emailVerified ? "Yes" : "No"], ["Orders", data._count?.orders], ["Addresses", data._count?.addresses]]
    : resource === "sellers"
      ? [["Store", data.storeName], ["Owner", data.user?.name], ["Account email", data.user?.email], ["Status", data.status], ["PAN", data.panNumber], ["Business address", data.businessAddress], ["Products", data._count?.products], ["Orders", data._count?.sellerOrders]]
      : resource === "orders"
        ? [["Order", data.id], ["Customer", data.user?.email], ["Status", data.status], ["Payment", data.paymentStatus], ["Method", data.paymentMethod], ["Total", `Rs. ${data.total}`], ["Ship to", `${data.shippingName}, ${data.shippingStreet}, ${data.shippingCity}`]]
        : resource === "payments"
          ? [["Payment", data.id], ["Order", data.orderId], ["Provider", data.provider], ["Status", data.status], ["Amount", `Rs. ${data.amount}`], ["Reference", data.providerReference], ["Paid at", data.paidAt ? new Date(data.paidAt).toLocaleString() : "—"]]
          : [["Payout", data.id], ["Seller", data.seller?.storeName], ["Status", data.status], ["Amount", `Rs. ${data.amount}`], ["Bank", data.bankName], ["Account holder", data.accountName], ["Account", `••••${String(data.accountNumber || "").slice(-4)}`], ["Requested", new Date(data.requestedAt).toLocaleString()]];
  return <main className="store-container dashboard-page"><nav className="breadcrumbs"><Link to={`/admin/${resource}`}>{cfg.title} list</Link><span>/</span><span>Details</span></nav><span className="eyebrow">Administration</span><h1>{cfg.title} details</h1><section className="chart-panel"><dl className="detail-list">{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>)}</dl></section>{resource === "orders" && data.items?.length > 0 && <section className="chart-panel"><h2>Order items</h2>{data.items.map((item)=><p key={item.id}>{item.productName} × {item.quantity} · Rs. {item.lineTotal}</p>)}</section>}</main>;
}
