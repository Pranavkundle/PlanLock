import { Link, Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../AuthContext";

export function Layout() {
  const { user, ready, logout } = useAuth();
  if (!ready) return <div className="page muted">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/">
          <strong>PLANLOCK</strong>
          <span>scope · approval · evidence</span>
        </Link>
        <div className="nav-right">
          <Link to="/plans/new">New plan</Link>
          <span>
            {user.name} · {user.role}
          </span>
          <button className="btn" onClick={logout} type="button">
            Sign out
          </button>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
