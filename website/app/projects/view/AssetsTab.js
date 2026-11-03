'use client';

// The Assets tab of a project: the asset pack (icons with library matches,
// logos, favicons, social images, image treatment) and the logo kit sheet.
// Stored files sit behind the API, so previews and downloads are fetched with
// the Supabase token and handed to the browser as blobs.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../../../lib/api.js';
import { ErrorNote, vaultFetch } from '../vault-ui';
import { ASSET_PACK_CREDITS, packLabel } from '../../../lib/assets/cost.js';
import { bytesLabel, filterIcons, libraryHeadline, matchBadge, packFileLabel, svgDataUrl } from '../../../lib/assets/view.js';
import './assets.css';

const PAGE = 48;

function save(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function fetchPackBlob(projectId, query) {
  const res = await apiFetch(`/api/vault/projects/${projectId}/assets?${query}`);
  return res.ok ? res.blob() : null;
}

// An image from the stored pack.
function PackImage({ projectId, file, alt, className = '' }) {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let url;
    let live = true;
    setSrc(null); setFailed(false);
    fetchPackBlob(projectId, `f=${encodeURIComponent(file)}`).then((b) => {
      if (!live) return;
      if (b) { url = URL.createObjectURL(b); setSrc(url); } else setFailed(true);
    });
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [projectId, file]);
  if (failed) return <span className="as-missing">Expired</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img className={className} src={src} alt={alt} /> : <span className="as-missing" aria-hidden>…</span>;
}

function IconTile({ icon }) {
  const badge = matchBadge(icon);
  return (
    <li className="as-icon">
      <div className="as-icon-art">
        {icon.svg
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={svgDataUrl(icon.svg)} alt="" width={40} height={40} />
          : <span className="as-missing">Large</span>}
      </div>
      <b className="as-icon-name" title={icon.name}>{icon.name}</b>
      {icon.color && <span className="vt-meta as-icon-color"><i style={{ background: icon.color }} aria-hidden /> {icon.color} on the page</span>}
      <span className={`as-badge as-badge-${badge.tone}`}>{badge.text}</span>
      <span className="vt-meta">{icon.uses === 1 ? 'Used once' : `Used ${icon.uses} times`}</span>
      <button
        type="button" className="vt-link" disabled={!icon.svg}
        onClick={() => save(new Blob([icon.svg], { type: 'image/svg+xml' }), `${icon.name}.svg`)}
        aria-label={`Download ${icon.name} as SVG`}
      >Download SVG</button>
    </li>
  );
}

function IconsCard({ manifest, projectId }) {
  const [query, setQuery] = useState('');
  const [onlyMatched, setOnlyMatched] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [busy, setBusy] = useState(null);
  const list = useMemo(() => filterIcons(manifest.icons, query, { onlyMatched }), [manifest.icons, query, onlyMatched]);
  const style = manifest.iconStyle;

  const dl = async (what) => {
    setBusy(what);
    const blob = await fetchPackBlob(projectId, `f=${encodeURIComponent('icons/sprite.svg')}`);
    setBusy(null);
    if (blob) save(blob, 'sprite.svg');
  };

  if (!manifest.icons.length) {
    return <section className="vt-card"><div className="vt-card-head"><h2>Icons</h2></div><p className="vt-note">No icons were found on this page.</p></section>;
  }
  return (
    <section className="vt-card as-wide" aria-labelledby="as-icons">
      <div className="vt-card-head">
        <h2 id="as-icons">Icons</h2>
        <p>{manifest.counts.icons} unique{manifest.counts.iconsFound > manifest.counts.icons ? ` from ${manifest.counts.iconsFound} on the page` : ''}</p>
      </div>
      <div className="as-style">
        <p><b>{libraryHeadline(manifest)}</b></p>
        <p className="vt-meta">{style?.guidance}</p>
        {manifest.library?.libraries?.length > 1 && (
          <p className="vt-meta">Also close to: {manifest.library.libraries.slice(1, 4).map((l) => `${l.name} (${Math.round(l.share * 100)}%)`).join(', ')}.</p>
        )}
      </div>
      <div className="as-tools">
        <input
          type="search" className="as-search" placeholder="Search icons, libraries, styles" value={query} aria-label="Search icons"
          onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }}
        />
        <label className="as-check"><input type="checkbox" checked={onlyMatched} onChange={(e) => { setOnlyMatched(e.target.checked); setShown(PAGE); }} /> Library matches only</label>
        <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => dl('sprite')} disabled={busy === 'sprite'}>{busy === 'sprite' ? 'Preparing…' : 'Download sprite.svg'}</button>
      </div>
      {list.length ? (
        <ul className="as-grid" aria-label={`${list.length} icons`}>{list.slice(0, shown).map((icon) => <IconTile key={icon.id} icon={icon} />)}</ul>
      ) : <p className="vt-note" role="status">No icon matches “{query}”.</p>}
      {list.length > shown && (
        <p style={{ margin: '14px 0 0' }}><button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, list.length - shown)} more</button></p>
      )}
      {manifest.library?.verdict && (
        <p className="vt-meta" style={{ marginTop: 14 }}>
          Matched by shape against {Object.values(manifest.library.sets).map((s) => `${s.name} ${s.version} (${s.license.split(' ')[0]})`).join(', ')}.
        </p>
      )}
    </section>
  );
}

