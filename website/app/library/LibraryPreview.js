'use client';

// The live previews on /library. Each one is a small static page in an
// iframe (public/library-preview, built by scripts/build-library.mjs),
// because the site itself does not use Tailwind and the sections do. The
// brand tabs post the chosen theme to every frame on the page; the frame
// repaints the same markup and reports its height back.

import { createContext, useContext, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import CopyCmd from '../components/CopyCmd';
import { liveTheme, hostOf } from '../../lib/library/yours.js';
import { readOnFile, readLive, brandFromFiles, fittingOf, keepReading, THEME_KEY, BRAND_KEY } from '../../lib/library/read-brand.js';
import { MotionPanel, MotionCode } from './MotionPanel';
import { SoundCard, SoundBar } from './sound/Sound';
import { GradientCard, GradientBar } from './gradient/Gradient';

const Ctx = createContext({ theme: 'none', setTheme: () => {}, themes: [], brand: null, setBrand: () => {} });
const KEY = THEME_KEY;

export function ThemeProvider({ themes, storageKey = KEY, children }) {
  const [theme, setThemeState] = useState(themes[0].key);
  // The visitor's own site, once fitted: kept in the browser so every page of
  // the library wears it.
  const [brand, setBrandState] = useState(null);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved && themes.some((t) => t.key === saved)) setThemeState(saved);
      const kept = JSON.parse(window.localStorage.getItem(BRAND_KEY) || 'null');
      if (kept && kept.vars && kept.host) setBrandState(kept);
    } catch { /* storage is optional */ }
    // Arriving from sign-in (?brand=add): open "Your brand" so the form is there.
    try {
      if (new URLSearchParams(window.location.search).get('brand') === 'add' && themes.some((t) => t.key === 'yours')) setThemeState('yours');
    } catch { /* no address to read */ }
  }, [themes, storageKey]);
  const setBrand = (b) => {
    setBrandState(b);
    try { if (b) window.localStorage.setItem(BRAND_KEY, JSON.stringify(b)); else window.localStorage.removeItem(BRAND_KEY); } catch { /* storage is optional */ }
  };
  const setTheme = (key) => {
    setThemeState(key);
    try { window.localStorage.setItem(storageKey, key); } catch { /* storage is optional */ }
  };
  return <Ctx.Provider value={{ theme, setTheme, themes, brand, setBrand }}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);

export function ThemeTabs({ label = 'What the previews are fitted to' }) {
  const { theme, setTheme, themes, brand } = useTheme();
  return (
    <div className="lb-brand" role="group" aria-label={label}>
      <span className="lb-brand-label" aria-hidden="true">Fitted to</span>
      {themes.map((t) => (
        <button key={t.key} type="button" aria-pressed={t.key === theme} onClick={() => setTheme(t.key)}>
          {t.key === 'yours' && brand ? <span className="pk-tab-sw" style={{ background: brand.colours.primary }} aria-hidden /> : t.accent ? <span className="pk-tab-sw" style={{ background: t.accent }} aria-hidden /> : null}
          {t.key === 'yours' && brand ? brand.host : t.name}
        </button>
      ))}
    </div>
  );
}

// Under the switch when "Your brand" is chosen: a field for the visitor's
// site, then what was read from it. The fitting is worked out in the browser
// from the reading (lib/library/yours.js) and sent to every preview.
export function BrandConnect() {
  const { theme, brand, setBrand } = useTheme();
  const [value, setValue] = useState('');
  const [state, setState] = useState({ busy: false, note: '', error: '' });
  if (theme !== 'yours') return null;
  const submit = async (e) => {
    e.preventDefault();
    if (state.busy) return;
    const host = hostOf(value);
    if (!host) { setState({ busy: false, note: '', error: 'Enter your site’s address, for example yoursite.com.' }); return; }
    setState({ busy: true, note: `Reading ${host}`, error: '' });
    try {
      const files = (await readOnFile(host)) || (await readLive(host, (stage) => setState({ busy: true, note: `Reading ${host}: ${stage}`, error: '' })));
      const b = brandFromFiles(files, host);
      if (!b) throw new Error('The reading came back too thin to fit. Try your home page address.');
      keepReading(host, files);
      setBrand(fittingOf(liveTheme(b), host));
      setState({ busy: false, note: '', error: '' });
      setValue('');
    } catch (err) {
      setState({ busy: false, note: '', error: err.message || 'That site could not be read.' });
    }
  };
  if (brand) {
    const c = brand.colours;
    const lowest = Math.min(...brand.checks.map((k) => k.ratio / k.min));
    return (
      <div className="lb-yours" role="status">
        <span className="lb-yours-sw" aria-hidden="true">{[c.background, c.card, c.foreground, c['muted-foreground'], c.primary].map((h, i) => <i key={i} style={{ background: h }} />)}</span>
        <p>
          <b>Fitted to {brand.host}.</b> Colours, corners and heading type come from a reading of the site. {brand.fontNote}.{' '}
          {brand.adjusted.length ? `Adjusted to stay readable: ${brand.adjusted.join(', ')}.` : 'Every colour is the site’s own.'}{' '}
          {lowest >= 1 ? 'All eight colour pairs meet their contrast ratios.' : 'Some colour pairs fall short of their contrast ratios.'}
        </p>
        <a className="lb-yours-more" href="/your-brand">See everything we read</a>
        <button type="button" onClick={() => setBrand(null)}>Use another site</button>
      </div>
    );
  }
  return (
    <form className="lb-yours" onSubmit={submit}>
      <label htmlFor="lb-yours-site">Add your brand: your site’s address</label>
      <input id="lb-yours-site" type="text" inputMode="url" value={value} onChange={(e) => setValue(e.target.value)} placeholder="yoursite.com" autoComplete="url" autoCapitalize="none" spellCheck={false} disabled={state.busy} aria-describedby="lb-yours-note" />
      <button type="submit" disabled={state.busy}>{state.busy ? 'Reading' : 'Fit the previews'}</button>
      <p id="lb-yours-note" role="status" className={state.error ? 'is-error' : undefined}>{state.error || state.note || 'designlang reads your site’s colours, type and corners, then every preview takes them on.'}</p>
    </form>
  );
}

