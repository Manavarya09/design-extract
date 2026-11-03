'use client';

// The product's frame on app.designlang.app: a sidebar of every tool (grouped
// Home, Jobs, Library, Tools, Workspace; collapsible, a drawer on phones), and
// a top bar with the workspace switcher, the command palette, what is left of
// this month's allowances and the account menu. No marketing nav or footer.
// Mounted for every app route by SiteChrome (lib/app-routes.js decides which
// those are); the list of tools lives in lib/app-nav.js.
//
// Paid plans never see an upgrade prompt here. Free accounts see one calm card
// at the foot of the sidebar, and Pro tools carry a small lock that opens the
// PaywallDialog with that tool's copy.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import useAccount from '../account/useAccount';
import useWorkspaces from '../workspace/useWorkspaces';
import WorkspaceSwitcher from '../workspace/WorkspaceSwitcher';
import useAppSummary from './useAppSummary';
import CommandPalette from './CommandPalette';
import Icon from './Icon';
import { openPaywall } from '../../../lib/api.js';
import { signOut } from '../../../lib/supabase-browser.js';
import { NAV, activeItem, isLocked, itemHref, planState, showUpgrade } from '../../../lib/app-nav.js';
import { siteHref } from '../../../lib/app-routes.js';
import { PLAN } from '../../../lib/plan.js';
import './app.css';

const COLLAPSE_KEY = 'designlang:sidebar';
const GROUPS_KEY = 'designlang:sidebar-groups';
const PROJECT_KEY = 'designlang:project';
export const AI_OFF = "AI isn't set up yet";

const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };

// The project last opened, so project tools open it straight away.
function useRememberedProject(pathname) {
  const [id, setId] = useState(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const here = pathname?.startsWith('/projects/') ? q.get('id') || q.get('project') : null;
    if (here) write(PROJECT_KEY, here);
    setId(here || read(PROJECT_KEY));
  }, [pathname]);
  return id;
}

function useSearch(pathname) {
  const [search, setSearch] = useState('');
  useEffect(() => { setSearch(window.location.search); }, [pathname]);
  return search;
}

export function usePlanState(summary) {
  const { paid, credits } = useAccount();
  const { current } = useWorkspaces();
  const [welcome, setWelcome] = useState(null);
  useEffect(() => { setWelcome(new URLSearchParams(window.location.search).get('welcome')); }, []);
  return useMemo(() => planState({
    profilePaid: paid,
    creditPlan: summary?.plan || credits?.plan || null,
    workspacePlan: current?.plan || null,
    welcomePlan: welcome,
  }), [paid, credits, current, summary, welcome]);
}

function NavItem({ item, active, collapsed, state, projectId, aiOff, onNavigate }) {
  const locked = isLocked(item, state);
  const href = itemHref(item, projectId);
  const off = item.ai && aiOff;
  return (
    <li className={`ap-item${active ? ' is-active' : ''}${locked ? ' is-locked' : ''}`}>
      <a
        href={href}
        aria-current={active ? 'page' : undefined}
        title={collapsed ? `${item.label}${locked ? ` (${item.min === 'agency' ? 'Agency' : PLAN.name})` : ''}${off ? `. ${AI_OFF}` : ''}` : off ? AI_OFF : undefined}
        onClick={onNavigate}
      >
        <Icon name={item.icon} />
        <span className="ap-item-label">{item.label}</span>
        {off && !collapsed && <span className="ap-item-note">Not set up</span>}
      </a>
      {locked && (
        <button
          type="button"
          className="ap-lock"
          aria-label={`${item.label} is part of ${item.min === 'agency' ? 'Agency' : PLAN.name}. See what it includes`}
          onClick={() => openPaywall('pro_only', item.feature)}
        >
          <Icon name="lock" size={14} />
        </button>
      )}
    </li>
  );
}

function UpgradeCard() {
  return (
    <div className="ap-upgrade">
      <p className="ap-upgrade-title">{PLAN.name} is {PLAN.price} a month</p>
      <p className="ap-upgrade-body">Re-theme pull requests, Brand Guard on every PR, competitor briefs and {PLAN.credits} credits a month.</p>
      <a className="ap-upgrade-btn" href={siteHref('/pricing')}>Compare plans</a>
    </div>
  );
}

