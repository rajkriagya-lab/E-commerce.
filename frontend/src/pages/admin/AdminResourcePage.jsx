import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import api, { getApiError } from "../../lib/api";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/States";

const resources = {
  users: { title: "Users", endpoint: "/admin/users", collection: "users", columns: [["name", "Name"], ["email", "Email"], ["role", "Role"], ["status", "Status"]], detail: "/admin/users", detailField: "name" },
  sellers: { title: "Sellers", endpoint: "/admin/sellers", collection: "sellers", columns: [["storeName", "Store"], ["user.email", "Account"], ["status", "Status"]], detail: "/admin/sellers", detailField: "storeName" },
  products: { title: "Products", endpoint: "/admin/products", collection: "products", columns: [["name", "Product"], ["seller.storeName", "Seller"], ["price", "Price"], ["stock", "Stock"], ["status", "Status"]] },
  categories: { title: "Categories", endpoint: "/admin/categories", collection: "categories", columns: [["name", "Name"], ["slug", "Slug"], ["_count.products", "Products"], ["isActive", "Active"]] },
  orders: { title: "Orders", endpoint: "/admin/orders", collection: "orders", columns: [["id", "Order"], ["user.email", "Customer"], ["total", "Total"], ["status", "Status"], ["paymentStatus", "Payment"]], detail: "/admin/orders", detailField: "id" },
  payments: { title: "Payments", endpoint: "/admin/payments", collection: "payments", columns: [["order.id", "Order"], ["provider", "Provider"], ["amount", "Amount"], ["status", "Status"], ["providerReference", "Reference"]], detail: "/admin/payments", detailField: "order.id" },
  coupons: { title: "Coupons", endpoint: "/admin/coupons", collection: "coupons", columns: [["code", "Code"], ["discountType", "Type"], ["discountValue", "Discount"], ["isActive", "Active"]] },
  reviews: { title: "Reviews", endpoint: "/admin/reviews", collection: "reviews", columns: [["product.name", "Product"], ["user.name", "Customer"], ["rating", "Rating"], ["isApproved", "Visible"]] },
  payouts: { title: "Payouts", endpoint: "/admin/payouts", collection: "payouts", columns: [["seller.storeName", "Seller"], ["amount", "Amount"], ["bankName", "Bank"], ["status", "Status"]], detail: "/admin/payouts", detailField: "seller.storeName" },
};
const orderNext = { PENDING: ["CONFIRMED", "CANCELLED"], CONFIRMED: ["PROCESSING", "CANCELLED"], PROCESSING: ["SHIPPED", "CANCELLED"], SHIPPED: ["DELIVERED"], DELIVERED: [], CANCELLED: [], REFUNDED: [] };
const read = (row, path) => path.split(".").reduce((value, key) => value?.[key], row);
const display = (value) => value === null || value === undefined || value === "" ? "—" : typeof value === "boolean" ? (value ? "Yes" : "No") : typeof value === "number" || (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) ? `Rs. ${Number(value).toLocaleString("en-IN")}` : String(value);

