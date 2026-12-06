'use client';

// What a motion's page adds beside its preview: a Play button, slow motion,
// the with-and-without switch, a graph of the curve or spring with a dot that
// follows the running animation, named springs to try, and under the preview
// the motion's code in the form you ship, written from the values the
// controls hold now. The preview frame does the work (registry/preview/
// motion-host.tsx); this panel sends it messages and listens for progress.

import { useEffect, useMemo, useRef, useState } from 'react';
import { easingFn, springAt, springRest, overshoot, dampingRatio, SPRINGS, EASINGS } from '../../lib/library/motion-math.js';
import { CODE_TARGETS, fillTemplate, resolveFeel } from '../../lib/library/motion-code.js';
import { siteMotion, applySiteMotion } from '../../lib/library/motion-site.js';
import { parseBrand } from '../../lib/brands/parse.js';
import { hostOf, slugOf } from '../../lib/library/yours.js';

const SPEEDS = [[1, '1x'], [0.5, '0.5x'], [0.1, '0.1x']];
const MODES = [['tuned', 'Tuned'], ['average', 'Linear, 500ms'], ['off', 'None']];
const W = 260; const H = 132; const PAD = { l: 8, r: 8, t: 12, b: 18 };
const ms = (n) => `${Math.round(n)}ms`;

// One part of the feel as a function of milliseconds, with its length.
function shape(part) {
  if (part.kind === 'spring') {
    const spring = { stiffness: part.stiffness, damping: part.damping, mass: part.mass || 1 };
    const rest = springRest(spring) * 1000;
    return { ...part, start: 0, length: rest, at: (t) => springAt(spring, 0, 1, 0, Math.max(t, 0) / 1000)[0], spring };
  }
  const f = easingFn(part.easing);
  const delay = Number(part.delay) || 0;
  return { ...part, start: delay, length: part.duration, at: (t) => f((t - delay) / part.duration) };
}

