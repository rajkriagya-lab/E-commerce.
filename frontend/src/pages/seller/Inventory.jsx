import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import api, { getApiError } from "../../lib/api";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/States";

export default function Inventory() {
  const client = useQueryClient();
  const [edits, setEdits] = useState({});
  const inventory = useQuery({ queryKey: ["seller-inventory"], queryFn: async () => (await api.get("/sellers/inventory")).data.products || [] });
  const save = useMutation({ mutationFn: ({ id, values }) => api.patch(`/sellers/inventory/${id}`, values), onSuccess: ({ data }) => { toast.success(data.message); client.invalidateQueries({ queryKey: ["seller-inventory"] }); }, onError: (error) => toast.error(getApiError(error)) });
  if (inventory.isPending) return <main className="store-container dashboard-page"><LoadingState label="Loading inventory" /></main>;
  if (inventory.isError) return <main className="store-container dashboard-page"><ErrorState message={getApiError(inventory.error)} onRetry={inventory.refetch} /></main>;
  return <main className="store-container dashboard-page"><span className="eyebrow">Seller workspace</span><h1>Inventory</h1><p>Update stock with a reason so each adjustment is recorded.</p>{inventory.data.length ? <div className="responsive-table"><table><thead><tr><th>Product</th><th>SKU</th><th>Available</th><th>New stock</th><th>Reason</th><th /></tr></thead><tbody>{inventory.data.map((item) => <tr key={item.id}><td>{item.name}</td><td>{item.sku || "—"}</td><td>{item.stock}</td><td><input aria-label={`New stock for ${item.name}`} type="number" min="0" value={edits[item.id]?.stock ?? item.stock} onChange={(event) => setEdits({ ...edits, [item.id]: { ...edits[item.id], stock: event.target.value } })} /></td><td><input aria-label={`Reason for ${item.name}`} value={edits[item.id]?.reason || ""} onChange={(event) => setEdits({ ...edits, [item.id]: { ...edits[item.id], reason: event.target.value } })} placeholder="Restock, correction…" /></td><td><button className="button button-outline" disabled={save.isPending || !edits[item.id]?.reason?.trim()} onClick={() => save.mutate({ id: item.id, values: { stock: Number(edits[item.id].stock), reason: edits[item.id].reason } })}>Save</button></td></tr>)}</tbody></table></div> : <EmptyState title="No products to manage" message="Add a product to start tracking inventory." />}</main>;
}
