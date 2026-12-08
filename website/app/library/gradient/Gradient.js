'use client';

// The gradients on /library and on each gradient's own page. A gradient is
// plain CSS, so it is painted right here on the page (no frame): each preview
// writes its recipe's CSS on a class of its own. The gallery cards share two
// settings, kept in the browser: the colours (as designed, or the person's
// brand from "Your brand") and whether the moving ones move. The studio on a
// gradient's page changes every value, keeps them in the address so a link
// brings them back, and writes them out as CSS, a Tailwind utility or a
// React component.

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { GRADIENT_SPACES, cssOf, tailwindOf, componentOf, gradientDefaults, getGradient, inBrand, shuffled, luminance, shaderSettings, fragmentOf, fallbackOf } from '../../../lib/library/gradients.js';
import { mountShader } from '../../../lib/library/shader-runtime.js';
import { BRAND_KEY } from '../../../lib/library/read-brand.js';

// --- shared settings for the cards ---------------------------------------
const PREFS = 'dl-gradient-prefs';
const listeners = new Set();
let prefs = { colours: 'designed', motion: true };
let loaded = false;
const load = () => {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try { prefs = { ...prefs, ...JSON.parse(window.localStorage.getItem(PREFS) || '{}') }; } catch { /* storage is optional */ }
};
const setPrefs = (next) => {
  prefs = { ...prefs, ...next };
  try { window.localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch { /* storage is optional */ }
  listeners.forEach((f) => f());
};
const SERVER_PREFS = { colours: 'designed', motion: true };
function usePrefs() {
  return useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => { load(); return prefs; }, () => SERVER_PREFS);
}

function readBrand() {
  try { const b = JSON.parse(window.localStorage.getItem(BRAND_KEY) || 'null'); return b && b.colours && b.colours.primary ? b : null; } catch { return null; }
}
function useBrand() {
  const [brand, setBrand] = useState(null);
  useEffect(() => { setBrand(readBrand()); }, []);
  return brand;
}

const cleanId = (id) => id.replace(/[^a-zA-Z0-9]/g, '');

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

// --- a WebGL gradient's canvas ------------------------------------------------
// Mounted once; new values go to the running shader. Until it draws (and
// without WebGL) the surface shows the colours as CSS spots.
function ShaderCanvas({ g, values }) {
  const canvas = useRef(null);
  const shader = useRef(null);
  const settings = shaderSettings(g, values);
  const latest = useRef(settings);
  latest.current = settings;
  const key = JSON.stringify(settings);
  useEffect(() => {
    if (!canvas.current) return undefined;
    shader.current = mountShader(canvas.current, fragmentOf(g.shader), latest.current);
    return () => { shader.current?.destroy(); shader.current = null; };
  }, [g.shader]);
  useEffect(() => { shader.current?.update(latest.current); }, [key]);
  return <canvas ref={canvas} className="gp-canvas" aria-hidden="true" />;
}

// --- a painted gradient ----------------------------------------------------
// `frame` is what it is painted on: a plain surface, a hero with a headline
// and a button, or a card. Text gradients paint a headline; border gradients
// a card's edge.
export function GradientPaint({ g, values, frame = 'surface', text = null, className = '' }) {
  const uid = cleanId(useId());
  const cls = `gp-${g.id}-${uid}`;
  const webgl = g.render === 'webgl';
  const css = useMemo(() => (webgl ? `.${cls} { position: relative; isolation: isolate; background: ${fallbackOf(values.colours, values.base)}; }` : cssOf(g, values, cls)), [g, values, cls, webgl]);
  const darkBase = g.base ? luminance(values.base) < 0.25 : luminance(values.colours[0]) < 0.25;
  const tone = darkBase ? 'is-dark' : 'is-light';
  let body;
  if (g.use === 'text') {
    body = <div className={`gp gp-text-stage ${className}`}><div className="gp-headline"><span className={cls}>{text || 'Feels expensive'}</span></div></div>;
  } else if (g.use === 'border') {
    body = (
      <div className={`gp gp-border-stage ${className}`}>
        <div className={`${cls} gp-edge-card`}>
          <span className="gp-edge-kicker">Pro</span>
          <b>$24<small> a month</small></b>
          <span className="gp-edge-line" />
          <span className="gp-edge-line is-short" />
        </div>
      </div>
    );
  } else {
    body = (
      <div className={`${cls} gp gp-surface ${tone} ${className}`}>
        {webgl ? <ShaderCanvas g={g} values={values} /> : null}
        {frame === 'hero' ? (
          <div className="gp-hero">
            <span className="gp-pill">New in 4.0</span>
            <p className="gp-hero-h">{text || 'Ship the work you are proud of'}</p>
            <p className="gp-hero-p">Plan, build and release in one calm place.</p>
            <span className="gp-hero-btns"><span className="gp-btn">Start free</span><span className="gp-btn is-ghost">Book a demo</span></span>
          </div>
        ) : frame === 'card' ? (
          <div className="gp-cardframe"><div className="gp-glass"><span className="gp-glass-k">Revenue</span><b>$84,210</b><span className="gp-glass-s">+18.2% this month</span></div></div>
        ) : null}
      </div>
    );
  }
  return (
    <>
      <style>{css}</style>
      {body}
    </>
  );
}

