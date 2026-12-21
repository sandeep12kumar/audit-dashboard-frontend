import { useEffect, useState } from 'react';
import { askOtherTabs, logout, session, setSessionHandler, setUnauthorizedHandler } from './services/api';
import Login from './pages/Login';
import AuditPage from './pages/AuditPage';
import DocumentPage from './pages/DocumentPage';
import { IconMoon, IconRefresh, IconSun, IconUserPlus } from './components/Icons';

const TABS = [
  { key: 'kyc', label: 'KYC', title: 'KYC — Opened Accounts', icon: IconUserPlus },
  { key: 'rekyc', label: 'ReKYC', title: 'ReKYC — Approved Modifications', icon: IconRefresh },
];

// Links in the exported CSV: /?doc=kyc&id=1 or /?doc=rekyc&id=1&type=kra
function linkedDocument() {
  const q = new URLSearchParams(window.location.search);
  const doc = q.get('doc');
  const id = q.get('id') || '';
  const type = q.get('type') || '';
  if (!/^\d+$/.test(id) || (doc !== 'kyc' && doc !== 'rekyc')) return null;
  return doc === 'rekyc' && !/^[a-z_]+$/.test(type) ? null : { doc, id, type };
}
const LINKED_DOC = linkedDocument();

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
  const [checking, setChecking] = useState(!user);

  useEffect(() => {
    setUnauthorizedHandler(() => { session.clear(); setUser(null); });
    setSessionHandler(setUser);
    if (session.token) return undefined;
    askOtherTabs(); // give an open dashboard tab a moment to share its login
    const t = setTimeout(() => setChecking(false), 400);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => { if (!LINKED_DOC) location.hash = tab; }, [tab]);

  if (!user) return checking ? null : <Login onLogin={setUser} />;
  if (LINKED_DOC) return <DocumentPage {...LINKED_DOC} />;

  const current = TABS.find((t) => t.key === tab);
  const signOut = () => { logout(); setUser(null); };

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
            <button type="button" className="btn btn-outline" onClick={signOut}>Logout</button>
          </div>
        </header>
        <AuditPage key={tab} kind={tab} />
      </main>
    </div>
  );
}
