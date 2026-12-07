'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { livePausedMessage } from '../../lib/static-site.js';
import { LIVE_API, apiFetch, paywallFrom } from '../../lib/api.js';
import { ReadIllustration, TokensIllustration, ContrastIllustration } from '../components/Illustrations';
import Art from '../components/Art';

// ─── Bézier helpers (shared shape with gallery MotionLab) ───
const NAMED = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
};
function bezierPoints(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (NAMED[s]) return NAMED[s];
  const m = s.match(/cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/i);
  return m ? [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3]), parseFloat(m[4])] : null;
}
const SIZE = 120;
function curvePath(pts) {
  const [x1, y1, x2, y2] = pts;
  const px = (v) => (v * SIZE).toFixed(2);
  const py = (v) => ((1 - v) * SIZE).toFixed(2);
  return `M ${px(0)} ${py(0)} C ${px(x1)} ${py(y1)}, ${px(x2)} ${py(y2)}, ${px(1)} ${py(1)}`;
}

// ─── Keyframe sanitiser — extracted CSS is untrusted, so we rebuild a
// scoped @keyframes from only `prop: value` pairs and %/from/to offsets.
// This kills any `}`/`@` breakout before it reaches our <style>. ───
function safeOffset(o) {
  const s = String(o).trim();
  if (s === 'from') return '0%';
  if (s === 'to') return '100%';
  return /^\d{1,3}%$/.test(s) ? s : null;
}
function safeDecls(style) {
  return String(style || '')
    .split(';')
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d) => {
      const i = d.indexOf(':');
      if (i < 0) return null;
      const prop = d.slice(0, i).trim();
      const val = d.slice(i + 1).trim();
      if (!/^-?[a-z][a-z-]*$/i.test(prop)) return null;
      if (/[{}@<>;]/.test(val) || val.length > 200) return null;
      return `${prop}: ${val}`;
    })
    .filter(Boolean)
    .join('; ');
}
function keyframeCss(kf, animName) {
  const blocks = (kf.steps || [])
    .map((s) => {
      const off = safeOffset(s.offset);
      const decls = safeDecls(s.style);
      return off && decls ? `${off} { ${decls} }` : null;
    })
    .filter(Boolean);
  return blocks.length ? `@keyframes ${animName} { ${blocks.join(' ')} }` : null;
}

const SUGGESTIONS = ['stripe.com', 'linear.app', 'vercel.com', 'framer.com', 'apple.com'];

const FEEL_COPY = {
  springy: 'Overshoot curves and bounce — motion that feels physical and alive.',
  responsive: 'Ease-out dominant — quick to start, settling gently. Feels snappy and direct.',
  smooth: 'Ease-in-out dominant — symmetric, calm, deliberate transitions.',
  mechanical: 'Linear dominant — constant-velocity motion. Precise, utilitarian, no easing.',
  mixed: 'A blend of easing families — no single motion personality dominates.',
  unknown: 'Not enough motion detected to fingerprint a feel.',
};

