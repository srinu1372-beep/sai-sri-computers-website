import React from 'react';
import {
  Activity, ArrowLeft, BarChart3, Globe2, Laptop, LogOut, Monitor,
  RefreshCw, ShieldCheck, Smartphone, Tablet, Users, Eye
} from 'lucide-react';
import { isAnalyticsConfigured, supabase } from './supabase.js';
import ThemeToggle from '../ThemeToggle.jsx';

function formatNumber(value) {
  return new Intl.NumberFormat().format(value || 0);
}

function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function formatDuration(seconds) {
  const minutes = Math.floor((seconds || 0) / 60);
  const remainder = (seconds || 0) % 60;
  return minutes ? `${minutes}m ${remainder}s` : `${remainder}s`;
}

function MetricCard({ icon: Icon, label, value, note, live = false }) {
  return (
    <article className={`analytics-metric${live ? ' analytics-metric-live' : ''}`}>
      <div className="analytics-metric-icon"><Icon size={19} /></div>
      <span>{label}</span>
      <strong>{formatNumber(value)}</strong>
      <small>{note}</small>
    </article>
  );
}

function BarChart({ items, valueKeys, labelKey = 'label' }) {
  if (!items?.length) return <p className="analytics-empty">No activity recorded yet.</p>;
  const max = Math.max(1, ...items.map((item) => valueKeys.reduce((sum, key) => sum + (item[key] || 0), 0)));

  return (
    <div className="analytics-bar-chart" role="img" aria-label="Visitor statistics bar chart">
      {items.map((item) => (
        <div className="analytics-bar-column" key={item.date || item.month || item[labelKey]}>
          <div className="analytics-bar-stack">
            {valueKeys.map((key) => (
              <span
                className={`analytics-bar analytics-bar-${key.replaceAll('_', '-')}`}
                key={key}
                style={{ height: `${Math.max(item[key] ? 4 : 0, (item[key] / max) * 100)}%` }}
                title={`${key.replaceAll('_', ' ')}: ${formatNumber(item[key])}`}
              />
            ))}
          </div>
          <span className="analytics-bar-label">{item[labelKey]}</span>
        </div>
      ))}
    </div>
  );
}

