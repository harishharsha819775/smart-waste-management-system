import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleCheck,
  Compass,
  Leaf,
  LoaderCircle,
  LockKeyhole,
  Recycle,
  ShieldCheck,
  Sparkles,
  Sprout,
  Truck,
  Waves,
} from "lucide-react";
import {
  Navigate,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import { api, formatDate, formatKg, localDateInputValue, localMonthInputValue } from "./api.js";
import { useAuth } from "./auth.jsx";
import {
  Badge,
  Brand,
  EmptyState,
  ErrorBanner,
  Field,
  Loading,
  PageHeader,
  RecentActivity,
  SelectField,
  StatCard,
  SuccessBanner,
} from "./components.jsx";
import { AppLayout } from "./layout.jsx";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
);

const CATEGORY_COLORS = {
  Biodegradable: "#a6ce63",
  Recyclable: "#348b61",
  "Non-recyclable": "#a3adb2",
  Hazardous: "#e5aa4b",
};

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: "#1d3329",
      padding: 11,
      cornerRadius: 9,
      titleFont: { family: "DM Sans", size: 12, weight: "600" },
      bodyFont: { family: "DM Sans", size: 12 },
      callbacks: { label: (context) => ` ${context.parsed.y ?? context.parsed} kg` },
    },
  },
};

function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem("ecotrack-theme") || "light");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("ecotrack-theme", theme);
  }, [theme]);
  return [theme, () => setTheme((value) => value === "light" ? "dark" : "light")];
}

function Protected({ children, admin = false }) {
  const { user, loading, authError, refresh } = useAuth();
  if (loading) return <Loading />;
  if (authError) return <AuthUnavailable message={authError} onRetry={() => refresh().catch(() => {})} />;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== "admin") return <Navigate to="/app" replace />;
  return children;
}

function PublicOnly({ children }) {
  const { user, loading, authError, refresh } = useAuth();
  if (loading) return <Loading />;
  if (authError) return <AuthUnavailable message={authError} onRetry={() => refresh().catch(() => {})} />;
  return user ? <Navigate to="/app" replace /> : children;
}

function AuthUnavailable({ message, onRetry }) {
  return <div className="loading-state"><div><ErrorBanner message={`Could not check your EcoTrack session: ${message}`} /><button className="button button-outline" onClick={onRetry}>Retry connection</button></div></div>;
}

