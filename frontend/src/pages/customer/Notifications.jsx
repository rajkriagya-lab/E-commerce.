import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import api, { getApiError } from "../../lib/api";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/States";

export default function Notifications() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["notifications"], queryFn: async () => (await api.get("/notifications")).data });
  const refresh = () => client.invalidateQueries({ queryKey: ["notifications"] });
  const action = useMutation({
    mutationFn: ({ id, type }) => type === "all" ? api.patch("/notifications/read-all") : type === "read" ? api.patch(`/notifications/${id}/read`) : api.delete(`/notifications/${id}`),
    onSuccess: refresh,
    onError: (error) => toast.error(getApiError(error)),
  });
  if (query.isPending) return <main className="store-container customer-page"><LoadingState label="Loading notifications" /></main>;
  if (query.isError) return <main className="store-container customer-page"><ErrorState message={getApiError(query.error)} onRetry={query.refetch} /></main>;
  return (
    <main className="store-container customer-page">
      <div className="dashboard-top"><div><span className="eyebrow">Your account</span><h1>Notifications</h1><p>{query.data.unreadCount || 0} unread notifications</p></div><button className="button button-outline" onClick={() => action.mutate({ type: "all" })} disabled={!query.data.unreadCount || action.isPending}>Mark all read</button></div>
      {query.data.notifications.length ? <div className="notification-list">{query.data.notifications.map((item) => <article className="chart-panel" key={item.id}><div className="panel-heading"><h2>{item.title}</h2><time>{new Date(item.createdAt).toLocaleString()}</time></div><p>{item.message}</p><div className="notification-actions">{!item.readAt && <button className="text-button" onClick={() => action.mutate({ id: item.id, type: "read" })}>Mark read</button>}<button className="text-button" onClick={() => action.mutate({ id: item.id, type: "delete" })}>Delete</button></div></article>)}</div> : <EmptyState title="You're all caught up" message="New order and account updates will appear here." />}
    </main>
  );
}
