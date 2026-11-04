'use client';

// Two index entries side by side, read from /index-data/<domain>.json.
import { useEffect, useState } from 'react';

const clean = (d) => String(d || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');
const HEX = /^#[0-9a-f]{6}$/i;

async function load(domain) {
  if (!/^[a-z0-9.-]+$/.test(domain)) return null;
  const res = await fetch(`/index-data/${domain}.json`);
  return res.ok ? res.json() : null;
}

function Column({ e, domain }) {
  if (!e) return <div className="cmp-col"><h2>{domain}</h2><p className="na">Not in the Design Index yet.</p></div>;
  return (
    <div className="cmp-col">
      <h2><a href={`/design-index/${e.domain}`}>{e.domain}</a></h2>
      <div className="ix-palette">{['primary', 'secondary', 'accent'].filter((k) => HEX.test(e.colors[k] || '')).map((k) => <div key={k} className="ix-sw"><i style={{ background: e.colors[k] }} /><span><b>{k}</b>{e.colors[k]}</span></div>)}</div>
      <p><b>Fonts</b> {e.fonts.join(', ') || 'system'}</p>
      <p><b>Type scale</b> {e.typeScale.slice(0, 6).join(' / ')}px</p>
      <p><b>Spacing base</b> {e.spacingBase ? `${e.spacingBase}px` : '—'} · <b>Corners</b> {e.radii.join(', ') || '0'}px</p>
      <p><span className={`band is-${e.slop.band}`}>Slop Score {e.slop.score}</span></p>
    </div>
  );
}

export default function CompareTool() {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [pair, setPair] = useState(null);
  async function go(x = a, y = b) {
    const [da, db] = [clean(x), clean(y)];
    if (!da || !db) return;
    setPair({ da, db, ea: await load(da), eb: await load(db) });
    window.history.replaceState(null, '', `/design-index/compare?a=${da}&b=${db}`);
  }
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const x = q.get('a') || ''; const y = q.get('b') || '';
    setA(x); setB(y);
    if (x && y) go(x, y);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div>
      <form className="cmp-form" onSubmit={(e) => { e.preventDefault(); go(); }}>
        <label className="sr-only" htmlFor="cmp-a">First site</label>
        <input id="cmp-a" value={a} onChange={(e) => setA(e.target.value)} placeholder="stripe.com" required />
        <span className="cmp-vs">vs</span>
        <label className="sr-only" htmlFor="cmp-b">Second site</label>
        <input id="cmp-b" value={b} onChange={(e) => setB(e.target.value)} placeholder="adyen.com" required />
        <button type="submit" className="slop-go">Compare</button>
      </form>
      {pair ? <div className="cmp-cols"><Column e={pair.ea} domain={pair.da} /><Column e={pair.eb} domain={pair.db} /></div> : null}
    </div>
  );
}