function Graph({ parts, slug }) {
  const shapes = useMemo(() => parts.map(shape), [parts]);
  const span = Math.max(...shapes.map((s) => s.start + s.length), 1);
  const samples = shapes.map((s) => Array.from({ length: 97 }, (_, i) => { const t = (span * i) / 96; return [t, t < s.start ? 0 : t > s.start + s.length ? 1 : s.at(t)]; }));
  const lo = Math.min(0, ...samples.flat().map((p) => p[1]));
  const hi = Math.max(1, ...samples.flat().map((p) => p[1]));
  const x = (t) => PAD.l + ((W - PAD.l - PAD.r) * t) / span;
  const y = (v) => H - PAD.b - ((H - PAD.t - PAD.b) * (v - lo)) / (hi - lo);
  const dot = useRef(null);
  const live = useRef({ shapes, x, y });
  live.current = { shapes, x, y };
  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin !== window.location.origin || !e.data || e.data.dlMotion !== slug || !dot.current) return;
      const run = e.data.run;
      const { shapes: list, x: px, y: py } = live.current;
      if (!run) { dot.current.style.opacity = '0'; return; }
      // Which part is running: a spring by its name, a curve by its length and easing.
      const part = run.spring
        ? list.find((s) => s.kind === 'spring' && s.key === run.spring) || list.find((s) => s.kind === 'spring')
        : list.find((s) => s.kind === 'curve' && Math.abs(s.duration - run.duration) < 1 && String(s.easing).replace(/\s/g, '') === String(run.easing).replace(/\s/g, '')) || list.find((s) => s.kind === 'curve' && Math.abs(s.duration - run.duration) < 1);
      if (!part) { dot.current.style.opacity = '0'; return; }
      const t = Math.min(part.start + run.elapsed, part.start + part.length);
      dot.current.setAttribute('cx', px(t).toFixed(1));
      dot.current.setAttribute('cy', py(part.at(t)).toFixed(1));
      dot.current.dataset.part = String(list.indexOf(part));
      dot.current.style.opacity = '1';
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [slug]);
  const label = shapes.map((s) => `${s.label}: ${s.kind === 'spring' ? `a spring that settles in ${ms(s.length)}${overshoot(s.spring) > 0.005 ? `, going ${Math.round(overshoot(s.spring) * 100)}% past its end` : ', with no overshoot'}` : `${ms(s.duration)} on ${s.easing}`}`).join('. ');
  return (
    <svg className="mo-graph" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Progress against time. ${label}.`}>
      <line className="mo-axis" x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} />
      <line className="mo-axis mo-axis-end" x1={PAD.l} x2={W - PAD.r} y1={y(1)} y2={y(1)} />
      {samples.map((pts, i) => <path key={shapes[i].key} className={`mo-curve mo-curve-${i}`} d={pts.map(([t, v], k) => `${k ? 'L' : 'M'}${x(t).toFixed(1)} ${y(v).toFixed(1)}`).join('')} />)}
      <text className="mo-tick" x={PAD.l} y={H - 4}>0</text>
      <text className="mo-tick" x={W - PAD.r} y={H - 4} textAnchor="end">{shapes[0]?.unit === 'scroll' ? 'end' : shapes[0]?.unit === 'px' ? `${Math.round(span)}px` : ms(span)}</text>
      <circle ref={dot} className="mo-dot" r="5" cx={x(0)} cy={y(0)} style={{ opacity: 0 }} />
    </svg>
  );
}

const SITE_KEY = 'dl-library-motion-site';

// "Use my site's motion": the durations and easing of a site designlang has
// read, set over this motion's controls. The reading is one of the gallery's,
// fetched as a static file; nothing is sent anywhere.
function SiteMotion({ motion, api }) {
  const [site, setSite] = useState(null);
  const [value, setValue] = useState('');
  const [state, setState] = useState({ busy: false, error: '' });
  const applied = useRef('');
  const use = (next) => {
    const { patch } = applySiteMotion(motion.controls, next);
    if (Object.keys(patch).length) api.setMany(patch);
  };
  // A site chosen on another motion's page is still chosen here.
  useEffect(() => {
    try {
      const kept = JSON.parse(sessionStorage.getItem(SITE_KEY) || 'null');
      if (kept && kept.host && Array.isArray(kept.durations)) setSite(kept);
    } catch { /* nothing kept */ }
  }, []);
  useEffect(() => {
    if (!site || applied.current === site.host) return;
    applied.current = site.host;
    // After the preview has loaded, so the frame is there to be told.
    const t = setTimeout(() => use(site), 600);
    return () => clearTimeout(t);
  }, [site]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async (e) => {
    e.preventDefault();
    const host = hostOf(value);
    if (!host || state.busy) { if (!host) setState({ busy: false, error: 'Enter a site, for example stripe.com.' }); return; }
    setState({ busy: true, error: '' });
    try {
      const slug = slugOf(host);
      const res = await fetch(`/gallery/${slug}/${slug}-design-language.md`);
      if (!res.ok || !(res.headers.get('content-type') || '').includes('markdown')) throw new Error(`There is no reading of ${host} on file. Read it yourself with npx designlang ${host}; the durations and easings are in its Motion Language section.`);
      const found = siteMotion(parseBrand(slug, await res.text(), null)?.motion);
      if (!found) throw new Error(`The reading of ${host} found no durations or easings to use.`);
      const next = { host, ...found };
      try { sessionStorage.setItem(SITE_KEY, JSON.stringify(next)); } catch { /* not kept */ }
      applied.current = '';
      setSite(next);
      setValue('');
      setState({ busy: false, error: '' });
    } catch (err) {
      setState({ busy: false, error: err.message || 'That reading could not be loaded.' });
    }
  };
  const clear = () => {
    try { sessionStorage.removeItem(SITE_KEY); } catch { /* nothing kept */ }
    applied.current = '';
    setSite(null);
    api.setMany(Object.fromEntries(motion.controls.map((c) => [c.prop, c.default])));
  };
  if (site) {
    const { changed } = applySiteMotion(motion.controls, site);
    return (
      <div className="mo-site">
        <p><b>Using {site.host}’s motion.</b> {site.durations.length ? `Its durations: ${site.durations.map((d) => `${d}ms`).join(', ')}.` : 'It has no duration scale.'} {site.easing ? <>Its usual curve: <code>{site.easing}</code>.</> : null} {changed.length ? `Set here: ${changed.join(', ')}.` : 'Nothing here takes a duration or a curve, so this motion is unchanged.'}</p>
        <div className="mo-site-row">
          <button type="button" onClick={() => use(site)}>Apply again</button>
          <button type="button" onClick={clear}>Back to the tuned values</button>
        </div>
      </div>
    );
  }
  return (
    <form className="mo-site" onSubmit={submit}>
      <label htmlFor="mo-site-in">Use my site’s motion</label>
      <div className="mo-site-row">
        <input id="mo-site-in" type="text" inputMode="url" autoComplete="off" spellCheck="false" placeholder="stripe.com" value={value} onChange={(e) => setValue(e.target.value)} aria-describedby="mo-site-note" />
        <button type="submit" disabled={state.busy}>{state.busy ? 'Reading' : 'Use'}</button>
      </div>
      <p id="mo-site-note" role={state.error ? 'alert' : undefined}>{state.error || 'Sets the durations and curve from a designlang reading of a site in the gallery.'}</p>
    </form>
  );
}

const easingName = (value) => EASINGS.find((e) => e.value === value)?.label || value;

export function MotionPanel({ motion, api, slug }) {
  const { values, set, setMany, post, frame } = api;
  const [speed, setSpeed] = useState(1);
  const [mode, setMode] = useState('tuned');
  const parts = useMemo(() => resolveFeel(motion.feel, values), [motion.feel, values]);
  // Playing a motion can put focus inside the preview (a dialog takes it).
  // Whoever pressed Play, or is moving a slider, keeps their place.
  const play = () => {
    const keep = document.activeElement;
    post({ play: true });
    const back = () => { if (document.activeElement === frame.current && keep && keep.isConnected) keep.focus({ preventScroll: true }); };
    setTimeout(back, 60); setTimeout(back, 260);
  };
  const hasSpring = 'stiffness' in values && 'damping' in values;
  const spring = hasSpring ? { stiffness: values.stiffness, damping: values.damping } : null;
  const hand = { hover: 'Point at it in the preview', press: 'Press and hold it in the preview', drag: 'Drag it in the preview', scroll: 'Scroll the preview' }[motion.trigger];
  return (
    <div className="mo-panel">
      <div className="lb-ctl-head">
        <h2>Motion</h2>
        <button type="button" className="lb-ctl-replay" onClick={play}>
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor" /></svg>
          Play
        </button>
      </div>
      {hand ? <p className="mo-hand">{hand}, or press Play.</p> : null}
      <div className="mo-row">
        <span id="mo-speed">Speed</span>
        <div className="mo-seg" role="group" aria-labelledby="mo-speed">
          {SPEEDS.map(([v, text]) => <button key={v} type="button" aria-pressed={speed === v} onClick={() => { setSpeed(v); post({ speed: v }); }}>{text}</button>)}
        </div>
      </div>
      <div className="mo-row mo-row-stack">
        <span id="mo-mode">With and without</span>
        <div className="mo-seg" role="group" aria-labelledby="mo-mode">
          {MODES.map(([v, text]) => <button key={v} type="button" aria-pressed={mode === v} onClick={() => { setMode(v); post({ mode: v, play: true }); }}>{text}</button>)}
        </div>
      </div>
      <Graph parts={parts} slug={slug} />
      <ul className="mo-feel">
        {parts.map((p, i) => (
          <li key={p.key}>
            <i className={`mo-key mo-key-${i}`} aria-hidden="true" />
            <span><b>{p.label}</b> {p.kind === 'spring' ? `spring ${p.stiffness} / ${p.damping}, ratio ${dampingRatio(p).toFixed(2)}, settles in ${ms(springRest(p) * 1000)}` : `${p.unit === 'scroll' ? 'the whole scroll' : p.unit === 'px' ? `the first ${Math.round(p.duration)}px of scroll` : ms(p.duration)}, ${easingName(p.easing)}${p.delay ? `, after ${ms(p.delay)}` : ''}`}</span>
          </li>
        ))}
      </ul>
      {spring ? (
        <div className="mo-presets" role="group" aria-label="Springs to try">
          {SPRINGS.map((s) => <button key={s.name} type="button" title={s.from} aria-pressed={spring.stiffness === s.stiffness && spring.damping === s.damping} onClick={() => setMany({ stiffness: s.stiffness, damping: s.damping })}>{s.name}</button>)}
        </div>
      ) : null}
      {motion.controls.some((c) => /duration|easing/i.test(c.prop)) ? <SiteMotion motion={motion} api={api} /> : null}
    </div>
  );
}

// Under the preview: the motion as CSS, for the motion package, and for
// React Native where the meta file has a template for it.
export function MotionCode({ motion, values }) {
  const targets = CODE_TARGETS.filter((t) => motion.code[t.key]);
  const [target, setTarget] = useState(targets[0]?.key);
  const [copied, setCopied] = useState(false);
  if (!targets.length) return null;
  const code = fillTemplate(motion.code[target], values);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* clipboard unavailable */ }
  };
  return (
    <div className="mo-code">
      <div className="mo-code-head">
        <h2 id="mo-code-h">Copy as</h2>
        <div className="mo-seg" role="group" aria-labelledby="mo-code-h">
          {targets.map((t) => <button key={t.key} type="button" aria-pressed={target === t.key} onClick={() => setTarget(t.key)}>{t.label}</button>)}
        </div>
        <button type="button" className="mo-copy" onClick={copy}><span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span></button>
      </div>
      <pre tabIndex={0} aria-label={`The motion as ${targets.find((t) => t.key === target).label}, with the values set above`}><code>{code}</code></pre>
      <p className="mo-code-note">Written from the controls as they stand. {target === 'css' ? 'Plain CSS: no library.' : target === 'motion' ? 'For the motion package (motion/react).' : 'For react-native-reanimated.'}</p>
    </div>
  );
}