export default function App() {
  const [theme, toggleTheme] = useTheme();
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<PublicOnly><AuthPage mode="login" /></PublicOnly>} />
      <Route path="/register" element={<PublicOnly><AuthPage mode="register" /></PublicOnly>} />
      <Route path="/app" element={<Protected><AppLayout theme={theme} onToggleTheme={toggleTheme} /></Protected>}>
        <Route index element={<DashboardPage />} />
        <Route path="waste" element={<WastePage />} />
        <Route path="collections" element={<CollectionsPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="impact" element={<ImpactPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="admin" element={<Protected admin><AdminPage /></Protected>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function LandingPage() {
  const { user } = useAuth();
  return (
    <div className="landing">
      <header className="landing-nav">
        <Brand />
        <nav className="landing-links">
          <a href="#features">Platform</a><a href="#how-it-works">How it works</a><a href="#about">Our mission</a>
        </nav>
        <div className="landing-actions">
          {user ? <a className="button button-dark button-small" href="/app">Open dashboard <ArrowRight size={15} /></a> : <><a className="landing-login" href="/login">Log in</a><a className="button button-dark button-small" href="/register">Get started <ArrowRight size={15} /></a></>}
        </div>
      </header>
      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <div className="hero-kicker"><span className="kicker-spark"><Sparkles size={13} /></span> A clearer way to care for our planet</div>
            <h1>Transform waste into a <span>sustainable future.</span></h1>
            <p className="hero-subtitle">Track waste, simplify recycling, and build cleaner communities with intelligent waste management.</p>
            <div className="hero-actions"><a className="button button-green button-large" href={user ? "/app" : "/register"}>Get started <ArrowRight size={17} /></a><a className="button button-outline button-large" href="#features">Explore features <ChevronRight size={16} /></a></div>
            <div className="hero-proof"><div className="proof-avatars"><span>E</span><span>↗</span><span>+</span></div><p><strong>Your progress, made visible.</strong><br />A practical toolkit for more mindful habits.</p></div>
          </div>
          <div className="hero-visual">
            <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
            <div className="hero-blob"><svg viewBox="0 0 520 520" role="img" aria-label="Illustration of a green landscape and a recycling symbol">
              <defs><linearGradient id="hill" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#a9d77c" /><stop offset="1" stopColor="#4a9d69" /></linearGradient><linearGradient id="hill2" x1="0" x2="1"><stop stopColor="#d5e9a7" /><stop offset="1" stopColor="#a9ce71" /></linearGradient></defs>
              <circle cx="351" cy="111" r="44" fill="#f3cf75" opacity=".92" /><path d="M66 324 199 180l126 144" fill="#d9eab7" /><path d="m225 327 130-177 128 177" fill="#b5d787" /><path d="M0 322c80-55 151-38 221 3 65 39 134 26 299-55v250H0Z" fill="url(#hill)" /><path d="M0 386c108-73 177-29 244 9 78 46 153 23 276-18v143H0Z" fill="url(#hill2)" />
              <g transform="translate(192 228)"><circle cx="67" cy="69" r="70" fill="#fff" opacity=".88" /><path d="m63 26 25 3-10 14-9-5-8 13-16-9 10-16Zm44 44-12 22-8-15 8-7-8-14 16-9 11 19Zm-46 44-14-20 17 1 4 10 16 1-1 18-22-1Zm-34-18 3-25 13 11-5 9 12 11-11 13-12-11Z" fill="#27794d" /><path d="m67 9 9 17-17-1 8-16Zm57 52-17 10 2-17 15 7Zm-36 69-10-17 17 1-7 16Zm-62-44 17-10-2 17-15-7Z" fill="#27794d" /></g>
              <g fill="#398b5c"><path d="M81 299c-3-24 0-47 15-60 12 15 15 39 8 61-7-13-14-21-23-25Z" /><path d="M105 301c-1-25 7-44 25-53 7 19 3 42-11 60-2-15-7-26-14-32Z" /><path d="M429 281c-2-20 3-37 16-46 10 14 10 32 2 50-5-10-11-17-18-20Z" /></g>
              <g fill="#fff" opacity=".85"><circle cx="126" cy="124" r="3" /><circle cx="402" cy="198" r="4" /><circle cx="144" cy="189" r="2" /><circle cx="376" cy="82" r="3" /></g>
            </svg></div>
            <div className="floating-card floating-card-top"><div className="float-icon"><Recycle size={18} /></div><div><span>Waste diverted</span><strong>Every choice counts</strong></div><div className="float-check"><Check size={14} /></div></div>
            <div className="floating-card floating-card-bottom"><div className="float-spark"><Sprout size={19} /></div><div><span>Better habits</span><strong>One step at a time</strong></div><div className="mini-bars"><i /><i /><i /><i /><i /></div></div>
            <span className="decor-leaf decor-leaf-one"><Leaf size={29} /></span><span className="decor-leaf decor-leaf-two"><Leaf size={19} /></span>
          </div>
        </section>
        <section className="trust-strip" id="about"><span>BUILT FOR BETTER EVERYDAY DECISIONS</span><div><span><Leaf size={16} /> Thoughtful by design</span><span><ShieldCheck size={16} /> Your data, your impact</span><span><Compass size={16} /> Grounded in local action</span></div></section>
        <section className="feature-section" id="features">
          <div className="section-heading"><span className="eyebrow">THE ECO TRACK TOOLKIT</span><h2>Make sustainability part of your everyday.</h2><p>Simple, useful tools to make waste visible, manageable, and easier to improve.</p></div>
          <div className="feature-grid">
            <FeatureCard icon={Recycle} number="01" title="Know what goes where" text="Classify everyday waste with practical guidance for recycling, composting, and safe disposal." />
            <FeatureCard icon={Truck} number="02" title="Make collection simple" text="Request a pickup, choose a convenient day, and follow each request through to collection." />
            <FeatureCard icon={BarChart3Icon} number="03" title="See the bigger picture" text="Turn your own recorded activity into clear trends, recycling insights, and progress you can act on." />
          </div>
        </section>
        <section className="how-section" id="how-it-works">
          <div className="how-illustration"><div className="how-card"><div className="how-card-head"><span className="how-logo"><Leaf size={16} /></span><span>YOUR ECO SNAPSHOT</span><span className="online-dot" /></div><div className="how-score"><span>Waste tracked</span><strong>Start with one item.</strong></div><div className="how-track"><i /></div><div className="how-card-foot"><span>Log a record</span><span>Build your baseline <ArrowUpRight size={13} /></span></div></div><div className="how-leaf"><Sprout size={100} strokeWidth={1} /></div></div>
          <div className="how-copy"><span className="eyebrow">HOW ECOTRACK WORKS</span><h2>From small actions to meaningful insight.</h2><p>Getting started is refreshingly simple. Your dashboard grows with every record and request you add.</p><div className="steps"><Step number="01" title="Create your account" text="Set up your personal or household workspace in minutes." /><Step number="02" title="Log and request" text="Record what you sort, or book a pickup when you need one." /><Step number="03" title="Learn and improve" text="Use your own trends to spot progress and find your next step." /></div><a className="text-link" href="/register">Start your sustainability journey <ArrowRight size={15} /></a></div>
        </section>
        <section className="mission-band"><div className="mission-icon"><Waves size={22} /></div><div><span>BETTER SYSTEMS START WITH BETTER VISIBILITY</span><h2>Progress, not perfection.</h2><p>EcoTrack gives you an honest picture of the waste you record—without inflated impact claims or one-size-fits-all answers.</p></div><a className="button button-white" href="/register">Build your baseline <ArrowRight size={15} /></a></section>
      </main>
      <footer className="landing-footer"><Brand /><p>Making everyday waste easier to understand.</p><div className="footer-links"><a href="#features">Platform</a><a href="#how-it-works">How it works</a><a href="/login">Log in</a><a href="/register">Get started</a></div><span className="footer-copy">© {new Date().getFullYear()} EcoTrack · Built for a more thoughtful future</span></footer>
    </div>
  );
}

function BarChartIcon({ size = 22 }) {
  return <BarChart3Icon size={size} />;
}

function BarChart3Icon({ size = 22 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3v18h18" /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" /></svg>;
}

function FeatureCard({ icon: Icon, number, title, text }) {
  return <article className="feature-card"><div className="feature-card-top"><span className="feature-icon"><Icon size={21} /></span><span>{number}</span></div><h3>{title}</h3><p>{text}</p><div className="feature-arrow"><ArrowUpRight size={16} /></div></article>;
}

function Step({ number, title, text }) {
  return <div className="step"><span>{number}</span><div><strong>{title}</strong><p>{text}</p></div></div>;
}

function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", organization: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isRegister) await signUp(form);
      else await signIn({ email: form.email, password: form.password });
      navigate("/app", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <aside className="auth-aside"><div className="auth-aside-inner"><Brand light /><div className="auth-message"><div className="auth-mark"><Sprout size={23} /></div><span>EVERY BETTER HABIT STARTS SOMEWHERE</span><h2>Make your next step a more thoughtful one.</h2><p>Build a clearer picture of your waste and make small, meaningful changes over time.</p><div className="auth-aside-line" /><div className="auth-note"><CircleCheck size={16} /> A personal workspace that grows with you</div></div><div className="auth-aside-foot">© {new Date().getFullYear()} EcoTrack</div></div></aside>
      <main className="auth-main"><a className="auth-back" href="/">← Back to home</a><div className="auth-form-wrap">
        <div className="auth-mobile-brand"><Brand /></div><span className="eyebrow">{isRegister ? "A FRESH START" : "WELCOME BACK"}</span><h1>{isRegister ? "Create your account" : "Welcome back"}</h1><p className="auth-subtitle">{isRegister ? "Start tracking your sustainability journey." : "Sign in to pick up where you left off."}</p>
        <ErrorBanner message={error} />
        <form className="auth-form" onSubmit={submit}>
          {isRegister && <Field label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Alex Green" required maxLength={100} autoComplete="name" />}
          {isRegister && <Field label="Household or organization (optional)" value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} placeholder="Your household name" maxLength={120} autoComplete="organization" />}
          <Field label="Email address" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" required maxLength={254} autoComplete="email" />
          <Field label="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={isRegister ? "At least 10 characters" : "Enter your password"} required minLength={isRegister ? 10 : undefined} maxLength={256} autoComplete={isRegister ? "new-password" : "current-password"} />
          {isRegister && <div className="form-hint"><LockKeyhole size={14} /> Passwords are securely hashed before they are stored.</div>}
          <button className="button button-green auth-submit" type="submit" disabled={busy}>{busy ? <LoaderCircle size={17} className="spin" /> : <>{isRegister ? "Create account" : "Sign in"} <ArrowRight size={16} /></>}</button>
        </form>
        <div className="auth-switch">{isRegister ? "Already have an account?" : "New to EcoTrack?"} <a href={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</a></div>
        {!isRegister && <div className="auth-privacy"><ShieldCheck size={15} /> Your account and activity stay private to you.</div>}
      </div></main>
    </div>
  );
}

function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([api("/dashboard"), api("/analytics")])
      .then(([dashboard, insights]) => { setData(dashboard); setAnalytics(insights); })
      .catch((err) => setError(err.message));
  }, []);
  if (!data || !analytics) return <><ErrorBanner message={error} />{!error && <Loading />}</>;
  const monthly = trailingMonths(data.monthly, 6);
  const totalByCategory = analytics.category_totals.filter((item) => item.quantity > 0);
  return <>
    <PageHeader eyebrow="YOUR SUSTAINABILITY AT A GLANCE" title={`Welcome back, ${user.name.split(" ")[0]}`} description="Your activity, organized into one clearer picture." action={<a href="/app/waste" className="button button-green"><span>+</span> Log waste</a>} />
    <div className="welcome-strip"><div className="welcome-icon"><Sprout size={20} /></div><div><strong>Every record is a useful starting point.</strong><span>EcoTrack only shows activity you’ve added to your workspace.</span></div><a href="/app/analytics">Explore your insights <ArrowRight size={14} /></a></div>
    <div className="stats-grid">
      <StatCard label="Total waste recorded" value={formatKg(data.stats.total_kg)} icon={Waves} tone="green" footnote="Across all categories" />
      <StatCard label="Recycled share" value={`${data.stats.recyclable_percent}%`} icon={Recycle} tone="lime" footnote={`${formatKg(data.stats.recyclable_kg)} recorded as recyclable`} />
      <StatCard label="Organic waste" value={formatKg(data.stats.biodegradable_kg)} icon={Sprout} tone="sage" footnote="Biodegradable items logged" />
      <StatCard label="Open pickup requests" value={data.stats.pending_pickups} icon={Truck} tone="amber" footnote="Pending or scheduled" />
    </div>
    <div className="dashboard-grid">
      <section className="card panel chart-panel"><div className="panel-heading"><div><h2>Waste over time</h2><p>A monthly view of your recorded waste</p></div><span className="chart-period">Last 6 months <ChevronRight size={14} /></span></div>
        <div className="chart-area"><Line data={{ labels: monthly.labels, datasets: [{ label: "Waste recorded", data: monthly.values, borderColor: "#438961", backgroundColor: "rgba(91, 158, 103, .10)", borderWidth: 2.5, pointRadius: 3, pointHoverRadius: 5, pointBackgroundColor: "#fff", pointBorderColor: "#438961", pointBorderWidth: 2, tension: 0.38, fill: true }] }} options={{ ...chartOptions, scales: { x: { grid: { display: false }, border: { display: false }, ticks: { color: "#909c95", font: { family: "DM Sans", size: 11 } } }, y: { beginAtZero: true, border: { display: false, dash: [3, 5] }, grid: { color: "rgba(139, 151, 143, .16)" }, ticks: { color: "#909c95", font: { family: "DM Sans", size: 11 }, callback: (v) => `${v} kg` } } } }} /></div>
      </section>
      <section className="card panel category-panel"><div className="panel-heading"><div><h2>Waste composition</h2><p>Your recorded categories</p></div><a className="panel-link" href="/app/analytics"><ArrowUpRight size={16} /></a></div>
        {totalByCategory.length ? <><div className="donut-wrap"><Doughnut data={{ labels: totalByCategory.map((item) => item.category), datasets: [{ data: totalByCategory.map((item) => item.quantity), backgroundColor: totalByCategory.map((item) => CATEGORY_COLORS[item.category]), borderWidth: 0, hoverOffset: 4, spacing: 3, borderRadius: 4 }] }} options={{ ...chartOptions, cutout: "76%", plugins: { ...chartOptions.plugins, tooltip: { ...chartOptions.plugins.tooltip, callbacks: { label: (context) => ` ${context.label}: ${context.parsed} kg` } } } }} /><div className="donut-center"><strong>{formatKg(data.stats.total_kg)}</strong><span>total logged</span></div></div><div className="legend-list">{totalByCategory.map((item) => <div key={item.category}><i style={{ backgroundColor: CATEGORY_COLORS[item.category] }} /><span>{item.category}</span><strong>{formatKg(item.quantity)}</strong></div>)}</div></> : <EmptyState icon={Recycle} title="Nothing categorized yet" message="Record a waste item to see your breakdown." action={<a className="text-link" href="/app/waste">Log an item <ArrowRight size={14} /></a>} />}
      </section>
    </div>
    <div className="dashboard-grid dashboard-bottom">
      <section className="card panel activity-panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Your latest records and collection requests</p></div><a className="text-link" href="/app/collections">View pickups <ArrowRight size={14} /></a></div><RecentActivity items={data.recent_activity} /></section>
      <section className="card panel quick-panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Pick up where you left off</p></div></div><a href="/app/waste" className="quick-action"><span className="quick-icon"><PackagePlusIcon /></span><span><strong>Log a waste item</strong><small>Classify and record materials</small></span><ChevronRight size={17} /></a><a href="/app/collections" className="quick-action"><span className="quick-icon amber"><Truck size={18} /></span><span><strong>Request a pickup</strong><small>Choose a collection date</small></span><ChevronRight size={17} /></a><a href="/app/impact" className="quick-action"><span className="quick-icon lime"><Sprout size={18} /></span><span><strong>See your impact</strong><small>Understand your estimates</small></span><ChevronRight size={17} /></a></section>
    </div>
  </>;
}

function PackagePlusIcon() {
  return <span className="package-plus"><span>+</span></span>;
}

function trailingMonths(rows, count) {
  const lookup = new Map(rows.map((item) => [item.month, item.total]));
  const labels = [];
  const values = [];
  const today = new Date();
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(today.getFullYear(), today.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    labels.push(date.toLocaleString(undefined, { month: "short" }));
    values.push(lookup.get(key) || 0);
  }
  return { labels, values };
}

function WastePage() {
  const [records, setRecords] = useState(null);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ item: "", category: "Biodegradable", quantity: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("All categories");

  async function load() {
    const [recordData, categoryData] = await Promise.all([api("/records"), api("/categories")]);
    setRecords(recordData.records);
    setCategories(categoryData.categories);
    setForm((current) => categoryData.categories.some((category) => category.name === current.category)
      ? current
      : { ...current, category: categoryData.categories[0]?.name || "" });
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError(""); setSuccess("");
    try {
      await api("/records", { method: "POST", body: JSON.stringify({ ...form, quantity: Number(form.quantity) }) });
      setForm({ item: "", category: "Biodegradable", quantity: "" });
      setSuccess("Waste record added. Your dashboard has been updated.");
      await load();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  const selected = categories.find((category) => category.name === form.category);
  const filtered = (records || []).filter((record) => filter === "All categories" || record.category === filter);
  if (!records) return <><ErrorBanner message={error} />{!error && <Loading />}</>;
  return <>
    <PageHeader eyebrow="CLASSIFY & RECORD" title="Waste log" description="Capture what you generate and get practical guidance for what to do next." />
    <div className="waste-layout">
      <section className="card form-panel"><div className="form-panel-title"><div className="panel-icon"><PackagePlusIcon /></div><div><h2>Record an item</h2><p>Add a waste item to your personal activity.</p></div></div>
        <ErrorBanner message={error} /><SuccessBanner message={success} />
        <form className="stack-form" onSubmit={submit}>
          <Field label="Waste item" value={form.item} onChange={(e) => setForm({ ...form, item: e.target.value })} placeholder="e.g. Glass bottles, food scraps" required maxLength={120} />
          <SelectField label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required>{categories.map((category) => <option key={category.name}>{category.name}</option>)}</SelectField>
          <Field label="Quantity" type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} placeholder="0.0" required min="0.01" max="1000000" step="0.01"><div className="input-unit"><input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} placeholder="0.0" required min="0.01" max="1000000" step="0.01" /><span>kg</span></div></Field>
          {selected && <div className={`recommendation recommendation-${selected.tone}`}><div className="recommendation-title"><Sparkles size={15} /> Smart sorting tip</div><p>{selected.recommendation}</p><small>{selected.examples}</small></div>}
          <button className="button button-green button-full" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : <>Add waste record <ArrowRight size={16} /></>}</button>
        </form>
      </section>
      <section className="card panel records-panel"><div className="panel-heading"><div><h2>Your records</h2><p>{records.length} {records.length === 1 ? "item" : "items"} recorded by you</p></div><div className="table-filter"><select value={filter} onChange={(e) => setFilter(e.target.value)}><option>All categories</option>{categories.map((category) => <option key={category.name}>{category.name}</option>)}</select></div></div>
        {filtered.length ? <div className="records-table-wrap"><table className="data-table"><thead><tr><th>Waste item</th><th>Category</th><th>Quantity</th><th>Date recorded</th></tr></thead><tbody>{filtered.map((record) => <tr key={record.id}><td><strong>{record.item}</strong><span className="mobile-date">{formatDate(record.created_at, { month: "short", day: "numeric", year: "numeric" })}</span></td><td><Badge tone={categoryTone(record.category)}>{record.category}</Badge></td><td>{formatKg(record.quantity)}</td><td className="muted-cell">{formatDate(record.created_at, { month: "short", day: "numeric", year: "numeric" })}</td></tr>)}</tbody></table></div> : <EmptyState icon={Recycle} title={records.length ? "No records in this category" : "Your log is ready"} message={records.length ? "Try changing the category filter." : "Add your first item using the form to get started."} />}
      </section>
    </div>
    <section className="category-guide"><div className="section-heading left-heading"><span className="eyebrow">A QUICK SORTING GUIDE</span><h2>Waste, sorted with more clarity.</h2></div><div className="category-grid">{categories.map((category) => <article className={`category-guide-card ${category.tone}`} key={category.name}><div className="category-guide-top"><CategoryIcon name={category.name} /><span>{category.name}</span></div><p>{category.description}</p><div><strong>Examples</strong><span>{category.examples}</span></div></article>)}</div></section>
  </>;
}

