'use client';

// "Your brand" (/your-brand): a person types their site, watches designlang read it stage by
// stage, then sees everything it found (colour, type, spacing, motion,
// components, the audit) and the library's own components wearing it. The
// library is fitted to the brand as soon as it is read, so every preview on
// /library takes it on too. The reading is kept in the browser and shown again
// on the next visit.

import { useEffect, useMemo, useRef, useState } from 'react';
import { liveTheme, hostOf } from '../../lib/library/yours.js';
import { STAGES, readOnFile, readLive, brandFromFiles, fittingOf, fitLibrary, unfitLibrary, keepReading, keptReading } from '../../lib/library/read-brand.js';
import { SpecimenHero, SpecimenColour, SpecimenType, SpecimenSpace, SpecimenMotion, SpecimenParts, SpecimenAudit } from '../components/brand/Specimen';
import ResultViewer from '../components/ResultViewer.js';

const ON_FILE = ['stripe.com', 'linear.app', 'vercel.com', 'notion.so', 'airbnb.com'];
const SHOWN = [
  ['hero-product', 'Product hero'],
  ['pricing-table', 'Pricing table'],
  ['sign-in', 'Sign in'],
];

function Arrow() {
  return <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

// The address field, big on an empty page and small above a reading.
function SiteForm({ onRead, busy, compact = false, error = '' }) {
  const [value, setValue] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (busy) return;
    onRead(value);
  };
  return (
    <form className={`by-form${compact ? ' is-compact' : ''}`} onSubmit={submit}>
      <label htmlFor={compact ? 'by-site-2' : 'by-site'} className="sr-only">Your site’s address</label>
      <div className="by-field">
        <span className="by-field-pre" aria-hidden="true">https://</span>
        <input id={compact ? 'by-site-2' : 'by-site'} type="text" inputMode="url" value={value} onChange={(e) => setValue(e.target.value)} placeholder="yoursite.com" autoComplete="url" autoCapitalize="none" spellCheck={false} disabled={busy} aria-describedby={error ? 'by-error' : undefined} />
        <button type="submit" disabled={busy}>{busy ? 'Reading' : compact ? 'Read another site' : 'Read my brand'}{busy ? null : <Arrow />}</button>
      </div>
      {error ? <p id="by-error" className="by-error" role="alert">{error}</p> : null}
      {compact ? null : (
        <p className="by-try">
          Or try one designlang has read already:{' '}
          {ON_FILE.map((h, i) => <span key={h}>{i ? ', ' : ''}<button type="button" onClick={() => onRead(h)} disabled={busy}>{h}</button></span>)}
        </p>
      )}
    </form>
  );
}