export default function AdminResourcePage({ resource }) {
  const cfg = resources[resource];
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [newCode, setNewCode] = useState("");
  const list = useQuery({ queryKey: ["admin-resource", resource, page], queryFn: async () => (await api.get(cfg.endpoint, { params: { page } })).data });
  const refresh = () => client.invalidateQueries({ queryKey: ["admin-resource", resource] });
  const change = useMutation({
    mutationFn: ({ method, url, body }) => api({ method, url, data: body }),
    onSuccess: ({ data }) => { toast.success(data.message || "Saved"); refresh(); },
    onError: (error) => toast.error(getApiError(error)),
  });
  const create = useMutation({
    mutationFn: (body) => api.post(cfg.endpoint, body),
    onSuccess: ({ data }) => { toast.success(data.message || "Created"); setNewCode(""); refresh(); },
    onError: (error) => toast.error(getApiError(error)),
  });
  const run = (row, method, path, body) => change.mutate({ method, url: path(row), body });

  const renderActions = (row) => {
    const buttons = [];
    if (resource === "users" && row.status === "ACTIVE") buttons.push(<button key="suspend" className="text-button" onClick={() => run(row, "post", (item) => `/admin/users/${item.id}/suspend`)}>Suspend</button>);
    if (resource === "users" && row.status === "SUSPENDED") buttons.push(<button key="activate" className="text-button" onClick={() => run(row, "post", (item) => `/admin/users/${item.id}/activate`)}>Activate</button>);
    if (resource === "sellers" && row.status === "PENDING") {
      buttons.push(<button key="approve" className="text-button" onClick={() => run(row, "post", (item) => `/admin/sellers/${item.id}/approve`)}>Approve</button>);
      buttons.push(<button key="reject" className="text-button" onClick={() => { const reason = window.prompt("Reason for rejecting this seller application?"); if (reason?.trim()) run(row, "post", (item) => `/admin/sellers/${item.id}/reject`, { reason }); }}>Reject</button>);
    }
    if (resource === "products" && row.status === "PENDING") {
      buttons.push(<button key="approve" className="text-button" onClick={() => run(row, "post", (item) => `/admin/products/${item.id}/approve`)}>Approve</button>);
      buttons.push(<button key="reject" className="text-button" onClick={() => { const reason = window.prompt("Reason for rejecting this product?"); if (reason?.trim()) run(row, "post", (item) => `/admin/products/${item.id}/reject`, { reason }); }}>Reject</button>);
    }
    if (resource === "products" && row.status === "APPROVED") buttons.push(<button key="feature" className="text-button" onClick={() => run(row, row.isFeatured ? "delete" : "post", (item) => `/admin/products/${item.id}/feature`)}>{row.isFeatured ? "Unfeature" : "Feature"}</button>);
    if (resource === "categories") {
      buttons.push(<button key="toggle" className="text-button" onClick={() => run(row, "patch", (item) => `/admin/categories/${item.id}`, { isActive: !row.isActive })}>{row.isActive ? "Deactivate" : "Activate"}</button>);
      buttons.push(<button key="rename" className="text-button" onClick={() => { const name = window.prompt("Category name", row.name); if (name?.trim() && name.trim() !== row.name) run(row, "patch", (item) => `/admin/categories/${item.id}`, { name: name.trim() }); }}>Rename</button>);
      buttons.push(<button key="delete" className="text-button" onClick={() => { if (window.confirm(`Delete category “${row.name}”?`)) run(row, "delete", (item) => `/admin/categories/${item.id}`); }}>Delete</button>);
    }
    if (resource === "orders" && orderNext[row.status]?.length) buttons.push(<select key="status" aria-label={`Update order ${row.id} status`} value="" onChange={(event) => event.target.value && run(row, "patch", (item) => `/admin/orders/${item.id}/status`, { status: event.target.value })}><option value="">Update status…</option>{orderNext[row.status].map((status) => <option key={status} value={status}>{status}</option>)}</select>);
    if (resource === "payments" && row.provider !== "COD" && row.status === "PENDING") buttons.push(<button key="verify" className="text-button" onClick={() => run(row, "post", (item) => `/admin/payments/${item.id}/verify`, {})}>Verify with provider</button>);
    if (resource === "payments" && row.status === "REFUND_REQUESTED") {
      buttons.push(<button key="refund" className="text-button" onClick={() => { const refundReference = window.prompt("Enter the confirmed provider refund reference:"); if (refundReference?.trim() && window.confirm("Confirm the refund has already been sent by the payment provider?")) run(row, "post", (item) => `/admin/payments/${item.id}/refund`, { approve: true, transferConfirmed: true, refundReference: refundReference.trim() }); }}>Confirm refund</button>);
      buttons.push(<button key="deny-refund" className="text-button" onClick={() => { const reason = window.prompt("Reason for rejecting the refund request?"); if (reason?.trim()) run(row, "post", (item) => `/admin/payments/${item.id}/refund`, { approve: false, reason }); }}>Reject refund</button>);
    }
    if (resource === "coupons") {
      buttons.push(<button key="toggle" className="text-button" onClick={() => run(row, "patch", (item) => `/admin/coupons/${item.id}`, { isActive: !row.isActive })}>{row.isActive ? "Deactivate" : "Activate"}</button>);
      buttons.push(<button key="delete" className="text-button" onClick={() => { if (window.confirm(`Delete coupon ${row.code}?`)) run(row, "delete", (item) => `/admin/coupons/${item.id}`); }}>Delete</button>);
    }
    if (resource === "reviews") {
      buttons.push(<button key="visibility" className="text-button" onClick={() => run(row, "post", (item) => `/admin/reviews/${item.id}/${row.isApproved ? "hide" : "approve"}`)}>{row.isApproved ? "Hide" : "Approve"}</button>);
      buttons.push(<button key="delete" className="text-button" onClick={() => { if (window.confirm("Delete this review?")) run(row, "delete", (item) => `/admin/reviews/${item.id}`); }}>Delete</button>);
    }
    if (resource === "payouts") {
      if (row.status === "PENDING") {
        buttons.push(<button key="approve" className="text-button" onClick={() => run(row, "patch", (item) => `/admin/payouts/${item.id}/status`, { status: "APPROVED" })}>Approve</button>);
        buttons.push(<button key="reject" className="text-button" onClick={() => { const reason = window.prompt("Reason for rejecting this payout?"); if (reason?.trim()) run(row, "patch", (item) => `/admin/payouts/${item.id}/status`, { status: "REJECTED", reason }); }}>Reject</button>);
      }
      if (row.status === "APPROVED") buttons.push(<button key="processing" className="text-button" onClick={() => run(row, "patch", (item) => `/admin/payouts/${item.id}/status`, { status: "PROCESSING" })}>Mark processing</button>);
      if (row.status === "PROCESSING") buttons.push(<button key="complete" className="text-button" onClick={() => { const reference = window.prompt("Enter the bank transfer reference after completing the transfer:"); if (reference?.trim() && window.confirm("Confirm the bank transfer is complete?")) run(row, "patch", (item) => `/admin/payouts/${item.id}/status`, { status: "COMPLETED", transferConfirmed: true, transferReference: reference.trim() }); }}>Confirm transfer</button>);
    }
    return <div className="admin-row-actions">{buttons}</div>;
  };

  if (list.isPending) return <main className="store-container dashboard-page"><LoadingState label={`Loading ${cfg.title.toLowerCase()}`} /></main>;
  if (list.isError) return <main className="store-container dashboard-page"><ErrorState message={getApiError(list.error)} onRetry={list.refetch} /></main>;
  const rows = list.data[cfg.collection] || [];
  return (
    <main className="store-container dashboard-page">
      <div className="dashboard-top"><div><span className="eyebrow">Administration</span><h1>{cfg.title}</h1><p>Live records from the marketplace API.</p></div></div>
      {resource === "categories" && <form className="chart-panel address-form" onSubmit={(event) => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget)); if (!values.parentId) delete values.parentId; create.mutate(values); }}><h2>Add category</h2><label>Name<input name="name" minLength="2" required /></label><label>Parent category ID (optional)<input name="parentId" /></label><button className="button button-primary" disabled={create.isPending}>Create category</button></form>}
      {resource === "coupons" && <form className="chart-panel address-form" onSubmit={(event) => { event.preventDefault(); create.mutate(Object.fromEntries(new FormData(event.currentTarget))); }}><h2>Create coupon</h2><div className="form-grid"><label>Code<input name="code" minLength="3" value={newCode} onChange={(event) => setNewCode(event.target.value.toUpperCase())} required /></label><label>Discount type<select name="discountType"><option value="PERCENTAGE">Percentage</option><option value="FIXED">Fixed NPR</option></select></label><label>Discount value<input name="discountValue" type="number" min="0.01" step="0.01" required /></label><label>Minimum order<input name="minimumOrder" type="number" min="0" step="0.01" defaultValue="0" /></label><label>Per customer limit<input name="perUserLimit" type="number" min="1" defaultValue="1" /></label></div><button className="button button-primary" disabled={create.isPending}>Create coupon</button></form>}
      {rows.length ? <section className="chart-panel"><div className="responsive-table"><table><thead><tr>{cfg.columns.map(([, label]) => <th key={label}>{label}</th>)}<th>Actions</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}>{cfg.columns.map(([field]) => <td key={field}>{cfg.detail && field === cfg.detailField ? <Link to={`${cfg.detail}/${row.id}`}>{String(read(row, field) || "—").slice(0, 16)}</Link> : display(read(row, field))}</td>)}<td>{renderActions(row)}</td></tr>)}</tbody></table></div>{list.data.pagination?.pages > 1 && <div className="pagination"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {list.data.pagination.pages}</span><button disabled={page >= list.data.pagination.pages} onClick={() => setPage(page + 1)}>Next</button></div>}</section> : <EmptyState title={`No ${cfg.title.toLowerCase()} found`} message="Records will appear here when they are available." />}
    </main>
  );
}