function CategoryIcon({ name }) {
  if (name === "Biodegradable") return <Sprout size={19} />;
  if (name === "Recyclable") return <Recycle size={19} />;
  if (name === "Hazardous") return <ShieldCheck size={19} />;
  return <Waves size={19} />;
}

function categoryTone(category) {
  return { Recyclable: "green", Biodegradable: "lime", Hazardous: "amber", "Non-recyclable": "neutral" }[category] || "neutral";
}

function CollectionsPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState(null);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ item: "", category: "Recyclable", quantity: "", pickup_date: "", notes: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const [items, categoryData] = await Promise.all([api("/requests"), api("/categories")]);
    setRequests(items.requests);
    setCategories(categoryData.categories);
    setForm((current) => categoryData.categories.some((category) => category.name === current.category)
      ? current
      : { ...current, category: categoryData.categories[0]?.name || "" });
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(""); setSuccess("");
    try {
      await api("/requests", { method: "POST", body: JSON.stringify({ ...form, quantity: Number(form.quantity) }) });
      setForm({ item: "", category: "Recyclable", quantity: "", pickup_date: "", notes: "" });
      setSuccess("Pickup request submitted. You can follow its status below.");
      await load();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  if (!requests) return <><ErrorBanner message={error} />{!error && <Loading />}</>;
  return <>
    <PageHeader eyebrow="COLLECTION MANAGEMENT" title={user.role === "admin" ? "Pickup requests" : "Collection requests"} description="Request a collection and keep track of every pickup in one place." />
    <div className="collections-layout">
      {user.role !== "admin" && <section className="card form-panel request-form-panel"><div className="form-panel-title"><div className="panel-icon amber-icon"><Truck size={19} /></div><div><h2>Schedule a pickup</h2><p>Tell us what needs collecting and choose a date.</p></div></div><ErrorBanner message={error} /><SuccessBanner message={success} /><form className="stack-form" onSubmit={submit}>
        <Field label="Waste item" value={form.item} onChange={(e) => setForm({ ...form, item: e.target.value })} placeholder="e.g. Cardboard boxes" required maxLength={120} />
        <SelectField label="Waste category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required>{categories.map((category) => <option key={category.name}>{category.name}</option>)}</SelectField>
        <Field label="Estimated quantity" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required><div className="input-unit"><input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} placeholder="0.0" required min="0.01" max="1000000" step="0.01" /><span>kg</span></div></Field>
        <Field label="Preferred pickup date" type="date" value={form.pickup_date} onChange={(e) => setForm({ ...form, pickup_date: e.target.value })} min={localDateInputValue()} required />
        <Field label="Collection notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Access instructions, preferred time..." maxLength={500} />
        <button className="button button-green button-full" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : <>Submit pickup request <ArrowRight size={16} /></>}</button>
      </form></section>}
      <section className="card panel requests-panel"><div className="panel-heading"><div><h2>{user.role === "admin" ? "All collection requests" : "Your collection history"}</h2><p>{requests.length} {requests.length === 1 ? "request" : "requests"} {user.role === "admin" ? "across all users" : "from your workspace"}</p></div><div className="request-state-key"><span><i className="status-dot pending" /> Pending</span><span><i className="status-dot collected" /> Collected</span></div></div>
        {requests.length ? <div className="request-list">{requests.map((item) => <RequestCard key={item.id} item={item} showUser={user.role === "admin"} />)}</div> : <EmptyState icon={Truck} title="No pickup requests yet" message={user.role === "admin" ? "New collection requests will appear here." : "Book your first pickup to keep collection plans organized."} />}
      </section>
    </div>
  </>;
}