// Small svgs that are not interface icons (payment and customer logos, pieces
// of product illustrations), listed apart so the icon grid stays usable.
function GraphicsCard({ manifest, projectId }) {
  const list = manifest.graphics || [];
  const [open, setOpen] = useState(false);
  if (!list.length) return null;
  return (
    <section className="vt-card vt-tone-grey" aria-labelledby="as-graphics">
      <div className="vt-card-head"><h2 id="as-graphics">Other graphics</h2><p>{list.length} kept out of the icon set</p></div>
      <p className="vt-meta" style={{ margin: '0 0 10px' }}>Payment-method and customer logos, wordmarks and illustration parts the page drew as small SVGs. They are in <code>other-graphics/</code> in the ZIP.</p>
      <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide' : `Show ${list.length}`}</button>
      {open && (
        <ul className="as-files" style={{ marginTop: 12 }}>
          {list.map((g) => (
            <li key={g.file}>
              <div className="as-file-art"><PackImage projectId={projectId} file={g.file} alt={g.name} /></div>
              <b title={g.name} className="as-icon-name">{g.name}</b>
              <span className="vt-meta">{g.reason}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function LogosCard({ manifest, projectId }) {
  const items = manifest.logos.items;
  return (
    <section className="vt-card" aria-labelledby="as-logos">
      <div className="vt-card-head"><h2 id="as-logos">Logos</h2><p>{items.length} found</p></div>
      {items.length ? (
        <div className="as-logos">
          {items.map((l) => (
            <figure key={l.file} className={`as-logo ${l.role === 'dark' ? 'as-logo-dark' : ''}`}>
              <div className="as-logo-stage"><PackImage projectId={projectId} file={l.file} alt={`${l.role} logo`} /></div>
              <figcaption>
                <b>{l.role === 'dark' ? 'Dark variant' : l.role === 'primary' ? 'Primary' : l.role}</b>
                <span className="vt-meta">{l.kind === 'svg' ? 'SVG' : 'Raster'}{l.tone ? `, ${l.tone} tone` : ''}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      ) : <p className="vt-note">No logo was found in the page header.</p>}
      {manifest.logos.notes.map((n) => <p key={n} className="vt-meta" style={{ marginTop: 8 }}>{n}</p>)}
    </section>
  );
}

function FilesCard({ manifest, projectId }) {
  const has = (re) => manifest.files.some((f) => re.test(f.role));
  const missing = [!has(/^favicon/) && 'a favicon', !has(/apple-touch|app-icon|maskable/) && 'app icons', !has(/^(og|twitter)/) && 'a social share image'].filter(Boolean);
  if (!manifest.files.length) {
    return (
      <section className="vt-card vt-tone-grey" aria-labelledby="as-files">
        <div className="vt-card-head"><h2 id="as-files">Favicons, app icons and social images</h2></div>
        <p className="vt-note">The page declares none that could be read.</p>
      </section>
    );
  }
  return (
    <section className="vt-card vt-tone-grey" aria-labelledby="as-files">
      <div className="vt-card-head"><h2 id="as-files">Favicons, app icons and social images</h2><p>{manifest.files.length} files</p></div>
      {missing.length > 0 && <p className="vt-meta" style={{ margin: '0 0 10px' }}>Not found on the page: {missing.join(', ')}.</p>}
      <ul className="as-files">
        {manifest.files.map((f) => (
          <li key={f.file}>
            <div className="as-file-art"><PackImage projectId={projectId} file={f.file} alt={packFileLabel(f.role)} /></div>
            <b>{packFileLabel(f.role)}</b>
            <span className="vt-meta">{f.width && f.height ? `${f.width} x ${f.height}, ` : ''}{bytesLabel(f.bytes)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TreatmentCard({ manifest }) {
  const t = manifest.imageTreatment;
  if (!t || !t.count) return null;
  return (
    <section className="vt-card" aria-labelledby="as-img">
      <div className="vt-card-head"><h2 id="as-img">Image treatment</h2><p>{t.count} images sampled</p></div>
      <p className="as-lede">{t.guidance}</p>
      <div className="as-bars" role="list" aria-label="Aspect ratios">
        {t.aspectRatios.slice(0, 5).map((r) => (
          <div key={r.ratio} className="vt-bar-row" role="listitem">
            <code>{r.ratio}</code>
            <div className="vt-bar-track"><div className="vt-bar" style={{ width: `${Math.max(r.pct, 3)}%` }} /></div>
            <span className="vt-meta">{r.pct}%</span>
          </div>
        ))}
      </div>
      <div className="vt-stats" style={{ marginTop: 16 }}>
        <div className="vt-stat"><strong>{t.radiusProfile || 'none'}</strong>corners{t.typicalRadius ? ` (${t.typicalRadius}px)` : ''}</div>
        <div className="vt-stat"><strong>{t.overlays.count}</strong>with overlays</div>
        <div className="vt-stat"><strong>{t.grayscale.count}</strong>greyscale</div>
        <div className="vt-stat"><strong>{t.duotone.detected ? 'Yes' : 'No'}</strong>duotone</div>
      </div>
      {t.duotone.detected && <p className="vt-meta" style={{ marginTop: 10 }}>{t.duotone.evidence.join('. ')}.</p>}
    </section>
  );
}

function KitCard({ manifest, projectId }) {
  const kit = manifest.logoKit;
  const [html, setHtml] = useState(null);
  const sheet = 'logo-kit/logo-usage-sheet.html';
  useEffect(() => {
    let live = true;
    setHtml(null);
    if (!kit) return undefined;
    fetchPackBlob(projectId, `f=${encodeURIComponent(sheet)}`).then(async (b) => { if (live && b) setHtml(await b.text()); });
    return () => { live = false; };
  }, [projectId, kit]);

  if (!kit) {
    return (
      <section className="vt-card vt-tone-grey as-wide"><div className="vt-card-head"><h2>Logo kit</h2></div>
        <p className="vt-note">No logo kit was made because no logo was found.</p></section>
    );
  }
  const c = kit.clearSpace;
  return (
    <section className="vt-card vt-tone-purple as-wide" aria-labelledby="as-kit">
      <div className="vt-card-head">
        <h2 id="as-kit" style={{ color: 'var(--navy)' }}>Logo kit</h2>
        <p style={{ color: 'var(--navy)', opacity: 0.7 }}>{kit.source === 'traced' ? 'Vectorised from a raster' : kit.source === 'svg' ? 'Vector' : 'Raster only'}</p>
      </div>
      <div className="vt-stats">
        <div className="vt-stat"><strong>{c.unit}px</strong>clear space (x)</div>
        <div className="vt-stat"><strong>{kit.minimumSize.width}px</strong>minimum width{kit.minimumSize.basis === 'estimated' ? ' (est.)' : kit.minimumSize.basis === 'site' ? ' (as the site uses it)' : ''}</div>
        <div className="vt-stat"><strong>{kit.brand.hex}</strong>{kit.brand.neutral ? 'plate (black and white brand)' : `on-brand colour, from ${kit.brand.source}`}</div>
        <div className="vt-stat"><strong>{kit.variants.length}</strong>versions</div>
      </div>
      <p className="as-lede" style={{ color: 'var(--navy)' }}>
        {c.rule}.{' '}
        {c.honoured === null ? 'The page leaves open space around the logo.' : c.honoured ? `The site keeps to it (nearest content ${Math.round(c.observed.min)}px away).` : `The site is tighter than that (nearest content ${Math.round(c.observed.min)}px away).`}
      </p>
      {kit.notes.map((n) => <p key={n} className="vt-meta" style={{ color: 'var(--navy)' }}>{n}</p>)}
      <div className="as-sheet">
        {html
          ? <iframe title="Logo usage sheet" sandbox="" srcDoc={html} className="as-sheet-frame" />
          : <div className="vt-skeleton" aria-hidden />}
      </div>
      <p style={{ margin: '12px 0 0', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="vt-btn vt-btn-navy vt-btn-sm" disabled={!html} onClick={() => save(new Blob([html], { type: 'text/html' }), 'logo-usage-sheet.html')}>Download usage sheet</button>
        {kit.variants.slice(0, 5).map((v) => (
          <button key={v.file} type="button" className="vt-btn vt-btn-quiet vt-btn-sm"
            onClick={async () => { const b = await fetchPackBlob(projectId, `f=${encodeURIComponent(v.file)}`); if (b) save(b, v.file.split('/').pop()); }}>
            {v.name.replace('-', ' ')}
          </button>
        ))}
      </p>
    </section>
  );
}

export default function AssetsTab({ projectId, canEdit }) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [manifest, setManifest] = useState(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [zipBusy, setZipBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await vaultFetch(`/api/vault/projects/${projectId}/assets`);
    if (res.ok) { setState({ status: 'ready', data: res.body, error: null }); setManifest(res.body.manifest); }
    else setState({ status: 'error', data: null, error: res.body });
  }, [projectId]);
  useEffect(() => { load(); }, [load]);

  const build = async () => {
    setBusy(true); setNote(null); setActionError(null);
    const res = await vaultFetch(`/api/vault/projects/${projectId}/assets`, { method: 'POST', body: '{}' });
    setBusy(false);
    if (!res.ok) { setActionError(res.body); return; }
    if (!res.body.delivered) { setNote(res.body.message); return; }
    setManifest(res.body.manifest);
    setNote(`Pack built: ${res.body.manifest.counts.icons} icons, ${res.body.manifest.counts.logos} logos.${res.body.zipAvailable ? '' : ' It could not be saved for download on this server.'}`);
    load();
  };

  const zip = async () => {
    setZipBusy(true);
    const blob = await fetchPackBlob(projectId, 'zip=1');
    setZipBusy(false);
    if (blob) save(blob, `designlang-assets-${manifest?.host || 'site'}.zip`); else setActionError({ error: 'The pack has expired. Build it again.' });
  };

  if (state.status === 'loading') return <div className="vt-skeleton" aria-hidden />;
  if (state.status === 'error') return <ErrorNote error={state.error?.error} code={state.error?.code} />;
  const { allowed, canBuild } = state.data;
  const mayBuild = canEdit && canBuild;

  return (
    <div className="as-root">
      <section className="vt-card vt-tone-lime as-hero" aria-labelledby="as-title">
        <div>
          <h2 id="as-title" style={{ color: 'var(--navy)' }}>Asset pack <span className="vt-chip vt-chip-pin">Pro</span></h2>
          <p style={{ margin: '6px 0 0', color: 'var(--navy)', maxWidth: '60ch' }}>
            Every icon as an SVG sprite and single files, matched to Lucide, Heroicons, Tabler, Material Symbols, Phosphor and Font Awesome. The logo with a kit
            (one colour, reversed, on-brand, clear space, minimum size), favicons, app icons, social images and how the site treats its images.
          </p>
          {manifest && <p className="vt-meta" style={{ marginTop: 8, color: 'var(--navy)' }}>Built {new Date(manifest.generatedAt).toLocaleString()} from {manifest.url}.</p>}
        </div>
        <div className="as-actions">
          {mayBuild && (
            <button type="button" className="vt-btn vt-btn-navy" onClick={build} disabled={busy || !allowed}>
              {busy ? 'Reading the site…' : manifest ? `Rebuild (${ASSET_PACK_CREDITS} credits)` : packLabel()}
            </button>
          )}
          {manifest && (
            <button type="button" className="vt-btn vt-btn-quiet" onClick={zip} disabled={zipBusy}>{zipBusy ? 'Preparing…' : 'Download ZIP'}</button>
          )}
        </div>
      </section>
      {!allowed && <p className="vt-meta">The asset pack is part of Pro. <a href="/pricing" style={{ textDecoration: 'underline' }}>See plans</a>.</p>}
      {busy && <p className="vt-note" role="status">Collecting icons, logos and images. This takes about a minute.</p>}
      {note && <p className="vt-banner" role="status" style={{ padding: '12px 18px', borderRadius: 16, background: 'var(--lime)', color: 'var(--navy)', fontWeight: 500 }}>{note}</p>}
      {actionError && <ErrorNote error={actionError.error} code={actionError.code} />}

      {!manifest && !busy && (
        <div className="vt-empty vt-tone-purple">
          <h2>No pack yet</h2>
          <p>Build one to see this site&apos;s icons, logo kit and image treatment. It costs {ASSET_PACK_CREDITS} credits, handed back if nothing is found.</p>
        </div>
      )}

      {manifest && (
        <div className="as-layout">
          <IconsCard manifest={manifest} projectId={projectId} />
          <KitCard manifest={manifest} projectId={projectId} />
          <LogosCard manifest={manifest} projectId={projectId} />
          <GraphicsCard manifest={manifest} projectId={projectId} />
          <TreatmentCard manifest={manifest} />
          <FilesCard manifest={manifest} projectId={projectId} />
        </div>
      )}
    </div>
  );
}
