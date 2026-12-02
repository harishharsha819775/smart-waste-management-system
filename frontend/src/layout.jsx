import { useState } from "react";
import {
  Activity,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Command,
  Leaf,
  LogOut,
  Menu,
  PackagePlus,
  Recycle,
  Shield,
  Sprout,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import { Brand, ErrorBanner, ThemeToggle } from "./components.jsx";

const baseItems = [
  { label: "Overview", to: "/app", icon: BarChart3, end: true },
  { label: "Waste log", to: "/app/waste", icon: PackagePlus },
  { label: "Pickups", to: "/app/collections", icon: Truck },
];
const insightItems = [
  { label: "Recycling analytics", to: "/app/analytics", icon: Activity },
  { label: "Environmental impact", to: "/app/impact", icon: Sprout },
];

export function AppLayout({ theme, onToggleTheme }) {
  const { user, signOut } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function logout() {
    try {
      await signOut();
      navigate("/login");
    } catch (err) {
      setError(err.message);
    }
  }

  const navClass = ({ isActive }) => `nav-link ${isActive ? "active" : ""}`;
  const closeMobile = () => setMobileOpen(false);

  return (
    <div className={`app-shell ${collapsed ? "sidebar-collapsed" : ""} ${mobileOpen ? "mobile-nav-open" : ""}`}>
      <aside className="sidebar">
        <div className="sidebar-brand"><Brand /></div>
        <div className="workspace-switch"><span className="workspace-avatar"><Leaf size={17} /></span><span className="workspace-copy"><strong>My workspace</strong><small>Personal account</small></span><ChevronRight size={15} /></div>
        <nav className="side-nav">
          <div className="nav-heading">WORKSPACE</div>
          {baseItems.map(({ label, to, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={navClass} onClick={closeMobile}><Icon size={18} /><span>{label}</span>{label === "Pickups" && <span className="nav-count">↗</span>}</NavLink>)}
          <div className="nav-heading nav-heading-spaced">INSIGHTS</div>
          {insightItems.map(({ label, to, icon: Icon }) => <NavLink key={to} to={to} className={navClass} onClick={closeMobile}><Icon size={18} /><span>{label}</span></NavLink>)}
          {user?.role === "admin" && <>
            <div className="nav-heading nav-heading-spaced">MANAGEMENT</div>
            <NavLink to="/app/admin" className={navClass} onClick={closeMobile}><Shield size={18} /><span>Admin console</span></NavLink>
          </>}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><div className="tip-icon"><Sprout size={18} /></div><strong>Small steps, real impact.</strong><p>Every kilogram tracked is a step toward a cleaner community.</p><NavLink to="/app/impact">See your impact <ChevronRight size={13} /></NavLink></div>
          <button className="nav-link" onClick={() => navigate("/app/profile")}><UserRound size={18} /><span>My profile</span></button>
          <button className="nav-link" onClick={logout}><LogOut size={18} /><span>Sign out</span></button>
          <div className="sidebar-profile"><div className="avatar">{(user?.name || "E").slice(0, 1).toUpperCase()}</div><div className="profile-name"><strong>{user?.name}</strong><span>{user?.email}</span></div><button className="profile-menu" onClick={() => navigate("/app/profile")} aria-label="Open profile"><Command size={16} /></button></div>
        </div>
        <button className="collapse-toggle" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>{collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}</button>
        <button className="mobile-close" onClick={closeMobile} aria-label="Close navigation"><X size={20} /></button>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
          <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>EcoTrack</strong></div>
          <div className="topbar-actions"><span className="live-indicator"><i /> All systems operational</span><ThemeToggle theme={theme} onToggle={onToggleTheme} compact /><button className="help-button" onClick={() => navigate("/app/profile")} title="Open account settings"><CircleHelp size={17} /></button><div className="avatar avatar-small">{(user?.name || "E").slice(0, 1).toUpperCase()}</div></div>
        </header>
        <main className="main-content"><ErrorBanner message={error} onDismiss={() => setError("")} /><Outlet /></main>
        <footer className="app-footer"><span>© {new Date().getFullYear()} EcoTrack</span><span>Better habits. Cleaner places.</span></footer>
      </div>
      {mobileOpen && <button className="mobile-scrim" onClick={closeMobile} aria-label="Close navigation" />}
    </div>
  );
}
