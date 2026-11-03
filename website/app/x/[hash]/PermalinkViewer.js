'use client';

import { useCallback, useState } from 'react';
import ResultViewer from '../../components/ResultViewer';
import ShareExtractionButton from '../../components/ShareExtractionButton';

export default function PermalinkViewer({ hash, url, title, summary, files }) {
  const [zipBusy, setZipBusy] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const handleDownloadZip = useCallback(async () => {
    setZipBusy(true);
    try {
      const { zipFilesToUrl } = await import('../../../lib/zip-files');
      const { url: blobUrl, filename } = await zipFilesToUrl(files, {
        name: `designlang-${hash.slice(0, 8)}`,
      });
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } finally { setZipBusy(false); }
  }, [files, hash]);

  const sharePermalink = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const link = `${window.location.origin}/x/${hash}`;
    try {
      await navigator.clipboard.writeText(link);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 1500);
    } catch {/* ignore */}
  }, [hash]);

  const arrow = (
    <span className="btn-pill-arrow" aria-hidden>
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14 14 4M6 4h8v8" /></svg>
    </span>
  );
  const tiles = [
    { tone: 'tone-purple', value: summary.colors, label: 'colors' },
    { tone: 'tone-lime', value: summary.spacingCount, label: 'spacing steps' },
    { tone: 'tone-grey', value: summary.shadowCount, label: 'shadows' },
    { tone: 'tone-white', value: summary.componentCount, label: 'components' },
    { tone: 'tone-navy', value: summary.score?.overall ?? '—', label: `score${summary.score?.grade ? `, grade ${summary.score.grade}` : ''}` },
  ];

  return (
    <main className="px-page">
      <div className="wrap">
        <section className="px-hero">
          <span className="count-pill">Permalink &middot; /x/{hash.slice(0, 8)}</span>
          <h1 className="h1 px-title">{title}</h1>
          <p className="px-url">{url}</p>
          <div className="pg-hero-cta">
            <a className="btn-pill" href={`/watch?u=${encodeURIComponent(url)}`}>Watch it extract{arrow}</a>
            <button type="button" onClick={sharePermalink} className="btn">
              {shareCopied ? 'Link copied' : 'Copy permalink'}
            </button>
            <a className="btn btn-ghost" href="/">Extract another</a>
          </div>
        </section>

        <div className="px-stats">
          {tiles.map((t, i) => (
            <div key={t.label} className={`stat-tile ${t.tone}`} data-reveal style={{ '--i': i % 3 }}>
              <span className="stat-num">{t.value}</span>
              <span className="stat-label">{t.label}</span>
            </div>
          ))}
        </div>

        <ResultViewer files={files} onDownloadZip={handleDownloadZip} downloadBusy={zipBusy} />

        {/* Download brand PDF posts the rebuilt brand HTML straight to the
            renderer, so it works without a second Blob round-trip. */}
        <div className="px-share">
          <ShareExtractionButton url={url} hash={hash} summary={summary} files={files} />
        </div>
      </div>
    </main>
  );
}
