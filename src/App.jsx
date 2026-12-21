import { useEffect, useState } from 'react';
import { session, setUnauthorizedHandler } from './services/api';
import Login from './pages/Login';
import AuditPage from './pages/AuditPage';
import { IconMoon, IconRefresh, IconSun, IconUserPlus } from './components/Icons';

const TABS = [
  { key: 'kyc', label: 'KYC', title: 'KYC — Opened Accounts', icon: IconUserPlus },
  { key: 'rekyc', label: 'ReKYC', title: 'ReKYC — Approved Modifications', icon: IconRefresh },
];

function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem('audit_theme') || 'light');
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('audit_theme', theme);
  }, [theme]);
  return [theme, () => setTheme((t) => (t === 'light' ? 'dark' : 'light'))];
}

export default function App() {
  const [user, setUser] = useState(() => (session.token ? session.user : null));
  const [tab, setTab] = useState(() => (location.hash === '#rekyc' ? 'rekyc' : 'kyc'));
  const [theme, toggleTheme] = useTheme();

  useEffect(() => {
    setUnauthorizedHandler(() => { session.clear(); setUser(null); });
  }, []);

  useEffect(() => { location.hash = tab; }, [tab]);

  if (!user) return <Login onLogin={setUser} />;

  const current = TABS.find((t) => t.key === tab);
  const logout = () => { session.clear(); setUser(null); };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="logo-plate"><img src="/aionion-logo.png" alt="Aionion Capital" className="logo" /></div>
        <div className="brand-sub">Audit Dashboard</div>
        <nav>
          {TABS.map((t) => (
            <button key={t.key} type="button" className={`nav-item ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
              <t.icon /> <span>{t.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-foot muted">Read-only view</div>
      </aside>

      <main className="main">
        <header className="topbar">
          <h1>{current.title}</h1>
          <div className="topbar-right">
            <button type="button" className="btn btn-outline" onClick={toggleTheme}>
              {theme === 'light' ? <><IconSun /> Light Mode</> : <><IconMoon /> Dark Mode</>}
            </button>
            <span className="muted user-tag">{user.username} · {user.role}</span>
            <button type="button" className="btn btn-outline" onClick={logout}>Logout</button>
          </div>
        </header>
        <AuditPage key={tab} kind={tab} />
      </main>
    </div>
  );
}
