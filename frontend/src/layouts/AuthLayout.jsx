import { Link, Outlet } from "react-router-dom";

export default function AuthLayout() {
  return (
    <div className="auth-shell">
      <header className="auth-shell-header">
        <Link to="/" aria-label="Nexa Market home">Nexa<span>Market</span></Link>
      </header>
      <Outlet />
      <footer className="auth-shell-footer">© {new Date().getFullYear()} Nexa Market</footer>
    </div>
  );
}