export default function MotionAnalyzer() {
  const [status, setStatus] = useState('idle'); // idle | loading | done | error
  const [data, setData] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [playing, setPlaying] = useState(true);
  const [copied, setCopied] = useState(null);
  const inputRef = useRef(null);

  // Deep-link / handoff: ?url= prefills the input. A live run spends the
  // visitor's free run, so it waits for their click, never a link alone.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const incoming = new URLSearchParams(window.location.search).get('url');
    if (incoming && inputRef.current) {
      inputRef.current.value = incoming.replace(/^https?:\/\//, '');
    }
  }, []);

  const run = useCallback(async (rawUrl) => {
    const value = (rawUrl ?? inputRef.current?.value ?? '').trim();
    if (!value || status === 'loading') return;
    const url = /^https?:\/\//.test(value) ? value : `https://${value}`;
    if (!LIVE_API) {
      setErrorMsg(livePausedMessage(url)); setStatus('error');
      return;
    }
    setStatus('loading'); setErrorMsg(null); setData(null);
    try {
      const res = await apiFetch('/api/motion', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const gated = await paywallFrom(res);
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMsg(gated?.error || json?.error || `Failed (${res.status})`);
        setStatus('error');
        return;
      }
      if (!json?.motion) {
        setErrorMsg('No motion data returned for this site.');
        setStatus('error');
        return;
      }
      setData(json);
      setStatus('done');
    } catch {
      setErrorMsg('Network error — check your connection.');
      setStatus('error');
    }
  }, [status]);

  const onSubmit = (e) => { e.preventDefault(); run(); };
  const setUrl = (h) => { if (inputRef.current) inputRef.current.value = h; };

  const copy = useCallback(async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1500);
    } catch { /* noop */ }
  }, []);

  const download = useCallback((filename, text) => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  }, []);

  const motion = data?.motion;
  const primary = data?.primary || '#8a4fe0';
  const host = (() => { try { return new URL(data?.url || '').hostname.replace(/^www\./, ''); } catch { return ''; } })();

  // Stable animation names for the keyframe demos.
  const keyframeStyles = useMemo(() => {
    if (!motion?.keyframes) return [];
    return motion.keyframes.map((kf, i) => ({
      kf,
      animName: `mlk-${i}`,
      css: keyframeCss(kf, `mlk-${i}`),
    }));
  }, [motion]);

  const easingsSorted = useMemo(
    () => (motion?.easings ? [...motion.easings].sort((a, b) => (b.count || 0) - (a.count || 0)) : []),
    [motion],
  );

  const maxPropCount = Math.max(1, ...(motion?.transitionedProperties || []).map((p) => p.count));
  const playState = playing ? 'running' : 'paused';

  return (
    <main className="page mp">
      <section className="mp-hero">
        <Art name="motion" className="is-hero" sizes="(max-width: 900px) 100vw, 1200px" priority />
        <h1 className="mp-title">
          See how a website <strong>moves</strong>, <span className="script">live</span>
        </h1>
        <p className="mp-sub">
          Paste a URL to read its motion: easing curves, durations, springs, keyframes and
          scroll-linked animation, each one replayed so you can see it.
        </p>

        <form className="dx-form mp-form" onSubmit={onSubmit}>
          <span className="dx-form-prefix">https://</span>
          <label htmlFor="mp-url" className="visually-hidden">URL</label>
          <input
            id="mp-url" ref={inputRef} name="url" type="text"
            placeholder="stripe.com" defaultValue="stripe.com"
            disabled={status === 'loading'} className="dx-form-input"
            spellCheck={false} autoComplete="off" autoCapitalize="off"
          />
          <button type="submit" className="dx-form-submit" disabled={status === 'loading'} aria-busy={status === 'loading'}>
            {status === 'loading' ? (<><span className="dx-spinner" aria-hidden /><span>Reading motion…</span></>) : (<><span>Analyze</span><span className="dx-form-kbd">↵</span></>)}
          </button>
        </form>

        <div className="dx-suggest">
          <span className="dx-suggest-label">Try</span>
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" className="dx-chip" disabled={status === 'loading'} onClick={() => setUrl(s)}>{s}</button>
          ))}
        </div>

      </section>

      <section className="mp-states" aria-live="polite">
        {status === 'error' && errorMsg && (
          <div className="state-card is-error" role="alert">
            <ContrastIllustration />
            <h3>Could not read <strong>that motion</strong></h3>
            <p>{errorMsg}</p>
            <button type="button" className="btn" onClick={() => { setStatus('idle'); setErrorMsg(null); inputRef.current?.focus(); }}>Try again</button>
          </div>
        )}
        {status === 'idle' && (
          <div className="mp-tiles">
            <article className="tile tone-purple" data-reveal>
              <TokensIllustration />
              <h3>Easing curves</h3>
              <p>Every cubic-bezier and spring drawn, with a dot riding the real curve.</p>
            </article>
            <article className="tile tone-lime" data-reveal style={{ '--i': 1 }}>
              <ReadIllustration />
              <h3>Keyframes replayed</h3>
              <p>Each animation the site defines, looping at its own speed.</p>
            </article>
            <article className="tile tone-white" data-reveal style={{ '--i': 2 }}>
              <ContrastIllustration />
              <h3>A motion feel</h3>
              <p>A fingerprint of how it moves, plus exports for Framer Motion, GSAP, CSS and Tailwind.</p>
            </article>
          </div>
        )}
        {status === 'loading' && (
          <div role="status" aria-label="Reading motion">
            <div className="state-card" style={{ marginBottom: 16 }}>
              <span className="dx-spinner" aria-hidden />
              <h3>Watching the page <strong>move</strong></h3>
              <p>Loading the site in a real browser and recording its transitions and animations. A few seconds.</p>
            </div>
            <div className="mp-skels" aria-hidden>
              <div className="skeleton" style={{ height: 160 }} />
              <div className="skeleton" style={{ height: 160 }} />
              <div className="skeleton" style={{ height: 160 }} />
            </div>
          </div>
        )}
      </section>

      {status === 'done' && motion && (
        <section className="mp-result">
          {/* ── Feel fingerprint + headline stats ── */}
          <div className="mp-feel">
            <div className="mp-feel-main">
              <span className="mp-feel-tag">Motion feel</span>
              <div className="mp-feel-word" style={{ color: primary }}>{motion.feel || 'unknown'}</div>
              <p className="mp-feel-copy">{FEEL_COPY[motion.feel] || FEEL_COPY.unknown}</p>
              <p className="mono mp-feel-host">
                {host}{data.cached ? ' · cached' : ''} · {motion.scrollLinked?.present ? 'scroll-linked motion present' : 'no scroll-linked motion'}
              </p>
            </div>
            <div className="mp-stats">
              <Stat n={motion.easings?.length ?? 0} label="easings" />
              <Stat n={motion.durations?.length ?? 0} label="durations" />
              <Stat n={motion.springs?.length ?? 0} label="springs" />
              <Stat n={motion.stats?.keyframeCount ?? 0} label="keyframes" />
              <Stat n={motion.stats?.animatingElements ?? 0} label="animated els" />
              <Stat n={motion.stats?.transitionCount ?? 0} label="transitions" />
            </div>
          </div>

          <div className="mp-controls">
            <button type="button" className="btn btn-sm" aria-pressed={!playing} onClick={() => setPlaying((p) => !p)}>
              {playing ? 'Pause motion' : 'Play motion'}
            </button>
            <span className="mp-controls-note">All timings below are the site’s real values.</span>
          </div>

          {/* ── Easing curves ── */}
          {easingsSorted.length > 0 && (
            <Block title="Easing curves" count={easingsSorted.length}>
              <div className="mp-curves">
                {easingsSorted.map((e, i) => {
                  const pts = bezierPoints(e.raw);
                  return (
                    <article key={i} className={`mp-curve ${e.family === 'spring' ? 'is-spring' : ''}`}>
                      <header className="mp-curve-head">
                        <span className="mono">{e.family}{e.overshoot ? ' ⤴' : ''}</span>
                        {e.count ? <span className="mono mp-curve-count">{e.count}×</span> : null}
                      </header>
                      {pts ? (
                        <svg className="mp-curve-svg" viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE} aria-hidden>
                          <line x1="0" y1={SIZE} x2={SIZE} y2="0" className="mp-guide" />
                          <path d={curvePath(pts)} className="mp-path" style={{ stroke: primary }} />
                        </svg>
                      ) : <div className="mp-curve-svg mp-none mono">non-bézier</div>}
                      <div className="mp-track">
                        <span className="mp-dot" style={{ background: primary, animationTimingFunction: e.raw, animationPlayState: playState }} />
                      </div>
                      <code className="mp-raw">{e.raw}</code>
                    </article>
                  );
                })}
              </div>
            </Block>
          )}

          {/* ── Durations ── */}
          {motion.durations?.length > 0 && (
            <Block title="Duration scale" count={motion.durations.length}>
              <div className="mp-durs">
                {motion.durations.map((d, i) => (
                  <div key={i} className="mp-dur">
                    <span className="mp-dur-name">{d.name}</span>
                    <span className="mp-dur-track">
                      <span className="mp-dur-fill" style={{ background: primary, animationDuration: `${d.ms}ms`, animationPlayState: playState }} />
                    </span>
                    <span className="mono mp-dur-ms">{d.css}</span>
                  </div>
                ))}
              </div>
            </Block>
          )}

          {/* ── Keyframes (live replay) ── */}
          {keyframeStyles.length > 0 && (
            <Block title="Keyframe animations" count={keyframeStyles.length}>
              <div className="mp-kfs">
                {keyframeStyles.map(({ kf, animName, css }, i) => (
                  <article key={i} className="mp-kf">
                    {css && <style>{css}</style>}
                    <div className="mp-kf-stage">
                      <span
                        className="mp-kf-box"
                        style={css ? { background: primary, animation: `${animName} 1.8s both`, animationIterationCount: 'infinite', animationPlayState: playState } : { background: primary }}
                      />
                    </div>
                    <div className="mp-kf-meta">
                      <span className="mono mp-kf-name">{kf.name}</span>
                      <span className={`mp-badge mp-badge-${kf.kind}`}>{kf.kind}</span>
                      {!kf.used && <span className="mp-badge mp-badge-unused">unused</span>}
                      {kf.usageCount > 0 && <span className="mono mp-kf-uses">{kf.usageCount}×</span>}
                    </div>
                    {kf.propertiesAnimated?.length > 0 && (
                      <code className="mp-kf-props">{kf.propertiesAnimated.join(', ')}</code>
                    )}
                  </article>
                ))}
              </div>
            </Block>
          )}

          {/* ── Transitioned properties ── */}
          {motion.transitionedProperties?.length > 0 && (
            <Block title="Most-transitioned properties" count={motion.transitionedProperties.length}>
              <div className="mp-props">
                {motion.transitionedProperties.map((p, i) => (
                  <div key={i} className="mp-prop">
                    <span className="mono mp-prop-name">{p.property}</span>
                    <span className="mp-prop-track">
                      <span className="mp-prop-fill" style={{ width: `${(p.count / maxPropCount) * 100}%`, background: primary }} />
                    </span>
                    <span className="mono mp-prop-count">{p.count}</span>
                  </div>
                ))}
              </div>
            </Block>
          )}

          {/* ── Scroll-linked ── */}
          <Block title="Scroll-linked motion" count={motion.scrollLinked?.signals?.length || 0}>
            {motion.scrollLinked?.present ? (
              <div className="mp-scroll">
                <p className="mp-scroll-yes">Uses scroll / view-timeline driven animation</p>
                <div className="mp-tags">
                  {motion.scrollLinked.signals.map((s, i) => <code key={i} className="mp-tag">{s}</code>)}
                </div>
              </div>
            ) : (
              <p className="mp-scroll-no">No scroll- or view-timeline animation detected — motion here is time-based.</p>
            )}
          </Block>

          {/* ── Exports ── */}
          {data.exports && (
            <Block title="Export motion language">
              <div className="mp-exports">
                <ExportCard label="Motion tokens (DTCG JSON)" file={`${host || 'site'}-motion.tokens.json`} text={data.exports.tokens} copied={copied === 'tokens'} onCopy={() => copy('tokens', data.exports.tokens)} onDownload={() => download(`${host || 'site'}-motion.tokens.json`, data.exports.tokens)} />
                <ExportCard label="Framer Motion presets" file={`${host || 'site'}-motion.framer.js`} text={data.exports.framer} copied={copied === 'framer'} onCopy={() => copy('framer', data.exports.framer)} onDownload={() => download(`${host || 'site'}-motion.framer.js`, data.exports.framer)} />
                <ExportCard label="Motion CSS variables" file={`${host || 'site'}-motion.css`} text={data.exports.css} copied={copied === 'css'} onCopy={() => copy('css', data.exports.css)} onDownload={() => download(`${host || 'site'}-motion.css`, data.exports.css)} />
                {data.exports.motionone && (
                  <ExportCard label="Motion One presets" file={`${host || 'site'}-motion.one.js`} text={data.exports.motionone} copied={copied === 'motionone'} onCopy={() => copy('motionone', data.exports.motionone)} onDownload={() => download(`${host || 'site'}-motion.one.js`, data.exports.motionone)} />
                )}
                {data.exports.tailwind && (
                  <ExportCard label="Tailwind motion config" file={`${host || 'site'}-motion.tailwind.js`} text={data.exports.tailwind} copied={copied === 'tailwind'} onCopy={() => copy('tailwind', data.exports.tailwind)} onDownload={() => download(`${host || 'site'}-motion.tailwind.js`, data.exports.tailwind)} />
                )}
                {data.exports.gsap && (
                  <ExportCard label="GSAP presets" file={`${host || 'site'}-motion.gsap.js`} text={data.exports.gsap} copied={copied === 'gsap'} onCopy={() => copy('gsap', data.exports.gsap)} onDownload={() => download(`${host || 'site'}-motion.gsap.js`, data.exports.gsap)} />
                )}
                {data.exports.waapi && (
                  <ExportCard label="Web Animations API" file={`${host || 'site'}-motion.waapi.js`} text={data.exports.waapi} copied={copied === 'waapi'} onCopy={() => copy('waapi', data.exports.waapi)} onDownload={() => download(`${host || 'site'}-motion.waapi.js`, data.exports.waapi)} />
                )}
              </div>
            </Block>
          )}
        </section>
      )}

      <style jsx>{`
        .mp { max-width: var(--maxw); margin: 0 auto; padding: 0 var(--gutter) 96px; }
        .mp-hero { padding-top: clamp(40px, 6vw, 72px); }
        .mp-title { font-size: clamp(38px, 5.6vw, 68px); font-weight: 400; letter-spacing: -0.035em; line-height: 1.04; margin: 0 0 20px; max-width: 12.96em; }
        .mp-title :global(strong) { font-weight: 800; }
        .mp-sub { max-width: 43.2em; color: var(--fg-2); font-size: 18px; line-height: 1.6; margin: 0 0 32px; }
        .mp-states { margin-top: 40px; }
        .mp-tiles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
        .mp-tiles :global(.tile) { padding: 28px; }
        .mp-tiles :global(svg) { width: 150px; height: 112px; margin-bottom: 12px; }
        .mp-skels { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }

        .mp-result { margin-top: 40px; display: flex; flex-direction: column; gap: 24px; }

        .mp-feel { display: grid; grid-template-columns: 1.4fr 1fr; gap: 28px; border-radius: var(--radius-lg); background: var(--lime); color: var(--navy); padding: clamp(24px, 3.5vw, 44px); align-items: center; }
        .mp-feel-tag { display: inline-flex; padding: 5px 12px; border-radius: 999px; background: rgba(255,255,255,0.7); font-size: 13px; font-weight: 700; color: var(--navy); }
        .mp-feel-word { font-size: clamp(44px, 7vw, 88px); font-weight: 800; line-height: 0.98; letter-spacing: -0.045em; text-transform: lowercase; margin: 14px 0 12px; color: var(--navy) !important; }
        .mp-feel-copy { color: var(--navy); font-size: 16px; line-height: 1.55; max-width: 31.68em; margin: 0; }
        .mp-feel-host { font-size: 14px; color: var(--navy); margin: 14px 0 0; opacity: 0.8; }
        .mp-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
        .mp-stat { background: #fff; padding: 18px 12px; text-align: center; border-radius: 18px; }
        .mp-stat-n { font-size: clamp(26px, 3vw, 36px); font-weight: 800; letter-spacing: -0.04em; line-height: 1; color: var(--navy); }
        .mp-stat-l { font-size: 13px; color: var(--fg-2); margin-top: 6px; }

        .mp-controls { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
        .mp-controls-note { font-size: 14px; color: var(--fg-3); }

        .mp-block { border-radius: var(--radius); background: var(--surface); }
        .mp-block-head { display: flex; justify-content: space-between; align-items: center; padding: 22px 28px 0; }
        .mp-block-title { font-size: 22px; font-weight: 700; letter-spacing: -0.025em; }
        .mp-block-count { display: inline-flex; align-items: center; height: 28px; padding: 0 12px; border-radius: 999px; background: var(--raised); font-size: 13px; font-weight: 600; color: var(--fg-2); }
        .mp-block-body { padding: 20px clamp(18px, 2.5vw, 28px) clamp(20px, 2.5vw, 28px); }

        .mp-curves { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 14px; }
        .mp-curve { border-radius: 18px; padding: 14px; background: var(--raised); }
        .mp-curve.is-spring { background: var(--purple-tint); }
        .mp-curve-head { display: flex; justify-content: space-between; font-size: 13px; font-weight: 600; color: var(--fg); margin-bottom: 10px; }
        .mp-curve-count { color: var(--fg-3); font-weight: 500; }
        .mp-curve-svg { display: block; width: 100%; height: auto; aspect-ratio: 1; background: #fff; border-radius: 12px; }
        .mp-none { display: flex; align-items: center; justify-content: center; font-size: 12px; color: var(--fg-3); }
        .mp-guide { stroke: #d6d6de; stroke-width: 1; stroke-dasharray: 3 3; }
        .mp-path { fill: none; stroke-width: 3; stroke-linecap: round; }
        .mp-track { position: relative; height: 8px; margin: 12px 0 10px; background: #fff; border-radius: 999px; }
        .mp-dot { position: absolute; top: 50%; left: 0; width: 12px; height: 12px; border-radius: 50%; transform: translateY(-50%); animation: mp-ride 1.8s infinite alternate; }
        @keyframes mp-ride { from { left: 0; } to { left: calc(100% - 12px); } }
        .mp-raw { display: block; font-family: var(--ff-mono); font-size: 11px; color: var(--fg-2); word-break: break-all; }

        .mp-durs { display: flex; flex-direction: column; gap: 12px; }
        .mp-dur { display: grid; grid-template-columns: 72px 1fr 72px; align-items: center; gap: 14px; }
        .mp-dur-name { font-size: 14px; font-weight: 600; color: var(--fg); }
        .mp-dur-track { position: relative; height: 12px; background: var(--raised); border-radius: 999px; overflow: hidden; }
        .mp-dur-fill { position: absolute; inset: 0 auto 0 0; width: 100%; border-radius: 999px; transform-origin: left; animation: mp-fill linear infinite alternate; }
        @keyframes mp-fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        .mp-dur-ms { font-size: 13px; color: var(--fg-2); text-align: right; font-family: var(--ff-mono); }

        .mp-kfs { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 14px; }
        .mp-kf { border-radius: 18px; padding: 14px; background: var(--raised); }
        .mp-kf-stage { height: 84px; display: flex; align-items: center; justify-content: center; background: #fff; border-radius: 12px; margin-bottom: 12px; overflow: hidden; }
        .mp-kf-box { width: 32px; height: 32px; border-radius: 9px; }
        .mp-kf-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 6px; }
        .mp-kf-name { font-size: 13px; font-weight: 600; color: var(--fg); word-break: break-all; }
        .mp-kf-uses { font-size: 12px; color: var(--fg-3); }
        .mp-badge { font-size: 12px; font-weight: 600; padding: 2px 9px; border-radius: 999px; background: var(--navy); color: #fff; }
        .mp-badge-unused { background: transparent; color: var(--fg-2); box-shadow: inset 0 0 0 1px var(--hairline-2); }
        .mp-kf-props { display: block; font-family: var(--ff-mono); font-size: 11px; color: var(--fg-2); word-break: break-all; }

        .mp-props { display: flex; flex-direction: column; gap: 10px; }
        .mp-prop { display: grid; grid-template-columns: 150px 1fr 40px; align-items: center; gap: 14px; }
        .mp-prop-name { font-size: 13px; color: var(--fg); font-family: var(--ff-mono); overflow: hidden; text-overflow: ellipsis; }
        .mp-prop-track { height: 14px; background: var(--raised); border-radius: 999px; overflow: hidden; }
        .mp-prop-fill { display: block; height: 100%; border-radius: 999px; }
        .mp-prop-count { font-size: 13px; color: var(--fg-2); text-align: right; font-weight: 600; }

        .mp-scroll-yes { font-size: 15px; font-weight: 600; color: var(--fg); margin: 0 0 12px; }
        .mp-scroll-no { font-size: 15px; color: var(--fg-2); margin: 0; }
        .mp-tags { display: flex; flex-wrap: wrap; gap: 8px; }
        .mp-tag { font-family: var(--ff-mono); font-size: 12px; padding: 5px 12px; background: var(--raised); color: var(--fg); border-radius: 999px; }

        .mp-exports { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
        .mp-export { border-radius: 18px; background: var(--raised); display: flex; flex-direction: column; overflow: hidden; min-width: 0; }
        .mp-export-head { padding: 16px 18px 12px; }
        .mp-export-label { font-size: 15px; font-weight: 700; letter-spacing: -0.01em; color: var(--fg); }
        .mp-export-file { font-family: var(--ff-mono); font-size: 12px; color: var(--fg-2); margin-top: 3px; overflow-wrap: anywhere; }
        .mp-export-pre { margin: 0 12px; padding: 14px 16px; font-family: var(--ff-mono); font-size: 11.5px; line-height: 1.55; color: #e6e7f2; background: var(--navy); border-radius: 14px; max-height: 150px; overflow: auto; white-space: pre; }
        .mp-export-actions { display: flex; gap: 8px; padding: 12px; }
        .mp-export-actions button { flex: 1; height: 38px; font: 600 13px/1 var(--ff-sans); background: #fff; border-radius: 999px; cursor: pointer; color: var(--fg); transition: background .15s; }
        .mp-export-actions button:hover { background: var(--lime); }

        @media (max-width: 820px) { .mp-tiles, .mp-skels { grid-template-columns: 1fr; } }
        @media (max-width: 720px) {
          .mp-feel { grid-template-columns: 1fr; }
          .mp-prop { grid-template-columns: 100px 1fr 32px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .mp-dot, .mp-dur-fill, .mp-kf-box { animation: none !important; }
        }
      `}</style>
    </main>
  );
}

function Stat({ n, label }) {
  return (
    <div className="mp-stat">
      <div className="mp-stat-n">{n}</div>
      <div className="mp-stat-l">{label}</div>
    </div>
  );
}

function Block({ title, count, children }) {
  return (
    <div className="mp-block">
      <div className="mp-block-head">
        <span className="mp-block-title">{title}</span>
        {count != null && <span className="mp-block-count">{count}</span>}
      </div>
      <div className="mp-block-body">{children}</div>
    </div>
  );
}

function ExportCard({ label, file, text, copied, onCopy, onDownload }) {
  return (
    <div className="mp-export">
      <div className="mp-export-head">
        <div className="mp-export-label">{label}</div>
        <div className="mp-export-file">{file}</div>
      </div>
      <pre className="mp-export-pre">{(text || '').slice(0, 600)}</pre>
      <div className="mp-export-actions">
        <button type="button" onClick={onCopy}>{copied ? 'Copied' : 'Copy'}</button>
        <button type="button" onClick={onDownload}>Download</button>
      </div>
    </div>
  );
}