// The values a card paints with: as designed or in the person's brand, still
// when they asked the cards to stop moving.
function cardValues(g, p, brand) {
  let v = gradientDefaults(g);
  if (p.colours === 'brand' && brand) v = inBrand(g, v, brand);
  if (!p.motion) v = { ...v, motion: 'off' };
  return v;
}

// --- the gallery card --------------------------------------------------------
export function GradientCard({ item, tag = null, isNew = false }) {
  const g = getGradient(item.id);
  const p = usePrefs();
  const brand = useBrand();
  const values = useMemo(() => (g ? cardValues(g, p, brand) : null), [g, p, brand]);
  const [copied, setCopied] = useState(false);
  if (!g) return null;
  const webgl = g.render === 'webgl';
  const copy = async () => { if (await copyText(webgl ? componentOf(g, values) : cssOf(g, values, `gradient-${g.id}`))) { setCopied(true); setTimeout(() => setCopied(false), 1400); } };
  return (
    <li className="lb-card gr-card" data-gradient={g.id}>
      <span className="lb-thumb gr-thumb">
        <GradientPaint g={g} values={values} />
        <span className="gr-stops" aria-hidden="true">{[...values.colours, ...(g.base ? [values.base] : [])].map((c, i) => <i key={i} style={{ background: c }} />)}</span>
        <span className="gr-actions">
          <button type="button" className="gr-btn" onClick={copy} aria-label={`Copy the ${webgl ? 'React component' : 'CSS'} for ${g.name}`}>{copied ? 'Copied' : webgl ? 'Copy React' : 'Copy CSS'}</button>
          <a className="gr-btn is-lime" href={`/library/${g.slug}`} tabIndex={-1} aria-hidden="true">Customise</a>
        </span>
      </span>
      <h3><a href={`/library/${g.slug}`}>{g.name}</a>{isNew ? <span className="lb-new">New</span> : null}{tag ? <span className="lb-tag">{tag}</span> : null}</h3>
      <p>{g.group}{webgl ? ' · live' : g.motion ? ' · moves' : ''}{g.use !== 'surface' ? ` · for ${g.use === 'text' ? 'text' : 'borders'}` : ''}</p>
    </li>
  );
}

// --- the bar above the gradient cards ------------------------------------
export function GradientBar() {
  const p = usePrefs();
  const brand = useBrand();
  return (
    <div className="gr-bar" role="group" aria-label="How the gradients are shown">
      <div className="gr-seg" role="group" aria-label="Colours">
        <span className="gr-seg-label">Colours</span>
        <button type="button" aria-pressed={p.colours === 'designed'} onClick={() => setPrefs({ colours: 'designed' })}>As designed</button>
        {brand ? (
          <button type="button" aria-pressed={p.colours === 'brand'} onClick={() => setPrefs({ colours: 'brand' })}><i className="gr-dot" style={{ background: brand.colours.primary }} aria-hidden="true" />{brand.host ? brand.host.replace(/^www\./, '') : 'Your brand'}</button>
        ) : (
          <a href="/your-brand">Your brand</a>
        )}
      </div>
      <div className="gr-seg" role="group" aria-label="Motion">
        <span className="gr-seg-label">Motion</span>
        <button type="button" aria-pressed={p.motion} onClick={() => setPrefs({ motion: true })}>On</button>
        <button type="button" aria-pressed={!p.motion} onClick={() => setPrefs({ motion: false })}>Still</button>
      </div>
      <p className="gr-bar-note">No image files. WebGL ones draw live and pause off screen. Open one to change every colour and setting.</p>
    </div>
  );
}