function RequestCard({ item, showUser = false, onStatusChange }) {
  const canEdit = Boolean(onStatusChange);
  return <article className="request-card"><div className="request-card-icon"><CategoryIcon name={item.category} /></div><div className="request-card-main"><div className="request-title-row"><strong>{item.item}</strong><Badge tone={statusTone(item.status)}>{item.status}</Badge></div><div className="request-meta"><span>{item.category}</span><i />{formatKg(item.quantity)}<i /><span>Pickup {formatDate(item.pickup_date, { month: "short", day: "numeric", year: "numeric" })}</span></div>{showUser && <div className="request-user">Requested by {item.user_name}</div>}{item.notes && <p className="request-note">{item.notes}</p>}</div>{canEdit && <div className="request-admin-action"><label className="sr-only" htmlFor={`status-${item.id}`}>Update status for {item.item}</label><select id={`status-${item.id}`} value={item.status} onChange={(event) => onStatusChange(item.id, event.target.value)}><option>Pending</option><option>Scheduled</option><option>Collected</option><option>Cancelled</option></select></div>}</article>;
}

function statusTone(status) {
  return { Pending: "amber", Scheduled: "blue", Collected: "green", Cancelled: "neutral" }[status] || "neutral";
}

function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [period, setPeriod] = useState(6);
  const [exportMonth, setExportMonth] = useState(localMonthInputValue());
  const [error, setError] = useState("");
  useEffect(() => { api("/analytics").then(setData).catch((err) => setError(err.message)); }, []);
  const aggregate = data ? aggregateMonthly(data.monthly, period) : null;
  const categories = data?.category_totals.filter((item) => item.quantity > 0) || [];
  if (!data) return <><ErrorBanner message={error} />{!error && <Loading />}</>;
  return <>
    <PageHeader eyebrow="DATA THAT HELPS YOU IMPROVE" title="Recycling analytics" description="See what you’ve recorded, spot patterns, and export your actual activity." action={<div className="analytics-export"><label><span className="sr-only">Report month</span><input aria-label="Report month" type="month" value={exportMonth} onChange={(event) => setExportMonth(event.target.value)} /></label><a className="button button-outline" href={`/api/export/monthly.csv?month=${encodeURIComponent(exportMonth)}`}><DownloadIcon /> Export report</a></div>} />
    <div className="analytics-kpis"><div className="analytics-kpi"><span>Total tracked</span><strong>{formatKg(data.total_kg)}</strong><small>Across the selected date range</small></div><div className="analytics-kpi"><span>Recorded as recyclable</span><strong>{formatKg(data.recyclable_kg)}</strong><small>Based on your waste log</small></div><div className="analytics-kpi"><span>Recycling share</span><strong>{data.recycling_percent}%</strong><small>Of your recorded waste</small></div></div>
    <div className="analytics-grid"><section className="card panel analytics-main-chart"><div className="panel-heading"><div><h2>Monthly activity</h2><p>Waste recorded by month, in kilograms</p></div><div className="table-filter"><select value={period} onChange={(event) => setPeriod(Number(event.target.value))}><option value={6}>Last 6 months</option><option value={12}>Last 12 months</option></select></div></div><div className="chart-area tall-chart"><Bar data={{ labels: aggregate.labels, datasets: [{ label: "Total waste", data: aggregate.total, backgroundColor: "#b8d7a1", borderRadius: 6, maxBarThickness: 30 }, { label: "Recyclable", data: aggregate.values, backgroundColor: "#438961", borderRadius: 6, maxBarThickness: 30 }] }} options={{ ...chartOptions, plugins: { ...chartOptions.plugins, legend: { display: true, position: "bottom", labels: { usePointStyle: true, boxWidth: 7, boxHeight: 7, padding: 20, color: "#7f8a83", font: { family: "DM Sans", size: 11 } } } }, scales: { x: { grid: { display: false }, border: { display: false }, ticks: { color: "#909c95" } }, y: { beginAtZero: true, border: { display: false, dash: [3, 5] }, grid: { color: "rgba(139, 151, 143, .16)" }, ticks: { color: "#909c95", callback: (v) => `${v} kg` } } } }} /></div></section>
      <section className="card panel analytics-breakdown"><div className="panel-heading"><div><h2>Category breakdown</h2><p>Recorded quantity by material type</p></div></div>{categories.length ? <><div className="donut-wrap analytics-donut"><Doughnut data={{ labels: categories.map((item) => item.category), datasets: [{ data: categories.map((item) => item.quantity), backgroundColor: categories.map((item) => CATEGORY_COLORS[item.category]), borderWidth: 0, spacing: 3, borderRadius: 4 }] }} options={{ ...chartOptions, cutout: "72%" }} /><div className="donut-center"><strong>{formatKg(data.total_kg)}</strong><span>recorded</span></div></div><div className="legend-list">{data.category_totals.map((item) => <div key={item.category}><i style={{ backgroundColor: CATEGORY_COLORS[item.category] }} /><span>{item.category}</span><strong>{formatKg(item.quantity)}</strong></div>)}</div></> : <EmptyState title="No data to chart yet" message="Log waste items to see your category breakdown." />}</section></div>
    <div className="insight-note"><div><Sparkles size={18} /></div><p><strong>Your insights are based only on what you log.</strong> No demo activity or estimated records are included in these charts.</p></div>
  </>;
}

function DownloadIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" /><path d="M12 15V3" /></svg>;
}

function aggregateMonthly(rows, period) {
  const totals = new Map();
  for (const row of rows) {
    const item = totals.get(row.month) || { total: 0, recyclable: 0 };
    item.total += Number(row.quantity);
    if (row.category === "Recyclable") item.recyclable += Number(row.quantity);
    totals.set(row.month, item);
  }
  const today = new Date();
  const labels = [];
  const values = [];
  const recyclables = [];
  for (let offset = period - 1; offset >= 0; offset -= 1) {
    const date = new Date(today.getFullYear(), today.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    labels.push(date.toLocaleString(undefined, { month: "short" }));
    const entry = totals.get(key) || { total: 0, recyclable: 0 };
    values.push(entry.total);
    recyclables.push(entry.recyclable);
  }
  return { values: recyclables, total: values, labels };
}

function ImpactPage() {
  const [impact, setImpact] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { api("/impact").then(setImpact).catch((err) => setError(err.message)); }, []);
  if (!impact) return <><ErrorBanner message={error} />{!error && <Loading />}</>;
  const progress = Math.min(impact.goal_percent, 100);
  return <>
    <PageHeader eyebrow="YOUR PERSONAL CONTRIBUTION" title="Environmental impact" description="A transparent look at the recyclable material you’ve recorded and what it could mean." />
    <section className="impact-hero card"><div className="impact-hero-copy"><span className="impact-label"><Sprout size={15} /> YOUR TRACKED CONTRIBUTION</span><h2>Small actions.<br /><span>Measurable progress.</span></h2><p>Your impact view starts with the recyclable material in your EcoTrack log. Estimates are illustrative—not a certified carbon accounting.</p><a className="button button-white" href="/app/waste">Log more waste <ArrowRight size={15} /></a></div><div className="impact-visual"><div className="impact-sun" /><div className="impact-circle"><div className="impact-circle-inner"><Sprout size={38} /><strong>{formatKg(impact.recyclable_kg)}</strong><span>recyclable logged</span></div></div><div className="impact-leaf impact-leaf-a"><Leaf size={31} /></div><div className="impact-leaf impact-leaf-b"><Leaf size={21} /></div></div></section>
    <div className="impact-stats-grid"><div className="card impact-stat"><span className="impact-stat-icon"><Recycle size={19} /></span><span className="impact-stat-label">Recyclable material logged</span><strong>{formatKg(impact.recyclable_kg)}</strong><small>Based on records you have added</small></div><div className="card impact-stat"><span className="impact-stat-icon leaf-impact"><Leaf size={19} /></span><span className="impact-stat-label">Illustrative emissions avoided</span><strong>{formatKg(impact.estimated_co2_kg)} <i>CO₂e</i></strong><small>Estimated from recorded recyclables</small></div></div>
    <section className="card goal-panel"><div className="goal-head"><div><span className="eyebrow">A PERSONAL MILESTONE</span><h2>Your first 100 kg recyclable goal</h2><p>A simple benchmark to help build a consistent habit—not a community comparison.</p></div><div className="goal-amount"><strong>{formatKg(impact.recyclable_kg)}</strong><span>of {impact.goal_kg} kg</span></div></div><div className="goal-track"><i style={{ width: `${progress}%` }} /></div><div className="goal-footer"><span>{progress >= 100 ? "Milestone reached — keep going!" : `${progress}% of your personal milestone`}</span><span>{formatKg(Math.max(impact.goal_kg - impact.recyclable_kg, 0))} to go</span></div></section>
    <section className="assumptions-panel"><div className="assumption-icon"><CircleHelpIcon /></div><div><strong>About this estimate</strong><p>{impact.assumption}</p><small>Estimates are for educational context only, use a simplified factor, and are not a substitute for a lifecycle assessment.</small></div></section>
  </>;
}

function CircleHelpIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" /><path d="M12 17h.01" /></svg>;
}

function ProfilePage() {
  const { user, refresh } = useAuth();
  const [form, setForm] = useState({ name: user.name, organization: user.organization || "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(""); setSuccess("");
    try {
      await api("/auth/profile", { method: "PATCH", body: JSON.stringify(form) });
      await refresh();
      setSuccess("Your profile has been updated.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <>
    <PageHeader eyebrow="ACCOUNT SETTINGS" title="Your profile" description="Manage the details associated with your EcoTrack workspace." />
    <div className="profile-layout"><section className="card profile-card"><div className="profile-card-cover"><div className="profile-avatar-large">{user.name.slice(0, 1).toUpperCase()}</div></div><div className="profile-identity"><h2>{user.name}</h2><p>{user.email}</p><Badge tone={user.role === "admin" ? "blue" : "green"}>{user.role === "admin" ? "Administrator" : "Personal account"}</Badge></div><div className="profile-meta"><span>Member since</span><strong>{formatDate(user.created_at, { month: "long", year: "numeric" })}</strong></div></section>
      <section className="card form-panel profile-form-panel"><div className="form-panel-title"><div><h2>Personal details</h2><p>Update your name and workspace information.</p></div></div><ErrorBanner message={error} /><SuccessBanner message={success} /><form className="stack-form" onSubmit={submit}><Field label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={100} /><Field label="Email address" value={user.email} onChange={() => {}} required><input type="email" value={user.email} readOnly aria-readonly="true" /></Field><Field label="Household or organization" value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} placeholder="Optional" maxLength={120} /><div className="profile-info"><LockKeyhole size={16} /><span>Email addresses cannot be changed here. Your password is stored as a secure hash.</span></div><button className="button button-green" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : <>Save changes <Check size={15} /></>}</button></form></section></div>
  </>;
}

function AdminPage() {
  const [data, setData] = useState(null);
  const [categories, setCategories] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [changing, setChanging] = useState(null);
  async function load() {
    const [result, categoryResult] = await Promise.all([
      api("/admin/overview"),
      api("/admin/categories"),
    ]);
    setData(result);
    setCategories(categoryResult.categories);
  }
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);
  async function updateStatus(id, status) {
    setError(""); setSuccess(""); setChanging(id);
    try {
      await api(`/requests/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      setSuccess("Pickup request status updated.");
      await load();
    } catch (err) { setError(err.message); }
    finally { setChanging(null); }
  }
  if (!data || !categories) return <><ErrorBanner message={error} />{!error && <Loading />}</>;
  return <>
    <PageHeader eyebrow="OPERATIONS & OVERSIGHT" title="Admin console" description="Manage collection requests and view platform activity across registered accounts." />
    <ErrorBanner message={error} /><SuccessBanner message={success} />
    <div className="stats-grid admin-stats"><StatCard label="Registered accounts" value={data.stats.registered_users} icon={UsersIcon} tone="green" footnote="All account roles" /><StatCard label="Waste logged" value={formatKg(data.stats.total_kg)} icon={Waves} tone="lime" footnote="Across all workspaces" /><StatCard label="Pickup requests" value={data.stats.total_requests} icon={Truck} tone="amber" footnote={`${data.stats.open_requests} open requests`} /><StatCard label="Recyclable material" value={formatKg(data.stats.recyclable_kg)} icon={Recycle} tone="sage" footnote="Recorded across the platform" /></div>
    <div className="admin-grid"><section className="card panel admin-requests"><div className="panel-heading"><div><h2>Manage pickup requests</h2><p>Update each collection status as it progresses.</p></div></div>{data.requests.length ? <div className="request-list">{data.requests.map((item) => <RequestCard item={item} key={item.id} showUser onStatusChange={updateStatus} />)}</div> : <EmptyState icon={Truck} title="No requests yet" message="Pickup requests from all workspaces will appear here." />}</section>
      <section className="card panel users-panel"><div className="panel-heading"><div><h2>Accounts</h2><p>{data.users.length} registered</p></div><Badge tone="blue"><ShieldCheck size={12} /> Admin view</Badge></div>{data.users.length ? <div className="users-list">{data.users.map((account) => <div className="user-row" key={account.id}><div className="avatar">{account.name.slice(0, 1).toUpperCase()}</div><div><strong>{account.name}</strong><span>{account.email}</span></div><Badge tone={account.role === "admin" ? "blue" : "neutral"}>{account.role}</Badge></div>)}</div> : <EmptyState title="No registered users" message="Accounts will appear here after registration." />}</section></div>
    <section className="card panel admin-categories"><div className="panel-heading"><div><h2>Waste categories</h2><p>Update sorting guidance and choose which categories are available to members.</p></div><Badge tone="neutral">{categories.filter((category) => category.enabled).length} active</Badge></div><div className="admin-category-grid">{categories.map((category) => <AdminCategoryCard key={category.name} category={category} onSave={async (updated) => {
      try {
        const result = await api(`/admin/categories/${encodeURIComponent(category.name)}`, {
          method: "PATCH",
          body: JSON.stringify(updated),
        });
        setCategories((current) => current.map((item) => item.name === category.name ? result.category : item));
        setSuccess(`${category.name} category updated.`);
        setError("");
      } catch (err) {
        setError(err.message);
      }
    }} />)}</div></section>
  </>;
}

function AdminCategoryCard({ category, onSave }) {
  const [form, setForm] = useState(category);
  const [saving, setSaving] = useState(false);
  useEffect(() => setForm(category), [category]);
  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await onSave({
        description: form.description,
        examples: form.examples,
        recommendation: form.recommendation,
        enabled: Boolean(form.enabled),
      });
    } finally {
      setSaving(false);
    }
  }
  return <form className="admin-category-card" onSubmit={submit}><div className="admin-category-title"><span><CategoryIcon name={category.name} />{category.name}</span><button type="button" className="category-switch" role="switch" aria-checked={Boolean(form.enabled)} aria-label={`${form.enabled ? "Disable" : "Enable"} ${category.name} category`} onClick={() => setForm({ ...form, enabled: !form.enabled })}><span className="switch-track" />{form.enabled ? "Active" : "Paused"}</button></div><label className="field"><span>Description</span><textarea value={form.description} maxLength={240} required onChange={(event) => setForm({ ...form, description: event.target.value })} /></label><label className="field"><span>Examples</span><textarea value={form.examples} maxLength={300} required onChange={(event) => setForm({ ...form, examples: event.target.value })} /></label><label className="field"><span>Sorting guidance</span><textarea value={form.recommendation} maxLength={240} required onChange={(event) => setForm({ ...form, recommendation: event.target.value })} /></label><button className="button button-outline" disabled={saving}>{saving ? <LoaderCircle className="spin" size={14} /> : <>Save category <Check size={14} /></>}</button></form>;
}

function UsersIcon({ size = 20 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
}
