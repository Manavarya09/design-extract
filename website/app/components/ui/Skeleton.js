// Loading placeholders. Use Skeleton for a single block, SkeletonCard for a card
// of text lines and SkeletonGrid for a page of cards. They announce "Loading"
// to screen readers once (role="status") and hide the shapes from them.

import './ui.css';

export default function Skeleton({ width = '100%', height = 16, radius, style, className = '' }) {
  return (
    <span
      className={`ui-skel ${className}`.trim()}
      aria-hidden="true"
      style={{ width, height, ...(radius != null && { borderRadius: radius }), ...style }}
    />
  );
}

export function SkeletonCard({ lines = 3, title = true, height }) {
  return (
    <div className="ui-skel-card" style={height ? { minHeight: height } : undefined} aria-hidden="true">
      {title && <Skeleton width="45%" height={22} />}
      {Array.from({ length: lines }, (_, i) => <Skeleton key={i} width={i === lines - 1 ? '70%' : '100%'} height={14} />)}
    </div>
  );
}

export function SkeletonRows({ rows = 4 }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div className="ui-skel-row" key={i}><Skeleton height={16} width={`${60 + ((i * 13) % 35)}%`} /><Skeleton height={14} /></div>
      ))}
    </div>
  );
}

// A grid of cards with a single polite "Loading" announcement.
export function SkeletonGrid({ count = 3, lines = 3, label = 'Loading' }) {
  return (
    <div role="status" aria-busy="true">
      <span className="ui-sr">{label}…</span>
      <div className="ui-skel-grid">
        {Array.from({ length: count }, (_, i) => <SkeletonCard key={i} lines={lines} />)}
      </div>
    </div>
  );
}

// One block with the announcement, for a page that is a single thing.
export function SkeletonPage({ label = 'Loading', lines = 4 }) {
  return (
    <div role="status" aria-busy="true">
      <span className="ui-sr">{label}…</span>
      <SkeletonCard lines={lines} />
    </div>
  );
}