function RankingList({ items, labelKey, valueKey }) {
  if (!items?.length) return <p className="analytics-empty">No activity recorded yet.</p>;
  const max = Math.max(1, ...items.map((item) => item[valueKey] || 0));

  return (
    <ol className="analytics-ranking">
      {items.map((item) => (
        <li key={item[labelKey]}>
          <div className="analytics-ranking-label">
            <span title={item[labelKey]}>{item[labelKey]}</span>
            <strong>{formatNumber(item[valueKey])}</strong>
          </div>
          <div className="analytics-ranking-track">
            <span style={{ width: `${Math.max(3, ((item[valueKey] || 0) / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}

function SetupNotice({ onBack }) {
  return (
    <main className="analytics-setup-page">
      <section className="analytics-setup-card">
        <div className="analytics-brand"><span><BarChart3 size={21} /></span> SAI SRI <b>ANALYTICS</b></div>
        <div className="analytics-setup-icon"><ShieldCheck size={26} /></div>
        <h1>Analytics setup required</h1>
        <p>The website is running normally, but the analytics backend has not been connected yet.</p>
        <ol>
          <li>Create a Supabase project and run the SQL migration in <code>supabase/migrations</code>.</li>
          <li>Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in your local environment and GitHub Actions variables.</li>
          <li>Create an admin user and assign its protected <code>analytics_role: admin</code> app metadata.</li>
        </ol>
        <p className="analytics-setup-note">Never put a Supabase service-role key in the website or GitHub variables.</p>
        <button className="analytics-button" type="button" onClick={onBack}><ArrowLeft size={17} /> Back to website</button>
      </section>
    </main>
  );
}

function LoginForm({ onLogin, error, busy }) {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');

  function submit(event) {
    event.preventDefault();
    onLogin(email.trim(), password);
  }

  return (
    <main className="analytics-login-page">
      <form className="analytics-login-card" onSubmit={submit}>
        <div className="analytics-brand"><span><BarChart3 size={21} /></span> SAI SRI <b>ANALYTICS</b></div>
        <div className="analytics-login-lock"><ShieldCheck size={24} /></div>
        <h1>Admin sign in</h1>
        <p>This private dashboard is available to authorized analytics administrators only.</p>
        {error && <div className="analytics-inline-error" role="alert">{error}</div>}
        <label>
          Email
          <input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label>
          Password
          <input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        <button className="analytics-button analytics-login-submit" type="submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in securely'}
        </button>
        <span className="analytics-security-note"><ShieldCheck size={15} /> Protected by Supabase Auth and database policies</span>
      </form>
    </main>
  );
}

export default function AnalyticsDashboard({ onBack }) {
  const [user, setUser] = React.useState(null);
  const [authReady, setAuthReady] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [data, setData] = React.useState(null);
  const [refreshing, setRefreshing] = React.useState(false);
  const [updatedAt, setUpdatedAt] = React.useState(null);

  React.useEffect(() => {
    if (!isAnalyticsConfigured) return undefined;
    let active = true;

    supabase.auth.getSession().then(({ data: sessionData, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError(`Unable to check your sign-in: ${sessionError.message}`);
      setUser(sessionData?.session?.user || null);
      setAuthReady(true);
    }).catch((sessionError) => {
      if (!active) return;
      setError(`Unable to check your sign-in: ${sessionError.message}`);
      setAuthReady(true);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
      setError('');
      setData(null);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const isAdmin = user?.app_metadata?.analytics_role === 'admin';
  const standaloneThemeToggle = (
    <div className="analytics-theme-control">
      <ThemeToggle />
    </div>
  );

  const loadDashboard = React.useCallback(async (quiet = false) => {
    if (!isAdmin) return;
    if (!quiet) setRefreshing(true);

    try {
      const { data: dashboard, error: dashboardError } = await supabase.rpc('get_analytics_dashboard');
      if (dashboardError) {
        setError(`Could not load analytics: ${dashboardError.message}`);
        setData(null);
      } else {
        setError('');
        setData(dashboard);
        setUpdatedAt(new Date());
      }
    } catch (dashboardError) {
      setError(`Could not load analytics: ${dashboardError.message}`);
      setData(null);
    } finally {
      setRefreshing(false);
    }
  }, [isAdmin]);

  React.useEffect(() => {
    if (!isAdmin) return undefined;
    loadDashboard();
    const timer = window.setInterval(() => loadDashboard(true), 30 * 1000);
    return () => window.clearInterval(timer);
  }, [isAdmin, loadDashboard]);

  async function login(email, password) {
    setBusy(true);
    setError('');
    try {
      const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({ email, password });
      if (loginError) {
        setError(`Sign in failed: ${loginError.message}`);
        return;
      }
      if (loginData.user?.app_metadata?.analytics_role !== 'admin') {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) throw signOutError;
        setError('This account is not authorized for the analytics dashboard.');
      }
    } catch (loginError) {
      setError(`Sign in failed: ${loginError.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      const { error: logoutError } = await supabase.auth.signOut();
      if (logoutError) setError(`Unable to sign out: ${logoutError.message}`);
    } catch (logoutError) {
      setError(`Unable to sign out: ${logoutError.message}`);
    }
  }

  if (!isAnalyticsConfigured) {
    return <>{standaloneThemeToggle}<SetupNotice onBack={onBack} /></>;
  }
  if (!authReady) {
    return <>{standaloneThemeToggle}<main className="analytics-login-page"><p className="analytics-loading">Checking secure sign-in…</p></main></>;
  }
  if (!user || !isAdmin) {
    return (
      <>
        {standaloneThemeToggle}
        <LoginForm onLogin={login} error={error} busy={busy} />
        <button className="analytics-back-link" type="button" onClick={onBack}><ArrowLeft size={16} /> Back to website</button>
      </>
    );
  }

  const overview = data?.overview || {};
  const newReturning = (data?.daily || []).map((day) => ({
    ...day,
    label: day.label,
  }));
  const deviceIcons = { Desktop: Monitor, Mobile: Smartphone, Tablet, Other: Laptop };
  const periodStats = [
    ['Today', overview.today_visits],
    ['This week', overview.this_week_visits],
    ['This month', overview.this_month_visits],
    ['This year', overview.this_year_visits],
  ];

  return (
    <main className="analytics-dashboard">
      <header className="analytics-topbar">
        <a className="analytics-brand" href="#home"><span><BarChart3 size={21} /></span> SAI SRI <b>ANALYTICS</b></a>
        <div className="analytics-topbar-actions">
          <span className="analytics-admin-email">{user.email}</span>
          <ThemeToggle />
          <button type="button" className="analytics-icon-button" onClick={() => loadDashboard()} disabled={refreshing} aria-label="Refresh dashboard" title="Refresh dashboard">
            <RefreshCw size={17} className={refreshing ? 'analytics-spinning' : ''} />
          </button>
          <button type="button" className="analytics-icon-button" onClick={logout} aria-label="Sign out" title="Sign out"><LogOut size={17} /></button>
        </div>
      </header>
      <div className="analytics-dashboard-content">
        <div className="analytics-heading-row">
          <div>
            <div className="analytics-eyebrow"><Activity size={15} /> WEBSITE PERFORMANCE</div>
            <h1>Visitor analytics</h1>
            <p>Anonymous activity for your website. Refreshes automatically every 30 seconds.</p>
          </div>
          <div className="analytics-updated">Updated {formatDate(updatedAt)}</div>
        </div>

        {error && <div className="analytics-inline-error analytics-dashboard-error" role="alert">{error}</div>}
        {!data && !error && <p className="analytics-loading">Loading analytics…</p>}
        {data && (
          <>
            <section className="analytics-metrics" aria-label="Visitor totals">
              <MetricCard icon={Users} label="Total visits" value={overview.total_visits} note="Browser sessions" />
              <MetricCard icon={ShieldCheck} label="Unique visitors" value={overview.unique_visitors} note="Anonymous IDs" />
              <MetricCard icon={Eye} label="Page views" value={overview.page_views} note="Pages and sections" />
              <MetricCard icon={Activity} label="Active now" value={overview.active_visitors} note="Seen in the last 2 minutes" live />
              <MetricCard icon={Users} label="New visitors" value={overview.new_visitors} note="First seen in the last 30 days" />
              <MetricCard icon={RefreshCw} label="Returning" value={overview.returning_visitors} note="More than one visit" />
            </section>

            <section className="analytics-period-stats" aria-label="Visits by time period">
              {periodStats.map(([label, value]) => (
                <div className="analytics-period-card" key={label}><span>{label}</span><strong>{formatNumber(value)}</strong><small>visits</small></div>
              ))}
            </section>

            <section className="analytics-chart-grid">
              <article className="analytics-panel analytics-panel-wide">
                <div className="analytics-panel-heading"><div><h2>Daily visits</h2><p>Sessions over the last 7 days</p></div><BarChart3 size={19} /></div>
                <BarChart items={data.daily} valueKeys={['visits']} />
              </article>
              <article className="analytics-panel">
                <div className="analytics-panel-heading"><div><h2>New vs returning</h2><p>Unique visitors by day</p></div><Users size={19} /></div>
                <div className="analytics-legend"><span><i className="analytics-legend-new" /> New</span><span><i className="analytics-legend-returning" /> Returning</span></div>
                <BarChart items={newReturning} valueKeys={['new_visitors', 'returning_visitors']} />
              </article>
              <article className="analytics-panel analytics-panel-wide">
                <div className="analytics-panel-heading"><div><h2>Monthly visitors</h2><p>Visits and distinct visitors over 12 months</p></div><BarChart3 size={19} /></div>
                <div className="analytics-legend"><span><i className="analytics-legend-new" /> Visits</span><span><i className="analytics-legend-returning" /> Visitors</span></div>
                <BarChart items={data.monthly} valueKeys={['visits', 'visitors']} labelKey="label" />
              </article>
              <article className="analytics-panel analytics-panel-wide">
                <div className="analytics-panel-heading"><div><h2>Yearly visitors</h2><p>Visits and distinct visitors over 5 years</p></div><BarChart3 size={19} /></div>
                <div className="analytics-legend"><span><i className="analytics-legend-new" /> Visits</span><span><i className="analytics-legend-returning" /> Visitors</span></div>
                <BarChart items={data.yearly} valueKeys={['visits', 'visitors']} labelKey="label" />
              </article>
              <article className="analytics-panel">
                <div className="analytics-panel-heading"><div><h2>Visitor location</h2><p>Coarse location only, when available</p></div><Globe2 size={19} /></div>
                <RankingList items={data.countries} labelKey="label" valueKey="visitors" />
                <p className="analytics-panel-note">Country, state, and city are not inferred from IP addresses in this setup.</p>
              </article>
              <article className="analytics-panel">
                <div className="analytics-panel-heading"><div><h2>Devices</h2><p>Unique anonymous visitors</p></div><Monitor size={19} /></div>
                <ol className="analytics-device-list">
                  {(data.devices || []).map((item) => {
                    const DeviceIcon = deviceIcons[item.label] || Laptop;
                    return <li key={item.label}><span><DeviceIcon size={17} /> {item.label}</span><strong>{formatNumber(item.visitors)}</strong></li>;
                  })}
                  {!data.devices?.length && <li className="analytics-empty">No activity recorded yet.</li>}
                </ol>
              </article>
              <article className="analytics-panel">
                <div className="analytics-panel-heading"><div><h2>Most visited pages</h2><p>Page sections ranked by views</p></div><Eye size={19} /></div>
                <RankingList items={data.top_pages} labelKey="path" valueKey="views" />
              </article>
            </section>

            <section className="analytics-panel analytics-recent-panel">
              <div className="analytics-panel-heading"><div><h2>Recent visitor activity</h2><p>Latest anonymous sessions</p></div><Activity size={19} /></div>
              <div className="analytics-table-wrap">
                <table>
                  <thead><tr><th>Visitor</th><th>Started</th><th>Last page</th><th>Device / browser / OS</th><th>Duration</th><th>Location</th><th>Source</th></tr></thead>
                  <tbody>
                    {(data.recent_activity || []).map((item, index) => (
                      <tr key={`${item.visitor_id}-${item.visited_at}-${index}`}>
                        <td><code>{item.visitor_id}</code></td>
                        <td>{formatDate(item.visited_at)}</td>
                        <td title={item.path}>{item.path}</td>
                        <td>{item.device} · {item.browser} · {item.operating_system || 'Other'}</td>
                        <td>{formatDuration(item.duration_seconds)}</td>
                        <td>{item.city || item.state || item.country}</td>
                        <td>{item.referrer}</td>
                      </tr>
                    ))}
                    {!data.recent_activity?.length && <tr><td colSpan="7" className="analytics-empty">No visitor activity yet.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
            <p className="analytics-dashboard-footnote">Visit duration is approximate and relies on browser activity signals. This dashboard does not collect passwords, form contents, full IP addresses, or precise location.</p>
          </>
        )}
      </div>
      <button className="analytics-back-link analytics-dashboard-back" type="button" onClick={onBack}><ArrowLeft size={16} /> Back to website</button>
    </main>
  );
}
