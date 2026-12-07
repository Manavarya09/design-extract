'use client';

// A Font intelligence report: summary, type-pairing roles, and one card per
// font with its licence badge, name-table facts and, for Pro, the three closest
// free alternatives side by side with the original and a copy-CSS button.
//
// The original is drawn from Google Fonts only when it is an open source Google
// family. Any other font is drawn from the viewer's own installed copy; its file
// is never loaded from our pages.

import { useEffect, useMemo, useState } from 'react';
import './fonts.css';

const LICENCE_TEXT = { open: 'Open source', adobe: 'Adobe Fonts', commercial: 'Commercial', unknown: 'Licence unknown' };

const SAMPLE = { heading: 'Sphinx of black quartz, judge my vow', body: 'The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs, then read it all again at a smaller size.' };

function cssFamily(name) {
  return `"${String(name).replace(/["\\]/g, '')}"`;
}

// Load a Google Fonts stylesheet once per page.
function useStylesheet(href) {
  useEffect(() => {
    if (!href || document.head.querySelector(`link[data-ft="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.dataset.ft = href;
    document.head.appendChild(link);
  }, [href]);
}

// A copy of the alternative's @font-face rules, renamed and given the size and
// metric overrides, so the specimen can show the swap exactly as the CSS does it.
function useFitFace(alt, enabled) {
  const [name, setName] = useState(null);
  useEffect(() => {
    if (!enabled || !alt?.cssUrl) return undefined;
    let cancelled = false;
    const fitName = `${alt.family} Specimen Fit`;
    const o = alt.overrides;
    fetch(alt.cssUrl).then((r) => (r.ok ? r.text() : Promise.reject(new Error('css')))).then((text) => {
      if (cancelled) return;
      const rules = text
        .replace(/font-family:\s*['"][^'"]+['"]/g, `font-family: ${cssFamily(fitName)}`)
        .replace(/\}/g, `size-adjust:${o.sizeAdjust}%;ascent-override:${o.ascentOverride}%;descent-override:${o.descentOverride}%;line-gap-override:${o.lineGapOverride}%;}`);
      let tag = document.head.querySelector(`style[data-ft-fit="${fitName}"]`);
      if (!tag) {
        tag = document.createElement('style');
        tag.dataset.ftFit = fitName;
        document.head.appendChild(tag);
      }
      tag.textContent = rules;
      setName(fitName);
    }).catch(() => { if (!cancelled) setName(null); });
    return () => { cancelled = true; };
  }, [alt, enabled]);
  return name;
}

export function CopyButton({ text, label = 'Copy CSS' }) {
  const [state, setState] = useState('idle');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('done');
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        setState(ok ? 'done' : 'failed');
      } catch { setState('failed'); }
    }
    setTimeout(() => setState('idle'), 2000);
  };
  return (
    <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={copy} aria-live="polite">
      {state === 'done' ? 'Copied' : state === 'failed' ? 'Copy failed' : label}
    </button>
  );
}

function Sample({ family, weight = 400 }) {
  return (
    <div className="ft-spec-sample" style={{ fontFamily: `${cssFamily(family)}, system-ui, sans-serif` }}>
      <div className="ft-spec-glyphs" aria-hidden style={{ fontWeight: weight }}>Aa Gg</div>
      <h4 style={{ fontWeight: 600 }}>{SAMPLE.heading}</h4>
      <p style={{ fontWeight: weight }}>{SAMPLE.body}</p>
    </div>
  );
}

// Whether the viewer's device has a family installed (fonts we do not serve can
// only be shown that way). null while checking.
function useInstalled(names, enabled) {
  const [found, setFound] = useState(null);
  const key = names.join('|');
  useEffect(() => {
    if (!enabled) return;
    let hit = null;
    try {
      for (const n of key.split('|')) if (n && document.fonts.check(`16px ${cssFamily(n)}`) && localDiffers(n)) { hit = n; break; }
    } catch { /* treat as missing */ }
    setFound(hit || false);
  }, [key, enabled]);
  return found;
}

// document.fonts.check() is true for any name when no web font is pending, so
// compare a rendered width with the generic fallback to see whether the family exists.
function localDiffers(name) {
  const c = document.createElement('canvas').getContext('2d');
  if (!c) return false;
  const probe = 'mmmmmmmmmmlli WQ@#';
  return ['monospace', 'serif'].some((fallback) => {
    c.font = `72px ${fallback}`;
    const base = c.measureText(probe).width;
    c.font = `72px ${cssFamily(name)}, ${fallback}`;
    return c.measureText(probe).width !== base;
  });
}

function OriginalSpecimen({ font }) {
  useStylesheet(font.specimen.original.cssUrl);
  const local = font.specimen.original.source === 'installed';
  const names = [font.displayName, font.nameTable?.family, font.family].filter(Boolean);
  const installed = useInstalled([...new Set(names)], local);
  const name = font.displayName || font.family;
  return (
    <div className="ft-spec is-original">
      <div className="ft-spec-head"><b>{name}</b><small>Original</small></div>
      {local && installed === false ? (
        <div className="ft-spec-sample ft-spec-missing" role="note">
          <p><b>{name}</b> is not installed on this device, and designlang does not serve its file, so it cannot be drawn here.</p>
          <p>The alternatives beside it are sized to its measured metrics, so they show the space it takes.</p>
        </div>
      ) : <Sample family={local ? installed || name : font.family} />}
      <p className="ft-spec-note">
        {local
          ? installed ? 'Shown from the copy installed on your device. designlang does not serve this font.' : 'Not served by designlang.'
          : 'Loaded from Google Fonts.'}
      </p>
    </div>
  );
}

function AlternativeSpecimen({ alt, original, fit }) {
  useStylesheet(alt.cssUrl);
  const fitName = useFitFace(alt, fit);
  const family = fit && fitName ? fitName : alt.family;
  const natural = Math.round((100 / alt.overrides.sizeAdjust - 1) * 1000) / 10;
  return (
    <div className="ft-spec">
      <div className="ft-spec-head"><b>{alt.family}</b><small>{alt.usual ? 'Usual pick, ' : ''}{alt.score}% metric match</small></div>
      <Sample family={family} />
      <ul className="ft-spec-reasons">{alt.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
      <p className="ft-spec-note">
        {fit
          ? `Sized to ${original}: size-adjust ${alt.overrides.sizeAdjust}%, same line height.`
          : `Natural size: text is ${natural > 0 ? '+' : ''}${natural}% wide next to ${original}.`}
      </p>
      <div className="ft-spec-actions">
        <CopyButton text={alt.css} />
        <a className="vt-btn vt-btn-quiet vt-btn-sm" href={alt.url} target="_blank" rel="noreferrer">Get the font</a>
      </div>
    </div>
  );
}

function Alternatives({ font }) {
  const [fit, setFit] = useState(true);
  const [showCss, setShowCss] = useState(null);
  if (!font.alternatives.length) return font.alternativesNote ? <p className="vt-note">{font.alternativesNote}</p> : null;
  const shown = font.alternatives.find((a) => a.family === showCss);
  return (
    <section aria-label={`Free alternatives to ${font.family}`} className="vt-stack">
      <div className="ft-font-top">
        <h4 style={{ margin: 0, fontSize: 16, color: 'var(--navy)' }}>Closest free alternatives</h4>
        <div className="ft-switch" role="group" aria-label="Specimen sizing">
          <button type="button" className="ft-seg" aria-pressed={fit} onClick={() => setFit(true)}>Matched to original</button>
          <button type="button" className="ft-seg" aria-pressed={!fit} onClick={() => setFit(false)}>Natural size</button>
        </div>
      </div>
      <div className="ft-specimens">
        <OriginalSpecimen font={font} />
        {font.alternatives.map((a) => <AlternativeSpecimen key={a.family} alt={a} original={font.displayName || font.family} fit={fit} />)}
      </div>
      <div className="ft-switch" role="group" aria-label="Show the CSS for">
        {font.alternatives.map((a) => (
          <button key={a.family} type="button" className="ft-seg" aria-pressed={showCss === a.family} onClick={() => setShowCss(showCss === a.family ? null : a.family)}>
            CSS for {a.family}
          </button>
        ))}
      </div>
      {shown && <pre className="ft-css" tabIndex={0}>{shown.css}</pre>}
    </section>
  );
}

function Facts({ font }) {
  const nt = font.nameTable;
  const rows = [
    ['Served by', font.provider?.label || (font.hosting === 'self-hosted' ? 'The site itself' : font.hosting === 'local' ? 'The visitor\'s device' : 'Unknown')],
    ['CSS name', (font.cssFamilies || [font.family]).join(', ')],
    font.subsets?.length > 0 && ['Script subsets', `${font.subsets.length} (${font.subsets.slice(0, 4).join(', ')}${font.subsets.length > 4 ? '…' : ''})`],
    nt?.family && ['Name in the file', `${nt.family}${nt.subfamily ? ` ${nt.subfamily}` : ''}`],
    nt?.version && ['Version', nt.version.replace(/^Version\s*/i, '')],
    nt?.foundry && ['Foundry', nt.foundry],
    nt?.designer && ['Designer', nt.designer],
    font.variable && ['Variable axes', font.axes.map((a) => `${a.tag} ${a.min} to ${a.max}`).join(', ')],
    font.weights?.length && ['Weights used', font.weights.join(', ')],
  ].filter(Boolean);
  return (
    <dl className="ft-facts">
      {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
    </dl>
  );
}

const REASON_TEXT = {
  blocked: 'not fetched (address not allowed)', too_large: 'file is over the size cap', timeout: 'timed out',
  network: 'download failed', unreadable: 'not a readable font file', not_sampled: 'not sampled',
};

function Files({ files }) {
  const failed = files.filter((f) => !f.analysed && f.reason && f.reason !== 'not_sampled');
  if (!failed.length) return null;
  return (
    <ul className="ft-files">
      {failed.map((f) => <li key={f.host + f.file}><code>{f.file || f.host}</code>: {REASON_TEXT[f.reason] || (f.reason?.startsWith('http_') ? `server answered ${f.reason.slice(5)}` : f.reason)}</li>)}
    </ul>
  );
}

function FontCard({ font, pro }) {
  const lic = font.licence;
  return (
    <article className="vt-card ft-font" aria-labelledby={`ft-${font.family}`}>
      <div className="ft-font-top">
        <h3 id={`ft-${font.family}`}>{font.displayName || font.family}</h3>
        {lic && <span className={`ft-badge ft-badge-${lic.kind}`}>{LICENCE_TEXT[lic.kind]}{lic.licence && lic.kind === 'open' ? `, ${lic.licence}` : ''}</span>}
      </div>
      <Facts font={font} />
      <Files files={font.files} />
      {lic && (
        <>
          {lic.evidence.length > 0 && <ul className="ft-evidence">{lic.evidence.map((e) => <li key={e}>{e}</li>)}</ul>}
          {lic.embedding?.restricted && <p className="ft-verify">The file marks embedding as restricted.</p>}
          <p className="ft-verify">{lic.note} Confidence: {lic.confidence}.{lic.foundryUrl ? <> Foundry page in the file: <a href={lic.foundryUrl} target="_blank" rel="noreferrer noopener">{lic.foundryUrl}</a>.</> : null}</p>
        </>
      )}
      {pro && <Alternatives font={font} />}
    </article>
  );
}

function Roles({ roles }) {
  const items = [['Headings', roles.heading], ['Body', roles.body], ['UI', roles.ui], ['Code', roles.mono]];
  return (
    <section className="vt-card vt-tone-purple" aria-labelledby="ft-roles">
      <div className="vt-card-head"><h2 id="ft-roles" style={{ color: 'var(--navy)' }}>Type pairing</h2></div>
      <ul className="ft-roles">
        {items.map(([label, r]) => (
          <li key={label} className="ft-role">
            <small>{label}</small>
            <b style={r ? { fontFamily: `${cssFamily(r.family)}, system-ui, sans-serif` } : undefined}>{r ? r.displayName || r.family : 'None'}</b>
            {r?.inherited && <i>Inherits from the page</i>}
            {r?.loadedOnly && <i>Loaded, not used on this page</i>}
          </li>
        ))}
      </ul>
      <p className="ft-pairing">{roles.pairing.note}</p>
    </section>
  );
}

function Summary({ report }) {
  const s = report.summary;
  return (
    <div className="ft-bento">
      <div className="ft-stat is-purple"><strong>{s.families}</strong><span>{s.families === 1 ? 'web font family' : 'web font families'}</span></div>
      {report.tier === 'pro' ? (
        <>
          <div className="ft-stat is-lime"><strong>{s.open}</strong><span>open source</span></div>
          <div className="ft-stat"><strong>{s.needAttention}</strong><span>to check before you reuse them</span></div>
        </>
      ) : null}
    </div>
  );
}

function Locked({ items }) {
  return (
    <section className="vt-card vt-tone-lime ft-locked" aria-labelledby="ft-locked">
      <h2 id="ft-locked" style={{ margin: 0, color: 'var(--navy)' }}>Not on for this account yet</h2>
      <ul>{items.map((i) => <li key={i}>{i[0].toUpperCase() + i.slice(1)}</li>)}</ul>
      <p style={{ margin: 0 }}><a className="vt-btn vt-btn-navy" href="/library">Open the free library</a></p>
    </section>
  );
}

export default function FontReport({ report }) {
  const pro = report.tier === 'pro';
  const fonts = useMemo(() => report.fonts || [], [report]);
  return (
    <div className="vt-stack" data-testid="font-report">
      <Summary report={report} />
      {!fonts.length && <p className="vt-note">No web fonts were loaded. This page uses system fonts.</p>}
      <Roles roles={report.roles} />
      {fonts.map((f) => <FontCard key={f.family} font={f} pro={pro} />)}
      {(report.iconFonts?.length > 0 || report.fallbacks?.length > 0) && (
        <p className="vt-note">
          {report.iconFonts?.length > 0 && <>Icon fonts left out: {report.iconFonts.slice(0, 6).join(', ')}{report.iconFonts.length > 6 ? ` and ${report.iconFonts.length - 6} more` : ''}. </>}
          {report.fallbacks?.length > 0 && <>The site already defines metric-matched fallbacks ({report.fallbacks.slice(0, 3).join(', ')}).</>}
        </p>
      )}
      {!pro && <Locked items={report.locked || []} />}
      <p className="vt-note">{report.verify}</p>
    </div>
  );
}
