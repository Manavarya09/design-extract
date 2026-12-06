'use client';

// The live previews on /library. Each one is a small static page in an
// iframe (public/library-preview, built by scripts/build-library.mjs),
// because the site itself does not use Tailwind and the sections do. The
// brand tabs post the chosen theme to every frame on the page; the frame
// repaints the same markup and reports its height back.

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import CopyCmd from '../components/CopyCmd';

const Ctx = createContext({ theme: 'stripe', setTheme: () => {}, themes: [] });
const KEY = 'dl-library-theme';

export function ThemeProvider({ themes, children }) {
  const [theme, setThemeState] = useState(themes[0].key);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(KEY);
      if (saved && themes.some((t) => t.key === saved)) setThemeState(saved);
    } catch { /* storage is optional */ }
  }, [themes]);
  const setTheme = (key) => {
    setThemeState(key);
    try { window.localStorage.setItem(KEY, key); } catch { /* storage is optional */ }
  };
  return <Ctx.Provider value={{ theme, setTheme, themes }}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);

export function ThemeTabs({ label = 'Brand the previews are fitted to' }) {
  const { theme, setTheme, themes } = useTheme();
  return (
    <div className="lb-brand" role="group" aria-label={label}>
      <span className="lb-brand-label" aria-hidden="true">Fitted to</span>
      {themes.map((t) => (
        <button key={t.key} type="button" aria-pressed={t.key === theme} onClick={() => setTheme(t.key)}>
          {t.host ? <><span className="pk-tab-sw" style={{ background: t.accent }} aria-hidden />{t.name}</> : 'Not fitted'}
        </button>
      ))}
    </div>
  );
}

// Keeps one iframe on the current theme.
function useFrame(slug) {
  const { theme } = useTheme();
  const ref = useRef(null);
  const send = () => {
    try { ref.current?.contentWindow?.postMessage({ dlTheme: theme }, window.location.origin); } catch { /* frame not ready */ }
  };
  useEffect(send, [theme]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ref, send, theme, slug };
}

// The big panel on a section page: the live preview and the source behind
// two tabs, with the brand switch beside them. The preview fits its content
// and can be narrowed to a phone so the section's own breakpoints take effect.
export function Showcase({ slug, title, file, lines, startHeight = 520, children }) {
  const { ref, send, theme } = useFrame(slug);
  const [height, setHeight] = useState(startHeight);
  const [phone, setPhone] = useState(false);
  const [tab, setTab] = useState('preview');
  const [copied, setCopied] = useState(false);
  const codeRef = useRef(null);
  const tabRefs = { preview: useRef(null), code: useRef(null) };
  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin !== window.location.origin || e.source !== ref.current?.contentWindow) return;
      if (e.data?.dlPreview === slug && e.data.height > 0) setHeight(e.data.height);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [slug, ref]);
  // Coming back from the code tab, the frame was hidden and may have missed a
  // brand change, so it is told again.
  useEffect(() => { if (tab === 'preview') send(); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps
  const onKeys = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const next = e.key === 'Home' ? 'preview' : e.key === 'End' ? 'code' : tab === 'preview' ? 'code' : 'preview';
    setTab(next);
    tabRefs[next].current?.focus();
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(codeRef.current?.textContent || ''); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* clipboard unavailable */ }
  };
  return (
    <div className="lb-show">
      <div className="lb-show-bar">
        <div className="lb-seg" role="tablist" aria-label="Preview or code" onKeyDown={onKeys}>
          {[['preview', 'Preview'], ['code', 'Code']].map(([key, text]) => (
            <button key={key} ref={tabRefs[key]} type="button" role="tab" id={`lb-tab-${key}`} aria-controls={`lb-panel-${key}`} aria-selected={tab === key} tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}>{text}</button>
          ))}
        </div>
        <ThemeTabs />
      </div>
      <div role="tabpanel" id="lb-panel-preview" aria-labelledby="lb-tab-preview" hidden={tab !== 'preview'}>
        <div className={`lb-stage${phone ? ' is-phone' : ''}`}>
          <iframe ref={ref} onLoad={send} src={`/library-preview/${slug}.html#stripe`} title={`${title}: live preview`} style={{ height: Math.min(height, phone ? 1400 : 4000) }} />
        </div>
        <div className="lb-show-foot">
          <div className="lb-width" role="group" aria-label="Preview width">
            <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}>Full width</button>
            <button type="button" aria-pressed={phone} onClick={() => setPhone(true)}>Phone, 360px</button>
          </div>
          <a href={`/library-preview/${slug}.html#${theme}`} target="_blank" rel="noopener">Open the preview on its own</a>
        </div>
      </div>
      <div role="tabpanel" id="lb-panel-code" aria-labelledby="lb-tab-code" hidden={tab !== 'code'} className="lb-code">
        <div className="lb-code-head">
          <span>{file} ({lines} lines). The file is the same for every brand; a fitting only changes the theme.</span>
          <button type="button" className="lb-copy" onClick={copy}><span aria-live="polite">{copied ? 'Copied' : 'Copy the code'}</span></button>
        </div>
        <div ref={codeRef}>{children}</div>
      </div>
    </div>
  );
}

