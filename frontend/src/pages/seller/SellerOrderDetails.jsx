import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import api, { getApiError } from "../../lib/api";
import { ErrorState, LoadingState } from "../../components/common/States";

export default function SellerOrderDetails() {
  const { id } = useParams();
  const query = useQuery({ queryKey: ["seller-order", id], queryFn: async () => (await api.get(`/sellers/orders/${id}`)).data.order, retry: false });
  if (query.isPending) return <main className="store-container dashboard-page"><LoadingState label="Loading seller order" /></main>;
  if (query.isError) return <main className="store-container dashboard-page"><ErrorState message={getApiError(query.error)} onRetry={query.refetch} /></main>;
  const row = query.data;
  return <main className="store-container dashboard-page"><nav className="breadcrumbs"><Link to="/seller/orders">Seller orders</Link><span>/</span><span>{row.id.slice(0, 8).toUpperCase()}</span></nav><div className="dashboard-top"><div><span className="eyebrow">Order fulfillment</span><h1>Order {row.orderId.slice(0, 8).toUpperCase()}</h1><p>{row.status} · {new Date(row.createdAt).toLocaleString()}</p></div></div><section className="chart-panel"><h2>Items</h2>{row.items?.map((item)=><div className="order-detail-item" key={item.id}><span><strong>{item.productName}</strong><small>Qty {item.quantity}</small></span><strong>Rs. {Number(item.lineTotal).toLocaleString("en-IN")}</strong></div>)}</section><section className="chart-panel"><h2>Delivery</h2><p>{row.order?.shippingName}</p><p>{row.order?.shippingStreet}, {row.order?.shippingCity}</p><p>{row.shippingCarrier || "Carrier pending"} · {row.trackingNumber || "Tracking number pending"}</p></section></main>;
}
