import { useQuery } from "@tanstack/react-query";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import api from "../lib/api";
import { LoadingState } from "../components/common/States";

export default function ProtectedRoute() {
  const location = useLocation();
  const session = useQuery({
    queryKey: ["session"],
    queryFn: async () => (await api.get("/auth/me")).data.user,
    retry: false,
  });

  if (session.isPending) return <LoadingState label="Checking your account" />;
  if (session.isError) {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }
  return <Outlet context={{ user: session.data }} />;
}
