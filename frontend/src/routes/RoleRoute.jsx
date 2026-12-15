import { Navigate, Outlet, useOutletContext } from "react-router-dom";

export default function RoleRoute({ roles }) {
  const { user } = useOutletContext();
  return roles.includes(user.role) ? <Outlet context={{ user }} /> : <Navigate to="/account" replace />;
}
