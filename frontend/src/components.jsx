import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleHelp,
  LoaderCircle,
  Moon,
  Sun,
} from "lucide-react";
import { Link } from "react-router-dom";
import { formatDate } from "./api.js";

export function Brand({ light = false }) {
  return (
    <Link className={`brand ${light ? "brand-light" : ""}`} to="/">
      <span className="brand-mark"><span /></span>
      <span>eco<span className="brand-heavy">track</span></span>
    </Link>
  );
}

export function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="page-header">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="page-header-action">{action}</div>}
    </div>
  );
}

export function StatCard({ label, value, unit, icon: Icon, tone = "green", change, footnote }) {
  return (
    <article className="stat-card card">
      <div className={`stat-icon ${tone}`}><Icon size={19} strokeWidth={1.8} /></div>
      {change && <span className="stat-change"><ArrowUpRight size={13} />{change}</span>}
      <div className="stat-value">{value}<span>{unit}</span></div>
      <div className="stat-label">{label}</div>
      {footnote && <div className="stat-footnote">{footnote}</div>}
    </article>
  );
}

export function Badge({ children, tone = "neutral" }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div className="alert alert-error" role="alert">
      <CircleHelp size={17} /> <span>{message}</span>
      {onDismiss && <button className="alert-close" onClick={onDismiss} aria-label="Dismiss">×</button>}
    </div>
  );
}

export function SuccessBanner({ message }) {
  if (!message) return null;
  return <div className="alert alert-success"><Check size={17} />{message}</div>;
}

export function Loading({ label = "Loading your workspace..." }) {
  return <div className="loading-state"><LoaderCircle className="spin" size={23} />{label}</div>;
}

export function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="empty-state">
      {Icon && <div className="empty-icon"><Icon size={23} /></div>}
      <h3>{title}</h3><p>{message}</p>{action}
    </div>
  );
}

export function ThemeToggle({ theme, onToggle, compact = false }) {
  const dark = theme === "dark";
  return (
    <button className={`theme-toggle ${compact ? "theme-toggle-compact" : ""}`} onClick={onToggle} title={`Switch to ${dark ? "light" : "dark"} mode`}>
      {dark ? <Sun size={17} /> : <Moon size={17} />}
      {!compact && <span>{dark ? "Light mode" : "Dark mode"}</span>}
    </button>
  );
}

export function SelectField({ label, value, onChange, children, required = false }) {
  return (
    <label className="field">
      <span>{label}{required && <i> *</i>}</span>
      <div className="select-wrap">
        <select value={value} onChange={onChange} required={required}>{children}</select>
        <ChevronDown size={16} aria-hidden="true" />
      </div>
    </label>
  );
}

export function Field({ label, type = "text", value, onChange, placeholder, required = false, min, max, minLength, maxLength, step, autoComplete, children }) {
  return (
    <label className="field">
      <span>{label}{required && <i> *</i>}</span>
      {children || <input type={type} value={value} onChange={onChange} placeholder={placeholder} required={required} min={min} max={max} minLength={minLength} maxLength={maxLength} step={step} autoComplete={autoComplete} />}
    </label>
  );
}

export function RecentActivity({ items }) {
  if (!items?.length) {
    return <EmptyState title="Your activity will show up here" message="Log your first waste record or book a pickup to get started." />;
  }
  return (
    <div className="activity-list">
      {items.map((item, index) => (
        <div className="activity-item" key={`${item.kind}-${item.title}-${item.happened_at}-${index}`}>
          <div className={`activity-dot ${item.kind === "pickup" ? "pickup" : "record"}`}>{item.kind === "pickup" ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}</div>
          <div className="activity-copy"><strong>{item.kind === "pickup" ? "Pickup request" : "Waste logged"} · {item.title}</strong><span>{item.detail} · {Number(item.amount).toLocaleString()} kg</span></div>
          <time>{formatDate(item.happened_at)}</time>
        </div>
      ))}
    </div>
  );
}