// Keeps one iframe on the current theme.
// `fixed` pins the frame to one theme whatever the brand switch says.
function useFrame(slug, fixed = null) {
  const { theme: chosen, brand } = useTheme();
  const theme = fixed || chosen;
  const ref = useRef(null);
  // "Your brand" is the stock theme with the visitor's values set over it.
  const send = () => {
    const data = theme === 'yours' ? { dlTheme: 'none', dlVars: brand ? brand.vars : null } : { dlTheme: theme, dlVars: null };
    try { ref.current?.contentWindow?.postMessage(data, window.location.origin); } catch { /* frame not ready */ }
  };
  useEffect(send, [theme, brand]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ref, send, theme, slug };
}

// The big panel on a section page: the live preview and the source behind
// two tabs, with the brand switch beside them. The preview fits its content
// and can be narrowed to a phone so the section's own breakpoints take effect.
export function Showcase({ slug, title, file, lines, startHeight = 520, fx = null, motion = null, live = null, app = false, children }) {
  const { ref, send: sendTheme, theme } = useFrame(slug);
  // An effect's page: the values of its controls, sent to the frame as they
  // change. A section, component or screen (live) sends only the props that
  // differ from the defaults, so its demo keeps everything else.
  const ctl = fx || live;
  const defaults = ctl ? Object.fromEntries(ctl.controls.map((c) => [c.prop, c.default])) : null;
  const [values, setValues] = useState(defaults);
  // Moving to another component in the sidebar keeps this panel mounted, so
  // its controls start again from the new page's defaults.
  const [shownSlug, setShownSlug] = useState(slug);
  if (shownSlug !== slug) { setShownSlug(slug); setValues(defaults); }
  const post = (data) => {
    const out = live && data.values ? { ...data, values: Object.fromEntries(Object.entries(data.values).filter(([k, v]) => v !== defaults[k])) } : data;
    try { ref.current?.contentWindow?.postMessage({ [live ? 'dlLive' : 'dlFx']: slug, ...out }, window.location.origin); } catch { /* frame not ready */ }
  };
  // A motion plays again once a changed control has come to rest (show).
  const setMany = (patch) => { const next = { ...values, ...patch }; setValues(next); post({ values: next, show: Boolean(motion) }); };
  const set = (prop, value) => setMany({ [prop]: value });
  const replay = () => post({ replay: true });
  const reset = () => { setValues(defaults); post({ values: defaults, replay: true }); };
  const send = () => { sendTheme(); if (ctl) post({ values }); };
  const [height, setHeight] = useState(startHeight);
  // The preview's width: null fills the stage; a number is a device size,
  // set from the buttons or by dragging the handle.
  const [width, setWidth] = useState(null);
  const phone = width != null && width < 600;
  const stageRef = useRef(null);
  const SIZES = [[null, 'Full'], [1280, 'Laptop'], [768, 'Tablet'], [390, 'Phone']];
  const clampWidth = (w) => Math.round(Math.max(320, Math.min(stageRef.current?.clientWidth || 4000, w)));
  const startDrag = (e) => {
    const stage = stageRef.current;
    if (!stage) return;
    e.preventDefault();
    const start = e.clientX;
    const w0 = width ?? stage.clientWidth;
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    const move = (ev) => setWidth(clampWidth(w0 + (ev.clientX - start) * 2));
    const up = () => { handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  };
  const keyDrag = (e) => {
    const step = e.shiftKey ? 64 : 16;
    const now = width ?? stageRef.current?.clientWidth ?? 1024;
    if (e.key === 'ArrowLeft') { e.preventDefault(); setWidth(clampWidth(now - step)); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); setWidth(clampWidth(now + step)); }
    else if (e.key === 'Home') { e.preventDefault(); setWidth(320); }
    else if (e.key === 'End') { e.preventDefault(); setWidth(null); }
  };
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
  // An effect fills its frame, so the frame cannot shrink by itself: after the
  // window changes size it is measured again from a small height.
  useEffect(() => {
    if (!fx) return undefined;
    const again = () => setHeight(startHeight);
    window.addEventListener('resize', again);
    return () => window.removeEventListener('resize', again);
  }, [fx, startHeight]);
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
  const replayIcon = <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M13.5 8a5.5 5.5 0 1 1-1.7-4" fill="none" stroke="currentColor" strokeWidth="1.75" /><path d="M12.2 1v3.4H8.8" fill="none" stroke="currentColor" strokeWidth="1.75" /></svg>;
  return (
    <div className="lb-show">
      <div className="lb-show-bar">
        <div className="lb-seg" role="tablist" aria-label="Preview or code" onKeyDown={onKeys}>
          {[['preview', 'Preview'], ['code', 'Code']].map(([key, text]) => (
            <button key={key} ref={tabRefs[key]} type="button" role="tab" id={`lb-tab-${key}`} aria-controls={`lb-panel-${key}`} aria-selected={tab === key} tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}>{text}</button>
          ))}
        </div>
        <div className="lb-show-tools">
          {app ? null : (
            <div className="lb-width" role="group" aria-label="Preview width">
              {SIZES.map(([w, label]) => (
                <button key={label} type="button" aria-pressed={width === w} onClick={() => { setWidth(w == null ? null : clampWidth(w)); setTab('preview'); }} title={w ? `${w}px wide` : 'Fill the stage'}>
                  {label === 'Full' ? <svg viewBox="0 0 18 14" width="18" height="14" aria-hidden="true"><rect x="1" y="1" width="16" height="10" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M6 13h6" stroke="currentColor" strokeWidth="1.6" /></svg>
                    : label === 'Laptop' ? <svg viewBox="0 0 18 14" width="18" height="14" aria-hidden="true"><rect x="3" y="2" width="12" height="8" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M1 12.5h16" stroke="currentColor" strokeWidth="1.6" /></svg>
                    : label === 'Tablet' ? <svg viewBox="0 0 14 16" width="14" height="16" aria-hidden="true"><rect x="1.5" y="1" width="11" height="14" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
                    : <svg viewBox="0 0 10 16" width="10" height="16" aria-hidden="true"><rect x="1" y="1" width="8" height="14" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>}
                  {label}
                </button>
              ))}
            </div>
          )}
          <a className="lb-open" href={`/library-preview/${slug}.html#${theme === 'yours' ? 'none' : theme}`} target="_blank" rel="noopener">Open on its own</a>
          <ThemeTabs />
        </div>
      </div>
      <BrandConnect />
      <div role="tabpanel" id="lb-panel-preview" aria-labelledby="lb-tab-preview" hidden={tab !== 'preview'}>
        <div ref={stageRef} className={`lb-stage${phone ? ' is-phone' : ''}${width != null ? ' is-sized' : ''}${app ? ' is-app' : ''}${fx ? ' is-fx' : ''}`}>
          <div className="lb-frame" style={app || width == null ? undefined : { width }}>
            <iframe ref={ref} onLoad={send} src={`/library-preview/${slug}.html#${fx ? 'dl' : 'none'}`} title={`${title}: live preview`} style={{ height: Math.min(height, phone ? 1400 : 4000) }} />
            {app ? null : (
              <div className="lb-handle" role="separator" aria-orientation="vertical" aria-label="Preview width" aria-valuemin={320} aria-valuemax={stageRef.current?.clientWidth || 1600} aria-valuenow={width ?? stageRef.current?.clientWidth ?? 0} tabIndex={0} onPointerDown={startDrag} onKeyDown={keyDrag} onDoubleClick={() => setWidth(null)} title="Drag to resize. Double-click to fill.">
                <span aria-hidden="true" />
              </div>
            )}
            {width != null && !app ? <span className="lb-px" aria-live="polite">{width} px</span> : null}
          </div>
          {fx ? <button type="button" className="lb-replay" onClick={replay} aria-label="Play it again" title="Play it again">{replayIcon}</button> : null}
        </div>
        {motion ? <div className="mo-under"><MotionPanel motion={motion} slug={slug} api={{ values, set, setMany, post, frame: ref }} /></div> : null}
        {ctl && ctl.controls.length && values ? <Controls fx={ctl} values={values} defaults={defaults} set={set} reset={reset} theme={theme} /> : null}
        {motion ? <MotionCode motion={motion} values={values} /> : null}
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

// The panel under an effect's preview: one cell for each thing the effect
// lets you set, and the component as it now stands. A slider's cell is its
// own track: the fill behind the label shows where the value sits.
const shown = (v) => (typeof v === 'number' ? String(Math.round(v * 1000) / 1000) : String(v));

function Controls({ fx, values, defaults, set, reset, theme }) {
  const changed = fx.controls.filter((c) => values[c.prop] !== defaults[c.prop]);
  const palette = fx.palette[theme] || {};
  const jsx = `<${fx.component}${changed.map((c) => ` ${c.prop}=${typeof values[c.prop] === 'string' ? JSON.stringify(values[c.prop]) : `{${shown(values[c.prop])}}`}`).join('')} />`;
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(jsx); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* clipboard unavailable */ }
  };
  return (
    <form className="lb-ctl" aria-label={`Settings for ${fx.name}`} onSubmit={(e) => e.preventDefault()}>
      <div className="lb-ctl-head">
        <h2>Customise</h2>
        <button type="button" className="lb-ctl-reset" onClick={reset} disabled={!changed.length}>Reset</button>
      </div>
      <div className="lb-ctl-list">
        {fx.controls.map((c) => {
          const id = `lb-ctl-${c.prop}`;
          const v = values[c.prop];
          const off = v !== defaults[c.prop] ? ' is-set' : '';
          if (c.type === 'range') return (
            <div key={c.prop} className={`lb-k lb-k-range${off}`} style={{ '--p': `${((v - c.min) / (c.max - c.min)) * 100}%` }}>
              <label htmlFor={id}>{c.label}</label><output htmlFor={id}>{shown(v)}</output>
              <input id={id} type="range" min={c.min} max={c.max} step={c.step} value={v} onChange={(e) => set(c.prop, Number(e.target.value))} />
            </div>
          );
          if (c.type === 'select') return (
            <div key={c.prop} className={`lb-k lb-k-select${off}`}>
              <label htmlFor={id}>{c.label}</label>
              <select id={id} value={String(v)} onChange={(e) => set(c.prop, c.options.find((o) => String(o.value) === e.target.value).value)}>
                {c.options.some((o) => String(o.value) === String(v)) ? null : <option value={String(v)}>From the site: {String(v)}</option>}
                {c.options.map((o) => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
              </select>
            </div>
          );
          if (c.type === 'toggle') return (
            <div key={c.prop} className={`lb-k lb-k-toggle${off}`}>
              <label htmlFor={id}>{c.label}</label>
              <input id={id} type="checkbox" role="switch" checked={v} onChange={(e) => set(c.prop, e.target.checked)} />
            </div>
          );
          if (c.type === 'colour') return (
            <fieldset key={c.prop} className={`lb-k lb-k-colour${off}`}>
              <legend>{c.label}</legend>
              <div>
                {c.options.map((o) => {
                  const name = String(o.value).match(/^var\((--[\w-]+)\)$/);
                  const paint = name ? palette[name[1]] : null;
                  return (
                    <label key={o.value} title={o.label}>
                      <input type="radio" name={id} checked={v === o.value} onChange={() => set(c.prop, o.value)} />
                      <span><i style={paint ? { background: paint } : undefined} aria-hidden="true" /><b>{o.label}</b></span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
          return (
            <div key={c.prop} className={`lb-k lb-k-text${off}`}>
              <label htmlFor={id}>{c.label}</label>
              <input id={id} type="text" value={v} maxLength={120} autoComplete="off" spellCheck={false} onChange={(e) => set(c.prop, e.target.value)} />
            </div>
          );
        })}
      </div>
      <div className="lb-ctl-foot">
        <pre tabIndex={0} aria-label="The component with these settings"><code>{jsx}</code></pre>
        <button type="button" className="lb-ctl-copy" onClick={copy}><span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span></button>
      </div>
    </form>
  );
}

// The list down the side of an item's page: everything of the same kind, by
// group, with a box to narrow it. The open item is marked and scrolled into
// view inside the list, without moving the page.
export function SideList({ groups, current, label, all }) {
  const [q, setQ] = useState('');
  const box = useRef(null);
  useEffect(() => {
    const el = box.current?.querySelector('[aria-current="page"]');
    if (el && box.current) box.current.scrollTop = Math.max(0, el.offsetTop - box.current.clientHeight / 2);
  }, []);
  const want = q.trim().toLowerCase();
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const found = groups.map((g) => ({ ...g, items: want ? g.items.filter((x) => x.name.toLowerCase().includes(want)) : g.items })).filter((g) => g.items.length);
  return (
    <nav className="lb-side" aria-label={label}>
      <a className="lb-side-all" href={all}>All {label.toLowerCase()}</a>
      <label className="lb-sr" htmlFor="lb-side-q">Filter {label.toLowerCase()}</label>
      <input id="lb-side-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Filter ${total} ${label.toLowerCase()}`} autoComplete="off" spellCheck={false} />
      <div className="lb-side-list" ref={box}>
        {found.length ? found.map((g) => (
          <div key={g.group}>
            <h2>{g.group}</h2>
            <ul>
              {g.items.map((x) => (
                <li key={x.slug}><a href={`/library/${x.slug}`} aria-current={x.slug === current ? 'page' : undefined}>{x.name}{x.isNew ? <em>New</em> : null}</a></li>
              ))}
            </ul>
          </div>
        )) : <p>Nothing called that.</p>}
      </div>
    </nav>
  );
}

// One card in a grid. It shows a picture of the preview (taken when the
// library is built), so a page of cards loads no frames at all. A moving item
// (an effect or a motion) goes live while it is pointed at or its link has
// focus; on a touch screen, while it is near the middle of the screen. At
// most three are live at once, and a card that stops being live drops its
// frame and shows the picture again. With reduced motion nothing starts by
// itself: the card has a Play button. A still item only needs a frame when
// the previews are fitted to something other than the stock theme.
const MAX_LIVE = 3;
const liveNow = [];
function claim(entry) {
  const at = liveNow.findIndex((x) => x.id === entry.id);
  if (at >= 0) liveNow.splice(at, 1);
  liveNow.push(entry);
  while (liveNow.length > MAX_LIVE) liveNow.shift().stop();
}
function release(id) {
  const at = liveNow.findIndex((x) => x.id === id);
  if (at >= 0) liveNow.splice(at, 1);
}
const media = (q) => typeof window !== 'undefined' && window.matchMedia(q).matches;

export function Card({ section, tag = null, isNew = false, plain = false }) {
  const moving = ['fx', 'motion'].includes(section.from || section.kind);
  const { theme, brand } = useTheme();
  const fitted = !moving && theme !== 'none' && !(theme === 'yours' && !brand);
  const { ref, send } = useFrame(section.slug, moving ? 'dl' : null);
  const thumb = useRef(null);
  const queued = useRef(0);
  const [live, setLive] = useState(false);
  const [seen, setSeen] = useState(false);
  const [calm, setCalm] = useState(false);
  const [ready, setReady] = useState(false);
  const id = section.slug;
  const start = () => { claim({ id, stop: () => setLive(false) }); setLive(true); };
  const stop = () => { release(id); setLive(false); };
  useEffect(() => { setCalm(media('(prefers-reduced-motion: reduce)')); return () => release(id); }, [id]);
  // Touch screens have no hover: the cards nearest the middle of the screen play.
  useEffect(() => {
    if (!moving || !thumb.current || media('(hover: hover)') || media('(prefers-reduced-motion: reduce)')) return undefined;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { rootMargin: '-38% 0px -38% 0px' });
    io.observe(thumb.current);
    return () => io.disconnect();
  }, [moving]); // eslint-disable-line react-hooks/exhaustive-deps
  // A fitted still card loads its frame only while it is on screen.
  useEffect(() => {
    if (!fitted || !thumb.current) { setSeen(false); return undefined; }
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: '200px 0px' });
    io.observe(thumb.current);
    return () => io.disconnect();
  }, [fitted]);
  const framed = moving ? live : fitted && seen;
  useEffect(() => { if (!framed) setReady(false); }, [framed]);
  const post = (data) => {
    try { ref.current?.contentWindow?.postMessage({ dlFx: section.slug, ...data }, window.location.origin); } catch { /* frame not ready */ }
  };
  const onMove = (e) => {
    const { clientX, clientY } = e;
    if (!live || queued.current) return;
    queued.current = requestAnimationFrame(() => {
      queued.current = 0;
      const box = thumb.current?.getBoundingClientRect();
      if (!box) return;
      const x = (clientX - box.left) / box.width;
      const y = (clientY - box.top) / box.height;
      post({ pointer: x >= 0 && x <= 1 && y >= 0 && y <= 1 ? { x, y } : null });
    });
  };
  const auto = moving && !calm;
  const hover = auto ? { onPointerEnter: (e) => { if (e.pointerType === 'mouse') start(); }, onPointerMove: onMove, onPointerLeave: (e) => { if (e.pointerType === 'mouse') stop(); }, onFocus: start, onBlur: stop } : {};
  const poster = section.poster;
  return (
    <li className="lb-card" {...hover}>
      <span className={moving ? 'lb-thumb lb-thumb-live' : section.kind === 'app' ? 'lb-thumb lb-thumb-app' : 'lb-thumb'} ref={thumb}>
        {poster ? <img src={`/library-poster/${section.slug}.webp?v=${poster.v}`} width={poster.w} height={poster.h} alt="" loading="lazy" decoding="async" style={ready && !moving ? { visibility: 'hidden' } : undefined} /> : null}
        {framed ? <iframe ref={ref} onLoad={() => { if (!moving) send(); setReady(true); }} src={`/library-preview/${section.slug}.html?${moving ? 'thumb#dl' : 'static#none'}`} title={`${section.name}: preview`} tabIndex={-1} scrolling="no" aria-hidden="true" inert={moving ? true : undefined} style={ready ? undefined : { opacity: 0 }} /> : null}
        {moving && calm ? <button type="button" className="lb-play" aria-pressed={live} onClick={() => (live ? stop() : start())}>{live ? 'Stop' : 'Play'}<span className="lb-sr"> {section.name}</span></button> : null}
      </span>
      <h3><a href={`/library/${section.slug}`}>{section.name}</a>{isNew ? <span className="lb-new">New</span> : null}{tag ? <span className="lb-tag">{tag}</span> : null}</h3>
      {plain ? <p>{section.group}</p> : <p>{section.summary}</p>}
    </li>
  );
}

// Small drawings for the group buttons in the gallery's sidebar.
const GROUP_ICONS = {
  all: <path d="M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z" />,
  Text: <path d="M3 3h10M8 3v10M6 13h4" />,
  'Motion and interaction': <path d="M3 2l9 5-4 1.5L6.5 13z" />,
  Backgrounds: <path d="M2 11c2-3 4 3 6 0s4 3 6 0M2 6c2-3 4 3 6 0s4 3 6 0" />,
  'Page showpieces': <path d="M2 3h12v8H2zM5 14h6M8 11v3" />,
  'Animated components': <path d="M3 5l5-3 5 3v6l-5 3-5-3zM3 5l5 3 5-3M8 8v6" />,
  'Onboarding and sign in': <path d="M9 2H4v12h5M7 8h7M11.5 5.5L14 8l-2.5 2.5" />,
  Home: <path d="M2.5 7.5L8 3l5.5 4.5M4 6.5V13h8V6.5" />,
  'Lists and search': <path d="M2 4h12M2 8h8M2 12h5M12.5 12.5l1.5 1.5M11.5 13a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />,
  Detail: <path d="M4.5 1.5h7v13h-7zM7 12.5h2" />,
  'Shopping and payments': <path d="M2 4.5h12v8H2zM2 7.5h12" />,
  Messaging: <path d="M2.5 3h11v7.5H7L4 13v-2.5H2.5z" />,
  'Profile and settings': <path d="M8 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 13.5a5 5 0 0 1 10 0" />,
  States: <path d="M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM8 5.5v3M8 10.5h.01" />,
  'Curves and springs': <path d="M2 13C6 13 5 3 14 3" />,
  'Enter and exit': <path d="M2 8h8M7 5l3 3-3 3M13 3v10" />,
  'Press, hover and focus': <path d="M4 4h8v8H4zM2 2l1.5 1.5M14 2l-1.5 1.5M2 14l1.5-1.5M14 14l-1.5-1.5" />,
  Overlays: <path d="M2 2h9v9H2zM5 5h9v9H5z" />,
  'Sheets and toasts': <path d="M2 2h12v12H2zM2 9h12M6 11.5h4" />,
  'Layout and shared elements': <path d="M2 2h5v5H2zM9 9h5v5H9zM7 7l2 2" />,
  Lists: <path d="M2 4h12M2 8h12M2 12h12" />,
  'Tabs and form controls': <path d="M1.5 5h13v6h-13zM11 8a1 1 0 1 0 0 .01" />,
  'Numbers and loading': <path d="M8 2a6 6 0 1 0 6 6M8 5v3l2 2" />,
  'Drag, gesture and scroll': <path d="M8 2v12M5 5l3-3 3 3M5 11l3 3 3-3" />,
  'Taps and clicks': <path d="M6 7V3.5a1.25 1.25 0 0 1 2.5 0V7l3 .8a1.5 1.5 0 0 1 1.1 1.7L12 13.5H6.5L4 10.5a1.2 1.2 0 0 1 2-1.4z" />,
  'Toggles and controls': <path d="M1.5 5.5h13v5h-13zM10 8a1 1 0 1 0 0 .01M2 2.5h5M2 13.5h8" />,
  Feedback: <path d="M3 8.5l3 3 7-7" />,
  Notifications: <path d="M4 11V7a4 4 0 0 1 8 0v4l1.5 1.5h-11zM6.5 14h3" />,
  Transitions: <path d="M2 6h9M8 3l3 3-3 3M14 10H5M8 13l-3-3 3-3" />,
  Moments: <path d="M8 2l1.6 3.8L13.5 6l-3 2.6.9 4L8 10.6 4.6 12.6l.9-4L2.5 6l3.9-.2z" />,
  'Premium sections': <path d="M2 3h12v10H2zM2 6h12M8 8.2l.8 1.6 1.7.2-1.2 1.2.3 1.7L8 12.1l-1.6.8.3-1.7-1.2-1.2 1.7-.2z" />,
  'Scroll scenes': <path d="M5 2h6v12H5zM8 4.5v3M6.5 6 8 7.5 9.5 6" />,
  WebGL: <path d="M8 1.5l5.5 3.2v6.6L8 14.5l-5.5-3.2V4.7zM2.5 4.7 8 8l5.5-3.3M8 8v6.5" />,
  Fluid: <path d="M8 2c2.5 3 4.5 5.4 4.5 8a4.5 4.5 0 0 1-9 0C3.5 7.4 5.5 5 8 2z" />,
  'Light streaks': <path d="M2 12L12 2M5 14l9-9M2 7l5-5" />,
  Mesh: <path d="M2 2h12v12H2zM2 7c4 1 8-1 12 1M7 2c1 4-1 8 1 12" />,
  'Aurora and glow': <path d="M3 13c0-6 2-10 5-11 3 1 5 5 5 11M5.5 13c0-4 1-7 2.5-8 1.5 1 2.5 4 2.5 8" />,
  Linear: <path d="M2 14L14 2M2 9l7-7M7 14l7-7" />,
  'Conic and beams': <path d="M8 8L8 2A6 6 0 1 1 2.8 11M8 8l5.2 3" />,
  'Grain and texture': <path d="M3 3h.01M7 3h.01M11 3h.01M5 6h.01M9 6h.01M13 6h.01M3 9h.01M7 9h.01M11 9h.01M5 12h.01M9 12h.01M13 12h.01" />,
  'Text and borders': <path d="M2 2h12v12H2zM5 11l3-6 3 6M6 9h4" />,
  AI: <path d="M7 2c.4 3 1.6 4.6 5 5-3.4.4-4.6 2-5 5-.4-3-1.6-4.6-5-5 3.4-.4 4.6-2 5-5zM12.5 10.5v3.5M10.75 12.25h3.5" />,
};
const icon = (key) => <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{GROUP_ICONS[key] || <circle cx="8" cy="8" r="4.5" />}</svg>;

// The index, as a gallery: a sidebar (what kind, which group, a filter box,
// every item by name), a grid of large live cards, and a rail with the pack
// and the sponsors. A search looks through every kind at once. Cards that do
// not match are hidden, not removed, so their previews are not loaded again.
export function Gallery({ kinds, groups, items, sponsors }) {
  const [kind, setKind] = useState((kinds.find((k) => k.key === 'fx') || kinds[kinds.length - 1]).key);
  const [group, setGroup] = useState('all');
  const [sort, setSort] = useState('new');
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
    const fromHash = () => { const h = window.location.hash.slice(1); const k = h === 'section' ? 'ui' : h; if (kinds.some((x) => x.key === k)) { setKind(k); setGroup('all'); } };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [kinds]);
  // The search takes a description in the person's own words ("the thing that
  // slides up from the bottom") and ranks the whole library against it.
  // The search code and its index are only fetched and built when someone
  // goes to search; until they arrive, a plain word match stands in.
  const [finder, setFinder] = useState(null);
  const wanted = useRef(false);
  const wake = () => { if (wanted.current) return; wanted.current = true; import('../../lib/library/search.js').then((m) => setFinder({ search: m.search, index: m.buildIndex(items) })).catch(() => { wanted.current = false; }); };
  const asked = useDeferredValue(q).trim();
  const searching = asked.length > 0;
  useEffect(() => { if (searching) wake(); });
  const rank = useMemo(() => {
    if (!asked) return new Map();
    if (finder) return new Map(finder.search(finder.index, asked, 12).map((r, i) => [r.item.slug, i]));
    const words = asked.toLowerCase().split(/\s+/).filter(Boolean);
    return new Map(items.filter((s) => words.every((w) => `${s.name} ${s.group} ${s.summary}`.toLowerCase().includes(w))).map((s, i) => [s.slug, i]));
  }, [finder, asked, items]);
  const current = kinds.find((k) => k.key === kind);
  const mine = groups.filter((g) => g.kind === kind);
  const matches = (s) => (searching ? rank.has(s.slug) : s.kind === kind && (group === 'all' || s.group === group));
  const shown = items.filter(matches);
  // Only the cards being shown exist, and a long list arrives a screen at a time.
  const STEP = 12;
  const [limit, setLimit] = useState(STEP);
  const more = useRef(null);
  useEffect(() => { setLimit(STEP); }, [kind, group, q, sort]);
  // More arrive when the end of the list is near, or already behind (a jump
  // to the bottom of the page must not leave the list short).
  useEffect(() => {
    let queued = 0;
    const check = () => { queued = 0; if (more.current && more.current.getBoundingClientRect().top < window.innerHeight + 600) setLimit((n) => n + STEP); };
    const onScroll = () => { if (!queued) queued = requestAnimationFrame(check); };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { cancelAnimationFrame(queued); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  });
  const order = sort === 'az' ? [...items].sort((a, b) => a.name.localeCompare(b.name)) : [...items].sort((a, b) => Number(b.isNew) - Number(a.isNew));
  const pick = (k) => { setKind(k); setGroup('all'); setQ(''); };
  const clear = () => { setGroup('all'); setQ(''); };
  const state = searching ? `Searching everything: ${shown.length} closest` : group === 'all' ? 'Viewing all' : `Viewing ${group}`;
  return (
    <section aria-labelledby="lg-h" className="lg">
      <aside className="lg-side" aria-label="Browse the library">
        <div className="lg-kinds" role="group" aria-label="What to show">
          {kinds.map((k) => <button key={k.key} type="button" aria-pressed={!searching && k.key === kind} onClick={() => pick(k.key)}>{k.short}<span>{k.count}</span></button>)}
        </div>
        <p className="lg-state" role="status">{state}</p>
        <div className="lg-icons" role="group" aria-label={`Show one group of ${current.lower}`}>
          <button type="button" aria-pressed={group === 'all'} aria-label="All" title="All" onClick={() => setGroup('all')}>{icon('all')}</button>
          {mine.map((g) => <button key={g.group} type="button" aria-pressed={group === g.group} aria-label={g.group} title={g.group} onClick={() => { setGroup(g.group); setQ(''); }}>{icon(g.group)}</button>)}
        </div>
        <label className="lg-filter">
          <span className="lb-sr">Filter the library</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Filter ${current.count} ${current.lower}…`} autoComplete="off" spellCheck={false} />
        </label>
        <nav className="lg-links" aria-label="About the library">
          <a href="#lb-intro">Introduction</a>
          <a href="#lb-install">Installation</a>
          <a href="/library/credits">Credits</a>
        </nav>
        <nav className="lg-links lg-paid" aria-label="The pack">
          <a href="/packs">Website pack</a>
          <a href="#ui" onClick={() => pick('ui')}>Components</a>
        </nav>
        <nav className="lg-list" aria-label={`All ${current.lower}`}>
          {mine.map((g) => (
            <div key={g.group}>
              <h3>{g.group}</h3>
              <ul>{items.filter((s) => s.kind === kind && s.group === g.group).map((s) => <li key={s.slug}><a href={`/library/${s.slug}`}>{s.name}</a></li>)}</ul>
            </div>
          ))}
        </nav>
      </aside>

      <div className="lg-main">
        <div className="lg-top">
          <div>
            <h2 id="lg-h">{searching ? 'Closest matches' : current.label}</h2>
            <p className="lg-count">{searching ? `${shown.length} of ${items.length}, best first` : group === 'all' ? `${current.count} ${current.lower}` : `${shown.length} of ${current.count}`}{searching || group !== 'all' ? <> <button type="button" onClick={clear}>Show all</button></> : null}</p>
          </div>
          <div className="lg-tools">
            <label className="lg-search lg-describe">
              <span className="lb-sr">Search the whole library</span>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="7" cy="7" r="4.75" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M10.6 10.6 14 14" stroke="currentColor" strokeWidth="1.5" /></svg>
              <input ref={input} type="search" value={q} onChange={(e) => setQ(e.target.value)} onFocus={wake} onKeyDown={(e) => { if (e.key === 'Escape' && q) { e.preventDefault(); setQ(''); } }} placeholder="Describe what you need" autoComplete="off" spellCheck={false} />
              <kbd aria-hidden="true">/</kbd>
            </label>
            <label className="lg-select"><span className="lb-sr">Group</span>
              <select value={group} onChange={(e) => { setGroup(e.target.value); setQ(''); }}>
                <option value="all">All groups</option>
                {mine.map((g) => <option key={g.group} value={g.group}>{g.group} ({g.count})</option>)}
              </select>
            </label>
            <label className="lg-select"><span className="lb-sr">Sort</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="new">Newest</option>
                <option value="az">A to Z</option>
              </select>
            </label>
          </div>
        </div>
        {kind !== 'fx' && kind !== 'motion' && kind !== 'sound' && kind !== 'gradient' && !searching ? <><ThemeTabs /><BrandConnect /></> : null}
        {kind === 'sound' && !searching ? <SoundBar /> : null}
        {kind === 'gradient' && !searching ? <GradientBar /> : null}
        <ul className="lb-grid lg-grid">
          {(searching ? [...shown].sort((a, b) => rank.get(a.slug) - rank.get(b.slug)) : order.filter(matches)).slice(0, limit).map((s) => (s.kind === 'sound' ? <SoundCard key={s.slug} item={s} plain isNew={s.isNew} tag={searching ? 'sound' : null} /> : s.kind === 'gradient' ? <GradientCard key={s.slug} item={s} isNew={s.isNew} tag={searching ? 'gradient' : null} /> : <Card key={s.slug} section={s} plain isNew={s.isNew} tag={searching ? kinds.find((k) => k.key === s.kind).one : null} />))}
        </ul>
        {shown.length > limit ? <div ref={more} className="lg-more-cards" aria-hidden="true" /> : null}
        {shown.length === 0 ? <p className="lb-empty">Nothing close to “{q.trim()}”. Say what it does, in any words: {['slides up from the bottom', 'numbers that count up', 'wiggle when the password is wrong'].map((x, i) => <span key={x}>{i ? ', ' : ''}<button type="button" onClick={() => setQ(x)}>{x}</button></span>)}. <button type="button" onClick={clear}>Clear</button></p> : null}
      </div>

      <aside className="lg-rail" aria-label="About the library and its sponsors">
        <div className="lg-promo">
          <h2>All of it is free</h2>
          <p>Every item comes with its source and one command that installs it. If it saves you time, a star helps other people find it.</p>
          <a className="lg-btn" href="https://github.com/Manavarya09/design-extract" target="_blank" rel="noreferrer">Star on GitHub</a>
        </div>
        <div className="lg-sponsors">
          <h2>Sponsors</h2>
          <ul>
            {sponsors.map((sp) => (
              <li key={sp.name}>
                <a href={sp.href} target="_blank" rel="sponsored noopener">
                  <img src={sp.logo} alt="" width="24" height="24" loading="lazy" decoding="async" />
                  <span><b>{sp.name}</b>{sp.line}</span>
                </a>
              </li>
            ))}
          </ul>
          <a className="lg-more" href="/sponsors">Become a sponsor</a>
        </div>
      </aside>
    </section>
  );
}

// The command that applies the chosen brand's fitting.
export function FitCommand({ base }) {
  const { theme, themes, brand } = useTheme();
  const t = themes.find((x) => x.key === theme);
  if (t && t.key === 'dl') return <p className="lb-note">The dark stage is designlang’s own. Pick a brand to see its fitting.</p>;
  if (t && t.key === 'yours') {
    if (!brand) return <p className="lb-note">Enter your site’s address above the previews to see its fitting here.</p>;
    const css = `:root {\n${Object.entries(brand.vars).map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}`;
    return (
      <>
        <pre className="lb-yours-css" tabIndex={0} aria-label={`The fitting for ${brand.host}, as CSS`}><code>{css}</code></pre>
        <p className="lb-note">The fitting for {brand.host}: paste it into your stylesheet after the shadcn/ui theme. {brand.fontNote}.</p>
      </>
    );
  }
  return (
    <>
      <p className="lb-note">“Not fitted” is the stock shadcn/ui theme. There is nothing to install for it. An example fitting, read from stripe.com:</p>
      <CopyCmd cmd={`npx shadcn@latest add ${base}/theme-stripe.json`} />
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
