import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import api, { getApiError } from "../../lib/api";
import { ErrorState, LoadingState } from "../../components/common/States";

const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
export default function Payouts() {
  const client = useQueryClient();
  const balance = useQuery({ queryKey: ["seller-payout-balance"], queryFn: async () => (await api.get("/sellers/payouts/balance")).data });
  const history = useQuery({ queryKey: ["seller-payouts"], queryFn: async () => (await api.get("/sellers/payouts")).data.payouts || [] });
  const request = useMutation({ mutationFn: (values) => api.post("/sellers/payouts", values), onSuccess: ({ data }) => { toast.success(data.message); client.invalidateQueries({ queryKey: ["seller-payout-balance"] }); client.invalidateQueries({ queryKey: ["seller-payouts"] }); }, onError: (error) => toast.error(getApiError(error)) });
  if (balance.isPending || history.isPending) return <main className="store-container dashboard-page"><LoadingState label="Loading payouts" /></main>;
  if (balance.isError || history.isError) return <main className="store-container dashboard-page"><ErrorState message={getApiError(balance.error || history.error)} onRetry={() => { balance.refetch(); history.refetch(); }} /></main>;
  return <main className="store-container dashboard-page"><span className="eyebrow">Seller workspace</span><h1>Payouts</h1><div className="stat-grid"><article className="stat-card"><span>Available balance</span><strong>{money(balance.data.availableBalance)}</strong></article></div><section className="chart-panel"><h2>Request a payout</h2><form className="address-form" onSubmit={(event) => { event.preventDefault(); request.mutate(Object.fromEntries(new FormData(event.currentTarget))); }}><div className="form-grid">{[["amount","Amount (NPR)","number"],["bankName","Bank name","text"],["accountName","Account holder","text"],["accountNumber","Bank account number","text"]].map(([name,label,type])=><label key={name}>{label}<input name={name} type={type} min={type === "number" ? "1" : undefined} required /></label>)}</div><button className="button button-primary" disabled={request.isPending || balance.data.availableBalance <= 0}>{request.isPending ? "Submitting…" : "Request payout"}</button></form></section><section className="chart-panel"><h2>Request history</h2>{history.data.length ? <div className="responsive-table"><table><thead><tr><th>Date</th><th>Amount</th><th>Status</th><th>Bank</th></tr></thead><tbody>{history.data.map((item)=><tr key={item.id}><td>{new Date(item.requestedAt).toLocaleDateString()}</td><td>{money(item.amount)}</td><td>{item.status}</td><td>{item.bankName}</td></tr>)}</tbody></table></div> : <p className="muted">No payout requests yet.</p>}</section></main>;
}
