import { useMemo } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { initials } from "../../lib/format";

const TITLES: Record<string, { title: string; sub: string }> = {
  "/admin": { title: "Overview", sub: "Platform health & key metrics" },
  "/admin/users": { title: "Users", sub: "Registered students, admins & study progress" },
  "/admin/products": { title: "Products", sub: "Subject catalogue & pricing" },
  "/admin/purchases": { title: "Purchases & Revenue", sub: "Orders and billing" },
  "/admin/notifications": { title: "Notifications", sub: "Compose, approve & publish" },
  "/admin/feedbacks": { title: "Feedbacks", sub: "What users are saying" },
};

const NAV = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/products", label: "Products" },
  { to: "/admin/purchases", label: "Purchases & Revenue" },
  { to: "/admin/notifications", label: "Notifications" },
  { to: "/admin/feedbacks", label: "Feedbacks" },
];

export default function AdminLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const heading = useMemo(() => TITLES[location.pathname] ?? TITLES["/admin"], [location.pathname]);

  return (
    <div className="app">
      <aside className="sidebar admin-side">
        <div className="brand">
          <div className="brand-mark">CA</div>
          <div className="brand-text">
            <span className="brand-name">Future CA</span>
            <span className="brand-sub">Admin Console</span>
          </div>
        </div>
        <nav className="admin-nav">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) => `admin-nav-item${isActive ? " active" : ""}`}
            >
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="admin-side-footer">
          <Link className="admin-side-link" to="/">← Back to app</Link>
          <div className="profile">
            <div className="profile-avatar">{initials(user?.name ?? "")}</div>
            <div className="profile-info">
              <span className="profile-name">{user?.name}</span>
              <span className="profile-email">{user?.email}</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-titles">
            <h1>{heading.title}</h1>
            <span className="topbar-sub">{heading.sub}</span>
          </div>
          <div className="topbar-right">
            <span className="admin-live">
              <span className="live-dot" />
              Live · MongoDB
            </span>
          </div>
        </header>
        <div className="content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