// The read as it runs: every stage, done, running or still to come.
function Reading({ host, at, started }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  const seconds = Math.max(0, Math.round((now - started) / 1000));
  return (
    <section className="by-reading" aria-live="polite" aria-busy="true">
      <div className="by-reading-head">
        <p className="by-kicker">Reading</p>
        <h2>{host}</h2>
        <p className="by-reading-time">{seconds}s · a real browser opens your site and measures what it draws. Usually 20 to 60 seconds.</p>
      </div>
      <ol className="by-stages">
        {STAGES.map(([key, label], i) => {
          const state = i < at ? 'done' : i === at ? 'now' : 'next';
          return (
            <li key={key} className={`is-${state}`}>
              <span className="by-stage-mark" aria-hidden="true">{state === 'done' ? <svg viewBox="0 0 16 16" width="14" height="14"><path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg> : String(i + 1).padStart(2, '0')}</span>
              <span>{label}</span>
              <span className="sr-only">{state === 'done' ? ', done' : state === 'now' ? ', in progress' : ''}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

// One of the library's components in the brand, live: the frame repaints with
// the fitted values and reports its height.
function Fitted({ slug, title, vars }) {
  const ref = useRef(null);
  const [height, setHeight] = useState(560);
  const send = () => { try { ref.current?.contentWindow?.postMessage({ dlTheme: 'none', dlVars: vars }, window.location.origin); } catch { /* not ready */ } };
  useEffect(send, [vars]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const on = (e) => {
      if (e.origin !== window.location.origin || e.source !== ref.current?.contentWindow) return;
      if (e.data?.dlPreview === slug && e.data.height > 0) setHeight(Math.min(e.data.height, 1100));
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, [slug]);
  return (
    <li className="by-fit">
      <div className="by-fit-bar">
        <span>{title}</span>
        <a href={`/library/${slug}`}>Get the code<Arrow /></a>
      </div>
      <iframe ref={ref} onLoad={send} src={`/library-preview/${slug}.html#none`} title={`${title}, in your brand`} loading="lazy" style={{ height }} />
    </li>
  );
}

// What fitting did: the colours each part of a component takes, and whether
// every pair is readable.
function Fitting({ fit }) {
  const c = fit.colours;
  const parts = [
    ['Page', c.background], ['Panel', c.card], ['Text', c.foreground], ['Small text', c['muted-foreground']],
    ['Accent', c.primary], ['Divider', c.border], ['Field edge', c.input],
  ];
  const passing = fit.checks.filter((k) => k.ratio >= k.min).length;
  return (
    <div className="by-fitting">
      <div>
        <p className="by-kicker">The library is fitted to {fit.host}</p>
        <h2 className="by-h2">Every component now wears your brand</h2>
        <p className="by-lede">
          designlang took your colours, corners and type and gave each part of a component the one that fits it. {fit.fontNote}.{' '}
          {fit.adjusted.length ? `To stay readable it adjusted: ${fit.adjusted.join(', ')}.` : 'Every colour is your site’s own.'}{' '}
          {passing} of {fit.checks.length} colour pairs meet their contrast ratios.
        </p>
      </div>
      <ul className="by-parts">
        {parts.map(([label, hex]) => (
          <li key={label}><i style={{ background: hex }} aria-hidden="true" /><span>{label}</span><code>{hex}</code></li>
        ))}
      </ul>
      <ul className="by-checks" aria-label="Contrast of each colour pair">
        {fit.checks.map((k) => (
          <li key={k.label} className={k.ratio >= k.min ? 'is-pass' : 'is-fail'}>
            <span className="by-check-sw" style={{ background: k.bg, color: k.fg }} aria-hidden="true">Aa</span>
            <span>{k.label}</span>
            <b>{k.ratio.toFixed(2)}:1</b>
            <span className="by-check-need">{k.ratio >= k.min ? 'passes' : 'short'} · needs {k.min}:1</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function BrandStudio() {
  // empty | reading | done
  const [phase, setPhase] = useState('empty');
  const [host, setHost] = useState('');
  const [files, setFiles] = useState(null);
  const [at, setAt] = useState(0);
  const [started, setStarted] = useState(0);
  const [error, setError] = useState('');
  const [zipBusy, setZipBusy] = useState(false);
  const top = useRef(null);

  // The last reading, from this browser.
  useEffect(() => {
    const kept = keptReading();
    if (kept && brandFromFiles(kept.files, kept.host)) { setHost(kept.host); setFiles(kept.files); setPhase('done'); }
  }, []);

  const brand = useMemo(() => (files ? brandFromFiles(files, host) : null), [files, host]);
  const fit = useMemo(() => (brand ? fittingOf(liveTheme(brand), host) : null), [brand, host]);

  const read = async (raw) => {
    const h = hostOf(raw);
    if (!h) { setError('Enter your site’s address, for example yoursite.com.'); return; }
    setError('');
    setHost(h);
    setAt(0);
    setStarted(Date.now());
    setPhase('reading');
    top.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    try {
      const got = (await readOnFile(h)) || (await readLive(h, (stage) => {
        const i = STAGES.findIndex(([k]) => k === stage);
        if (i >= 0) setAt((cur) => Math.max(cur, i));
      }));
      const b = brandFromFiles(got, h);
      if (!b) throw new Error('The reading came back too thin to use. Try your home page address.');
      fitLibrary(fittingOf(liveTheme(b), h));
      keepReading(h, got);
      setFiles(got);
      setPhase('done');
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(err.message || 'That site could not be read.');
      setPhase(files ? 'done' : 'empty');
    }
  };

  const reset = () => {
    unfitLibrary();
    setFiles(null);
    setHost('');
    setPhase('empty');
    window.scrollTo({ top: 0 });
  };

  const download = async () => {
    if (!files || zipBusy) return;
    setZipBusy(true);
    try {
      const { zipFilesToUrl } = await import('../../lib/zip-files.js');
      const { url, filename } = await zipFilesToUrl(files, { name: `designlang-${host.replace(/\./g, '-')}` });
      const a = document.createElement('a');
      a.href = url; a.download = filename; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } finally { setZipBusy(false); }
  };

  if (phase === 'done' && brand && fit) {
    const many = Object.keys(files).length > 2;
    return (
      <div className="by-done" ref={top}>
        <SpecimenHero
          b={brand}
          eyebrow={<span className="spx-kicker">Your brand, read in a real browser</span>}
          actions={(
            <>
              <a className="by-btn" href="/library#ui">Open the library in your brand<Arrow /></a>
              {many ? <button type="button" className="by-btn-ghost" onClick={download} disabled={zipBusy}>{zipBusy ? 'Packing the files' : 'Download every file'}</button> : null}
              <button type="button" className="by-btn-ghost" onClick={reset}>Remove my brand</button>
            </>
          )}
        />
        <div className="wrap">
          <SiteForm onRead={read} busy={false} compact error={error} />
          <Fitting fit={fit} />
        </div>
        <section className="by-shown" aria-labelledby="by-shown-h">
          <div className="wrap">
            <h2 id="by-shown-h" className="by-h2">Your brand on the library’s components</h2>
            <p className="by-lede">Live, not pictures. The same fitting reaches every component, effect and screen in the <a href="/library">library</a>.</p>
            <ul className="by-fits">
              {SHOWN.map(([slug, title]) => <Fitted key={slug} slug={slug} title={title} vars={fit.vars} />)}
            </ul>
          </div>
        </section>
        <h2 className="sr-only">What designlang read</h2>
        <SpecimenColour b={brand} />
        <SpecimenType b={brand} />
        <SpecimenSpace b={brand} />
        <SpecimenMotion b={brand} />
        <SpecimenParts b={brand} />
        <SpecimenAudit b={brand} />
        {many ? (
          <section className="by-files" aria-labelledby="by-files-h">
            <div className="wrap">
              <h2 id="by-files-h" className="by-h2">The files</h2>
              <p className="by-lede">Tokens, a Tailwind theme, CSS variables and rules your AI editor can follow, all from this one reading.</p>
              <ResultViewer files={files} onDownloadZip={download} downloadBusy={zipBusy} />
            </div>
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <div ref={top}>
      <section className="by-hero">
        <div className="wrap">
          <p className="by-kicker">Your brand</p>
          <h1 className="by-h1">Add your brand. See everything in it.</h1>
          <p className="by-lede by-hero-lede">
            Type your site. designlang opens it in a real browser and reads its whole design system: colours, type,
            spacing, corners, shadows, motion, components and contrast. Then every component in the library takes it on.
          </p>
          {phase === 'reading' ? null : <SiteForm onRead={read} busy={false} error={error} />}
        </div>
      </section>
      {phase === 'reading' ? <div className="wrap"><Reading host={host} at={at} started={started} /></div> : (
        <section className="by-what" aria-label="What you get">
          <div className="wrap">
            <ol className="by-what-list">
              <li><b>Read</b><span>Every colour by how often it is used, each typeface and size, the spacing scale, corners, shadows and motion.</span></li>
              <li><b>Checked</b><span>Contrast for every text pair, an audit grade, and the components found on the page.</span></li>
              <li><b>Fitted</b><span>The library’s components, effects and screens repainted in your brand, with code you can install.</span></li>
            </ol>
          </div>
        </section>
      )}
    </div>
  );
}
