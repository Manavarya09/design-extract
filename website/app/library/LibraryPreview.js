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
    <div className="pk-tabs lb-tabs" role="group" aria-label={label}>
      {themes.map((t) => (
        <button key={t.key} type="button" aria-pressed={t.key === theme} className={t.key === theme ? 'is-on' : ''} onClick={() => setTheme(t.key)}>
          {t.host ? <><span className="pk-tab-sw" style={{ background: t.accent }} aria-hidden />{t.host}</> : 'Not fitted'}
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

// The full preview on a section page: fits its content, and can be narrowed
// to a phone so the section's own breakpoints take effect.
export function Preview({ slug, title, startHeight = 520 }) {
  const { ref, send } = useFrame(slug);
  const [height, setHeight] = useState(startHeight);
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin !== window.location.origin || e.source !== ref.current?.contentWindow) return;
      if (e.data?.dlPreview === slug && e.data.height > 0) setHeight(e.data.height);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [slug, ref]);
  return (
    <div className="lb-preview">
      <div className="lb-bar">
        <ThemeTabs />
        <div className="lb-width" role="group" aria-label="Preview width">
          <button type="button" aria-pressed={!phone} className={!phone ? 'is-on' : ''} onClick={() => setPhone(false)}>Full width</button>
          <button type="button" aria-pressed={phone} className={phone ? 'is-on' : ''} onClick={() => setPhone(true)}>Phone, 360px</button>
        </div>
      </div>
      <div className={`lb-stage${phone ? ' is-phone' : ''}`}>
        <iframe ref={ref} onLoad={send} src={`/library-preview/${slug}.html#stripe`} title={`${title}: live preview`} style={{ height: Math.min(height, phone ? 1400 : 4000) }} />
      </div>
    </div>
  );
}

// A small picture of a section for the index: the same page at a quarter
// size, without its script.
export function Thumb({ slug, title }) {
  const { ref, send } = useFrame(slug);
  return (
    <span className="lb-thumb" aria-hidden="true">
      <iframe ref={ref} onLoad={send} src={`/library-preview/${slug}.html?static#stripe`} title={`${title}: preview`} loading="lazy" tabIndex={-1} scrolling="no" />
    </span>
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
        <caption>Lowest contrast ratio found in the rendered section, at 1280px and 360px wide</caption>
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

export function CopySource({ code }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" className="lb-copy" onClick={async () => {
      try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* clipboard unavailable */ }
    }}>
      <span aria-live="polite">{copied ? 'Copied' : 'Copy the source'}</span>
    </button>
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