// --- the studio, on a gradient's page ---------------------------------------
const pack = (v) => { try { return btoa(JSON.stringify(v)).replace(/=+$/, ''); } catch { return ''; } };
const unpack = (s) => { try { return JSON.parse(atob(s)); } catch { return null; } };
const HEX = /^#[0-9a-fA-F]{6}$/;

function valid(g, v) {
  const d = gradientDefaults(g);
  if (!v || typeof v !== 'object') return d;
  const colours = Array.isArray(v.colours) && v.colours.length === d.colours.length && v.colours.every((c) => HEX.test(c)) ? v.colours : d.colours;
  const num = (x, lo, hi, dflt) => (typeof x === 'number' && x >= lo && x <= hi ? x : dflt);
  return {
    colours,
    base: g.base && HEX.test(v.base) ? v.base : d.base,
    angle: g.angle == null ? null : num(v.angle, 0, 360, d.angle),
    soft: g.soft ? num(v.soft, g.soft.min, g.soft.max, d.soft) : null,
    grain: num(v.grain, 0, 0.6, d.grain),
    motion: g.motion && ['off', 'slow', 'medium', 'fast'].includes(v.motion) ? v.motion : d.motion,
    space: GRADIENT_SPACES.some(([k]) => k === v.space) ? v.space : d.space,
    ...(g.render === 'svg' ? {
      angle: g.angle == null ? null : num(v.angle, -90, 90, d.angle),
      blur: num(v.blur, SVG_RANGE.blur[0], SVG_RANGE.blur[1], d.blur),
      warp: num(v.warp, SVG_RANGE.warp[0], SVG_RANGE.warp[1], d.warp),
      seed: Number.isInteger(v.seed) && v.seed >= 1 && v.seed <= 999 ? v.seed : d.seed,
    } : {}),
    ...(g.render === 'webgl' ? {
      scale: num(v.scale, g.knobs.scale[1], g.knobs.scale[2], d.scale),
      flow: num(v.flow, g.knobs.flow[1], g.knobs.flow[2], d.flow),
      seed: Number.isInteger(v.seed) && v.seed >= 1 && v.seed <= 999 ? v.seed : d.seed,
    } : {}),
  };
}

// Ranges for a fluid gradient's own controls: softness is the blur, flow is how far the shapes are pushed around.
const SVG_RANGE = { blur: [16, 140], warp: [0, 420] };

function ColourInput({ label, value, onChange }) {
  const [text, setText] = useState(value);
  useEffect(() => { setText(value); }, [value]);
  return (
    <label className="gs-colour">
      <span className="gs-chip" style={{ background: value }}><input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} /></span>
      <span className="gs-colour-text">
        <span>{label}</span>
        <input type="text" value={text} spellCheck={false} maxLength={7} aria-label={`${label}, hex`} onChange={(e) => { const t = e.target.value.trim(); setText(t); const h = t.startsWith('#') ? t : `#${t}`; if (HEX.test(h)) onChange(h.toLowerCase()); }} />
      </span>
    </label>
  );
}

const TABS = [['css', 'CSS'], ['tailwind', 'Tailwind'], ['react', 'React']];