function Sidebar({ collapsed, onCollapse, state, projectId, aiOff, pathname, search, onNavigate, inDrawer }) {
  const current = activeItem(pathname, search);
  const [closed, setClosed] = useState({});
  useEffect(() => { try { setClosed(JSON.parse(read(GROUPS_KEY) || '{}')); } catch { setClosed({}); } }, []);
  const toggle = (id) => setClosed((c) => { const next = { ...c, [id]: !c[id] }; write(GROUPS_KEY, JSON.stringify(next)); return next; });

  return (
    <div className="ap-side-inner">
      <div className="ap-brand">
        <a href="/dashboard" className="ap-brand-link" aria-label="designlang overview" onClick={onNavigate}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand-mark.svg" alt="" width={22} height={22} />
          <span className="ap-brand-word">designlang</span>
        </a>
        {!inDrawer && (
          <button type="button" className="ap-icon-btn ap-collapse" onClick={onCollapse} aria-label={collapsed ? 'Expand the sidebar' : 'Collapse the sidebar'} aria-pressed={collapsed} title={collapsed ? 'Expand ([)' : 'Collapse ([)'}>
            <Icon name="collapse" />
          </button>
        )}
      </div>

      <nav className="ap-nav" aria-label="App">
        {NAV.map((g) => {
          const hasActive = g.items.some((i) => i.id === current);
          const shut = !!closed[g.id] && !hasActive && !collapsed;
          return (
            <div key={g.id} className="ap-group">
              {g.label && (
                collapsed ? <span className="ap-group-rule" aria-hidden="true" /> : (
                  <button type="button" className="ap-group-head" aria-expanded={!shut} aria-controls={`ap-g-${g.id}`} onClick={() => toggle(g.id)}>
                    <span>{g.label}</span>
                    <Icon name="chevron" size={14} className="ap-group-chev" />
                  </button>
                )
              )}
              <ul id={`ap-g-${g.id}`} hidden={shut} aria-label={g.label || 'Home'}>
                {g.items.map((item) => (
                  <NavItem key={item.id} item={item} active={item.id === current} collapsed={collapsed} state={state} projectId={projectId} aiOff={aiOff} onNavigate={onNavigate} />
                ))}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="ap-side-foot">
        {showUpgrade(state) && !collapsed && <UpgradeCard />}
        <a className="ap-foot-link" href={siteHref('/docs')} title={collapsed ? 'Docs' : undefined}>
          <Icon name="docs" size={16} /><span>Docs</span>
        </a>
      </div>
    </div>
  );
}

function Meter({ m }) {
  return (
    <div className="ap-meter">
      <div className="ap-meter-top">
        <span>{m.label}</span>
        <b>{m.included ? `${m.left.toLocaleString('en-US')} left` : 'Not on your plan'}</b>
      </div>
      <div className="ap-meter-bar" aria-hidden="true"><span style={{ width: `${m.pct}%` }} /></div>
      <span className="ap-meter-sub">{m.included ? `${m.used.toLocaleString('en-US')} of ${m.limit.toLocaleString('en-US')} ${m.unit} used` : ''}</span>
    </div>
  );
}

function Allowances({ summary }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  const list = summary?.allowances;
  if (!list) return null;
  const credits = list.find((m) => m.key === 'credits');
  const jobs = list.filter((m) => m.key !== 'credits' && m.included);
  const low = credits && credits.limit > 0 && credits.left / credits.limit <= 0.1;
  return (
    <div className="ap-pop-wrap" ref={ref}>
      <button type="button" className={`ap-allow${low ? ' is-low' : ''}`} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((o) => !o)}>
        <Icon name="bolt" size={16} />
        <span><b>{credits?.left ?? 0}</b> {credits?.label === 'Free runs' ? 'runs' : 'credits'}</span>
        {jobs.length > 0 && <span className="ap-allow-more">{jobs.map((m) => `${m.left} ${m.key === 'rethemes' ? 're-themes' : m.key === 'prChecks' ? 'checks' : 'competitors'}`).join(', ')}</span>}
      </button>
      {open && (
        <div className="ap-pop ap-pop-allow" role="dialog" aria-label="This month’s allowances">
          <p className="ap-pop-title">This month</p>
          {list.map((m) => <Meter key={m.key} m={m} />)}
          <a className="ap-pop-link" href="/account/usage">Usage and billing</a>
        </div>
      )}
    </div>
  );
}

function AccountButton({ state }) {
  const { enabled, loading, user } = useAccount();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  if (!enabled || loading) return <span className="ap-avatar-ghost" aria-hidden="true" />;
  if (!user) return <button type="button" className="ap-signin" onClick={() => openPaywall('sign_in')}>Sign in</button>;
  const name = user.user_metadata?.full_name || user.user_metadata?.name || user.email;
  const initial = (name || '?').trim().slice(0, 1).toUpperCase();
  return (
    <div className="ap-pop-wrap" ref={ref}>
      <button type="button" className="ap-avatar" aria-expanded={open} aria-haspopup="menu" aria-label="Your account" onClick={() => setOpen((o) => !o)}>
        {user.user_metadata?.avatar_url
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={user.user_metadata.avatar_url} alt="" width={30} height={30} referrerPolicy="no-referrer" />
          : <span>{initial}</span>}
      </button>
      {open && (
        <div className="ap-pop ap-pop-menu" role="menu">
          <div className="ap-pop-who">
            <b className="vt-clip">{name}</b>
            <span className="vt-clip">{user.email}</span>
            <span className={`ap-plan ap-plan-${state.plan}`}>{state.name}</span>
          </div>
          <a role="menuitem" href="/account"><Icon name="settings" size={16} />Settings</a>
          <a role="menuitem" href="/account/usage"><Icon name="usage" size={16} />Usage and billing</a>
          <a role="menuitem" href="/workspace"><Icon name="team" size={16} />Team</a>
          <a role="menuitem" href={siteHref('/')}><Icon name="external" size={16} />designlang.app</a>
          <button type="button" role="menuitem" onClick={async () => { await signOut(); window.location.href = siteHref('/'); }}><Icon name="signout" size={16} />Sign out</button>
        </div>
      )}
    </div>
  );
}

export default function AppShell({ children }) {
  const pathname = usePathname() || '/';
  const search = useSearch(pathname);
  const projectId = useRememberedProject(pathname);
  const summary = useAppSummary();
  const state = usePlanState(summary.data);
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const drawerRef = useRef(null);
  const menuBtn = useRef(null);

  useEffect(() => { setCollapsed(read(COLLAPSE_KEY) === '1'); }, []);
  const collapse = useCallback(() => setCollapsed((c) => { write(COLLAPSE_KEY, c ? '0' : '1'); return !c; }), []);

  // ⌘K / Ctrl+K opens the palette anywhere; [ folds the sidebar outside a field.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p); return; }
      const t = e.target;
      const typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if (!typing && e.key === '[' && !e.metaKey && !e.ctrlKey && !e.altKey) collapse();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [collapse]);

  // The phone drawer: Escape closes it, focus moves in and back, the page holds still.
  useEffect(() => {
    if (!drawer) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setDrawer(false); };
    window.addEventListener('keydown', onKey);
    document.documentElement.classList.add('ap-locked');
    drawerRef.current?.querySelector('a, button')?.focus();
    const btn = menuBtn.current;
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('ap-locked');
      btn?.focus();
    };
  }, [drawer]);
  useEffect(() => { setDrawer(false); }, [pathname]);

  const aiOff = summary.data ? summary.data.ai === false : false;
  const common = { state, projectId, aiOff, pathname, search };

  return (
    <div className={`ap${collapsed ? ' is-collapsed' : ''}`}>
      <a className="ap-skip" href="#app-main">Skip to content</a>
      <aside className="ap-side" aria-label="Sidebar">
        <Sidebar {...common} collapsed={collapsed} onCollapse={collapse} />
      </aside>

      {drawer && (
        <div className="ap-drawer" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="ap-scrim" aria-label="Close the menu" tabIndex={-1} onClick={() => setDrawer(false)} />
          <div className="ap-drawer-panel" ref={drawerRef}>
            <button type="button" className="ap-icon-btn ap-drawer-close" onClick={() => setDrawer(false)} aria-label="Close the menu"><Icon name="close" /></button>
            <Sidebar {...common} collapsed={false} inDrawer onNavigate={() => setDrawer(false)} />
          </div>
        </div>
      )}

      <div className="ap-body">
        <header className="ap-top">
          <button type="button" ref={menuBtn} className="ap-icon-btn ap-menu" aria-label="Open the menu" aria-expanded={drawer} onClick={() => setDrawer(true)}>
            <Icon name="menu" />
          </button>
          <div className="ap-ws"><WorkspaceSwitcher variant="app" /></div>
          <button type="button" className="ap-search" onClick={() => setPalette(true)} aria-haspopup="dialog" aria-keyshortcuts="Meta+K Control+K">
            <Icon name="search" size={16} />
            <span className="ap-search-text">Search tools, projects and actions</span>
            <kbd>⌘K</kbd>
          </button>
          <div className="ap-top-right">
            <Allowances summary={summary.data} />
            <AccountButton state={state} />
          </div>
        </header>
        <div className="ap-main" id="app-main" tabIndex={-1}>
          {children}
        </div>
      </div>

      <CommandPalette open={palette} onClose={() => setPalette(false)} state={state} projectId={projectId} summary={summary.data} />
    </div>
  );
}
