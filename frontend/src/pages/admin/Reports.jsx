import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api, { getApiError } from "../../lib/api";
import { ErrorState, LoadingState } from "../../components/common/States";
import { toast } from "sonner";

const types = ["sales", "revenue", "orders", "customers", "sellers", "products", "payments"];
export default function Reports() {
  const [filters, setFilters] = useState({ type: "sales", from: "", to: "" });
  const [active, setActive] = useState(filters);
  const report = useQuery({ queryKey: ["admin-report", active], queryFn: async () => (await api.get(`/admin/reports/${active.type}`, { params: { from: active.from || undefined, to: active.to || undefined } })).data.report });
  const download = async () => {
    try {
      const response = await api.get(`/admin/reports/${active.type}`, { params: { from: active.from || undefined, to: active.to || undefined, format: "csv" }, responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${active.type}-report.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) { toast.error(getApiError(error)); }
  };
  return <main className="store-container dashboard-page"><span className="eyebrow">Administration</span><h1>Reports</h1><form className="chart-panel form-grid" onSubmit={(event) => { event.preventDefault(); setActive(filters); }}><label>Report<select value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}>{types.map((type) => <option key={type} value={type}>{type[0].toUpperCase() + type.slice(1)}</option>)}</select></label><label>From<input type="date" value={filters.from} onChange={(event) => setFilters({ ...filters, from: event.target.value })} /></label><label>To<input type="date" value={filters.to} onChange={(event) => setFilters({ ...filters, to: event.target.value })} /></label><button className="button button-primary">Run report</button><button type="button" className="button button-outline" onClick={download}>Export CSV</button></form>{report.isPending ? <LoadingState label="Generating report" /> : report.isError ? <ErrorState message={getApiError(report.error)} onRetry={report.refetch} /> : <section className="chart-panel"><h2>{report.data.count} records</h2><div className="responsive-table"><table><thead><tr>{Object.keys(report.data.rows[0] || { id: "" }).filter((key) => key !== "items" && key !== "user" && key !== "seller" && key !== "_count").map((key) => <th key={key}>{key}</th>)}</tr></thead><tbody>{report.data.rows.map((row) => <tr key={row.id}>{Object.entries(row).filter(([key, value]) => key !== "items" && key !== "user" && key !== "seller" && key !== "_count" && (typeof value !== "object" || value === null)).map(([key, value]) => <td key={key}>{value === null ? "—" : String(value)}</td>)}</tr>)}</tbody></table></div></section>}</main>;
}