export function GradientStudio({ id }) {
  const g = getGradient(id);
  const brand = useBrand();
  const designed = useMemo(() => gradientDefaults(g), [g]);
  const [v, setV] = useState(designed);
  const [frame, setFrame] = useState(g.use === 'surface' ? 'hero' : 'surface');
  const webgl = g.render === 'webgl';
  const tabs = webgl ? TABS.filter(([k]) => k === 'react') : TABS;
  const [tab, setTab] = useState(webgl ? 'react' : 'css');
  const [copied, setCopied] = useState('');
  const [headline, setHeadline] = useState('');
  // A link carries its values: /library/gradients/<id>#v=...
  useEffect(() => {
    const m = window.location.hash.match(/v=([A-Za-z0-9+/]+)/);
    if (m) setV(valid(g, unpack(m[1])));
  }, [g]);
  const changed = JSON.stringify(v) !== JSON.stringify(designed);
  useEffect(() => {
    const url = changed ? `#v=${pack(v)}` : window.location.pathname;
    window.history.replaceState(null, '', url);
  }, [v, changed]);
  const set = (patch) => setV((x) => ({ ...x, ...patch }));
  const setColour = (i, c) => setV((x) => ({ ...x, colours: x.colours.map((y, j) => (j === i ? c : y)) }));
  const code = tab === 'css' ? cssOf(g, v, `gradient-${g.id}`) : tab === 'tailwind' ? tailwindOf(g, v) : componentOf(g, v);
  const flash = (what) => { setCopied(what); setTimeout(() => setCopied(''), 1400); };
  const copyCode = async () => { if (await copyText(code)) flash('code'); };
  const copyLink = async () => { if (await copyText(window.location.href)) flash('link'); };
  const usesSpace = !webgl && cssOf(g, { ...v, space: 'srgb' }) !== cssOf(g, { ...v, space: 'oklch' });
  const frames = g.use === 'surface' ? [['hero', 'Hero'], ['card', 'Card'], ['surface', 'Plain']] : [];
  const svg = g.render === 'svg';

  return (
    <div className="gs">
      <div className="gs-top">
        <div className="gs-stage">
          <GradientPaint g={g} values={v} frame={frame} text={headline || null} className="gs-paint" />
          <div className="gs-stage-bar">
            {frames.length ? (
              <div className="gs-seg" role="group" aria-label="Show it on">
                {frames.map(([k, label]) => <button key={k} type="button" aria-pressed={frame === k} onClick={() => setFrame(k)}>{label}</button>)}
              </div>
            ) : <span />}
            {g.use !== 'border' ? (
              <label className="gs-headline"><span className="lb-sr">Headline</span><input type="text" value={headline} maxLength={48} placeholder={g.use === 'text' ? 'Type your own headline' : 'Try your headline'} onChange={(e) => setHeadline(e.target.value)} /></label>
            ) : null}
          </div>
        </div>

        <div className="gs-panel" role="group" aria-label={`Settings for ${g.name}`}>
          <div className="gs-presets">
            <button type="button" className="gs-btn" onClick={() => setV(shuffled(v))}><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 4h3l6 8h3M2 12h3l1.6-2.1M11 4h3M12.5 2.5 14 4l-1.5 1.5M12.5 10.5 14 12l-1.5 1.5M9.4 6.1 11 4" /></svg>Shuffle</button>
            {brand ? <button type="button" className="gs-btn" onClick={() => setV(inBrand(g, v, brand))}><i className="gr-dot" style={{ background: brand.colours.primary }} aria-hidden="true" />My brand</button> : <a className="gs-btn" href="/your-brand">Use my brand</a>}
            <button type="button" className="gs-btn" disabled={!changed} onClick={() => setV(designed)}>Reset</button>
          </div>

          <fieldset className="gs-group">
            <legend>Colours</legend>
            <div className="gs-colours">
              {v.colours.map((c, i) => <ColourInput key={i} label={`Stop ${i + 1}`} value={c} onChange={(x) => setColour(i, x)} />)}
              {g.base ? <ColourInput label="Base" value={v.base} onChange={(x) => set({ base: x })} /> : null}
            </div>
          </fieldset>

          {g.angle != null ? (
            <label className="gs-range"><span>{svg ? 'Streak angle' : 'Angle'}</span><input type="range" min={svg ? -90 : 0} max={svg ? 90 : 360} step={1} value={v.angle} onChange={(e) => set({ angle: Number(e.target.value) })} /><output>{v.angle}°</output></label>
          ) : null}
          {webgl ? (
            <>
              {['scale', 'flow'].map((k) => {
                const [label, min, max, step] = g.knobs[k];
                return <label key={k} className="gs-range"><span>{label}</span><input type="range" min={min} max={max} step={step} value={v[k]} onChange={(e) => set({ [k]: Number(e.target.value) })} /><output>{Number(v[k]).toFixed(2)}</output></label>;
              })}
              <div className="gs-row">
                <span>Shape</span>
                <button type="button" className="gs-btn" onClick={() => set({ seed: 1 + ((v.seed + 1 + Math.floor(Math.random() * 997)) % 999) })}>New variation</button>
              </div>
            </>
          ) : null}
          {svg ? (
            <>
              <label className="gs-range"><span>Softness</span><input type="range" min={SVG_RANGE.blur[0]} max={SVG_RANGE.blur[1]} step={1} value={v.blur} onChange={(e) => set({ blur: Number(e.target.value) })} /><output>{v.blur}</output></label>
              <label className="gs-range"><span>Flow</span><input type="range" min={SVG_RANGE.warp[0]} max={SVG_RANGE.warp[1]} step={5} value={v.warp} onChange={(e) => set({ warp: Number(e.target.value) })} /><output>{v.warp}</output></label>
              <div className="gs-row">
                <span>Shape</span>
                <button type="button" className="gs-btn" onClick={() => set({ seed: 1 + ((v.seed + 1 + Math.floor(Math.random() * 997)) % 999) })}>New variation</button>
              </div>
            </>
          ) : null}
          {g.soft ? (
            <label className="gs-range"><span>{g.soft.label}</span><input type="range" min={g.soft.min} max={g.soft.max} step={1} value={v.soft} onChange={(e) => set({ soft: Number(e.target.value) })} /><output>{v.soft}{g.soft.unit}</output></label>
          ) : null}
          {g.use === 'surface' ? (
            <label className="gs-range"><span>Grain</span><input type="range" min={0} max={0.6} step={0.01} value={v.grain} onChange={(e) => set({ grain: Number(e.target.value) })} /><output>{Math.round(v.grain * 100)}%</output></label>
          ) : null}
          {g.motion ? (
            <div className="gs-row">
              <span>Motion</span>
              <div className="gs-seg" role="group" aria-label="Motion">
                {['off', 'slow', 'medium', 'fast'].map((k) => <button key={k} type="button" aria-pressed={v.motion === k} onClick={() => set({ motion: k })}>{k === 'off' ? 'Still' : k[0].toUpperCase() + k.slice(1)}</button>)}
              </div>
            </div>
          ) : null}
          {usesSpace ? (
            <label className="gs-row gs-select"><span>Blend in</span>
              <select value={v.space} onChange={(e) => set({ space: e.target.value })}>
                {GRADIENT_SPACES.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </select>
            </label>
          ) : null}
        </div>
      </div>

      <div className="gs-out">
        <div className="gs-out-bar">
          <div className="gs-seg" role="tablist" aria-label="Copy it as">
            {tabs.map(([k, label]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{label}</button>)}
          </div>
          <div className="gs-out-tools">
            <button type="button" className="gs-btn" onClick={copyLink}>{copied === 'link' ? 'Link copied' : 'Copy link'}</button>
            <button type="button" className="gs-btn is-lime" onClick={copyCode}>{copied === 'code' ? 'Copied' : `Copy ${TABS.find(([k]) => k === tab)[1]}`}</button>
          </div>
        </div>
        <p className="gs-out-note">{webgl ? <>Save as <code>components/gradients/{g.id}.tsx</code>. It needs <code>cn</code> from shadcn/ui and Tailwind CSS. The shader and its runtime are inside, so there is no package. Your settings are its defaults.</> : tab === 'css' ? g.render === 'svg' ? <>Put the class on any element. The picture is an inline SVG with your settings in it; the React tab redraws it from props.</> : <>Put the class on any element. The colours are custom properties (<code>--g1</code>, <code>--g2</code>…), so you can still change them in your own CSS.</> : tab === 'tailwind' ? <>For Tailwind CSS 4: paste into your global CSS, then use <code>class=&quot;gradient-{g.id}&quot;</code>.</> : <>Save as <code>components/gradients/{g.id}.tsx</code>. It needs <code>cn</code> from shadcn/ui. Your settings are its defaults.</>}</p>
        <pre className="gs-code" tabIndex={0} aria-label={`${TABS.find(([k]) => k === tab)[1]} for ${g.name}`}><code>{code}</code></pre>
      </div>
    </div>
  );
}

// A small card for "More in this group", on a gradient's page.
export function GradientMini({ id }) {
  const g = getGradient(id);
  const v = useMemo(() => gradientDefaults(g), [g]);
  return (
    <li className="lb-card gr-card">
      <span className="lb-thumb gr-thumb"><GradientPaint g={g} values={v} /></span>
      <h3><a href={`/library/${g.slug}`}>{g.name}</a></h3>
      <p>{g.group}</p>
    </li>
  );
}