// One card in a grid: the preview is the card, with the name and one line
// under it. The picture is the item's own page at a third of its size,
// without its script. `tag` names the kind when both kinds are listed together.
export function Card({ section, hidden = false, tag = null }) {
  const { ref, send } = useFrame(section.slug);
  return (
    <li className="lb-card" hidden={hidden}>
      <span className="lb-thumb" aria-hidden="true">
        <iframe ref={ref} onLoad={send} src={`/library-preview/${section.slug}.html?static#stripe`} title={`${section.name}: preview`} loading="lazy" tabIndex={-1} scrolling="no" />
      </span>
      <h3><a href={`/library/${section.slug}`}>{section.name}</a>{tag ? <span className="lb-tag">{tag}</span> : null}</h3>
      <p>{section.summary}</p>
    </li>
  );
}

// The index: a switch between website sections and UI components, the brand
// switch, a search box and group filters over one grid of cards. A search
// looks through both kinds at once. Cards that do not match are hidden, not
// removed, so their previews are not loaded again.
export function Browser({ kinds, groups, sections }) {
  const [kind, setKind] = useState(kinds[0].key);
  const [group, setGroup] = useState('all');
  const [q, setQ] = useState('');
  const input = useRef(null);
  useEffect(() => {
    const onKey = (e) => {
      const el = e.target;
      const typing = el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); input.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  // The address can open on one kind: /library#ui.
  useEffect(() => {
    const fromHash = () => { const k = window.location.hash.slice(1); if (kinds.some((x) => x.key === k)) { setKind(k); setGroup('all'); } };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [kinds]);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const searching = words.length > 0;
  const current = kinds.find((k) => k.key === kind);
  const hit = (s) => words.every((w) => `${s.name} ${s.summary} ${s.group}`.toLowerCase().includes(w));
  const matches = (s) => (searching ? hit(s) : s.kind === kind && (group === 'all' || s.group === group));
  const shown = sections.filter(matches);
  const per = (k) => shown.filter((s) => s.kind === k.key).length;
  const pick = (k) => { setKind(k); setGroup('all'); setQ(''); };
  const clear = () => { setGroup('all'); setQ(''); };
  return (
    <section aria-labelledby="lb-all-h" className="lb-browse">
      <h2 id="lb-all-h" className="lb-sr">Browse the library</h2>
      <div className="lb-tools">
        <div className="lb-tools-row">
          <div className="lb-kind" role="group" aria-label="What to show">
            {kinds.map((k) => (
              <button key={k.key} type="button" aria-pressed={!searching && k.key === kind} onClick={() => pick(k.key)}>{k.label} <span>{searching ? per(k) : k.count}</span></button>
            ))}
          </div>
          <label className="lb-search">
            <span className="lb-sr">Search website sections and UI components</span>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="7" cy="7" r="4.75" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M10.6 10.6 14 14" stroke="currentColor" strokeWidth="1.5" /></svg>
            <input ref={input} type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape' && q) { e.preventDefault(); setQ(''); } }} placeholder={`Search all ${sections.length}`} autoComplete="off" spellCheck={false} />
            <kbd aria-hidden="true">/</kbd>
          </label>
        </div>
        <div className="lb-tools-row lb-tools-sub">
          {searching ? <p className="lb-chips-note">Searching website sections and UI components together.</p> : (
            <div className="lb-chips" role="group" aria-label={`Show one group of ${current.label.toLowerCase()}`}>
              <button type="button" aria-pressed={group === 'all'} onClick={() => setGroup('all')}>All <span>{current.count}</span></button>
              {groups.filter((g) => g.kind === kind).map((g) => (
                <button key={g.group} type="button" aria-pressed={group === g.group} onClick={() => setGroup(g.group)}>{g.group} <span>{g.count}</span></button>
              ))}
            </div>
          )}
          <ThemeTabs label="Brand every preview on this page is fitted to" />
        </div>
      </div>
      <p className="lb-count" role="status">
        {searching
          ? `${shown.length} of ${sections.length} match: ${kinds.map((k) => `${per(k)} ${k.label.toLowerCase()}`).join(', ')}.`
          : group !== 'all' ? `Showing ${shown.length} of ${current.count} ${current.label.toLowerCase()}.` : `All ${current.count} ${current.label.toLowerCase()}.`}
        {searching || group !== 'all' ? <> <button type="button" onClick={clear}>{searching ? 'Clear the search' : 'Show all'}</button></> : null}
      </p>
      <ul className="lb-grid">
        {sections.map((s) => <Card key={s.slug} section={s} hidden={!matches(s)} tag={searching ? kinds.find((k) => k.key === s.kind).one : null} />)}
      </ul>
      {shown.length === 0 ? <p className="lb-empty">Nothing matches “{q.trim()}” among the {sections.length} sections and components. Try a shorter word, or <button type="button" onClick={clear}>clear the search</button>.</p> : null}
    </section>
  );
}

// The command that applies the chosen brand's fitting.
export function FitCommand({ base }) {
  const { theme, themes } = useTheme();
  const t = themes.find((x) => x.key === theme);
  if (!t || !t.host) return <p className="lb-note">“Not fitted” is the stock shadcn/ui theme. There is nothing to install for it.</p>;
  return (
    <>
      <CopyCmd cmd={`npx shadcn@latest add ${base}/theme-${t.key}.json`} />
      <p className="lb-note">Applies the {t.name} example fitting: colours, corners, heading and body type, and borders, as CSS variables in your stylesheet. {t.fontNote}.</p>
    </>
  );
}

// The measured results, with the row for the chosen brand picked out.
export function ReadabilityTable({ rows }) {
  const { theme } = useTheme();
  return (
    <div className="lb-table-wrap">
      <table className="lb-table">
        <caption>Lowest contrast ratio found in the rendered preview, at 1280px and 360px wide</caption>
        <thead>
          <tr><th scope="col">Fitted to</th><th scope="col">Text</th><th scope="col">Large text</th><th scope="col">Buttons</th><th scope="col">Field edge</th><th scope="col">Fits 360px</th><th scope="col">Result</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className={r.key === theme ? 'is-on' : ''}>
              <th scope="row">{r.label}</th>
              {r.cells.map((c, i) => (
                <td key={i} className={c.ok === false ? 'is-low' : ''}>
                  {c.sw ? <span className="lb-pair" aria-hidden="true"><i style={{ background: c.sw[1] }}><b style={{ background: c.sw[0] }} /></i></span> : null}
                  {c.text}
                </td>
              ))}
              <td className={r.pass ? 'is-pass' : 'is-low'}>{r.pass ? 'Passes' : 'Falls short'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// What the chosen fitting sets, value by value. With nothing fitted it shows
// the first fitting, and says so.
export function FittingValues({ fittings }) {
  const { theme } = useTheme();
  const f = fittings.find((x) => x.key === theme) || fittings[0];
  const rows = [
    ['Colours', '17 shadcn/ui variables'],
    ['Button corners', f.shape['button-radius']],
    ['Card corners', f.shape['card-radius']],
    ['Heading size', f.shape['heading-size']],
    ['Heading weight', f.shape['heading-weight']],
    ['Heading letter spacing', f.shape['heading-tracking']],
    ['Small-heading weight', f.shape['subheading-weight']],
    ['Body size', f.shape['body-size']],
    ['Divider', f.border, f.border],
    ['Form field edge', f.field, f.field],
  ];
  return (
    <>
      <dl className="lb-vars" aria-label={`The ${f.name} fitting`}>
        {rows.map(([k, v, sw]) => <div key={k}><dt>{k}</dt><dd>{sw ? <span className="pk-sw lb-sw" style={{ background: sw }} aria-hidden /> : null}{v}</dd></div>)}
      </dl>
      <p className="lb-note">Shown: the values read from {f.host}. Every colour in a fitting must appear in the site’s reading, or the fitting is refused. To install this one:</p>
    </>
  );
}
