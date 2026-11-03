// A small mark for each of the three jobs, drawn in currentColor on a tinted
// tile: a before/after split for re-theme, a code bracket with a check for
// Brand Guard, a line that jumps for competitor intel.

const PATHS = {
  retheme: (
    <>
      <rect x="4" y="6" width="10" height="16" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
      <rect x="14" y="6" width="10" height="16" rx="3" fill="currentColor" />
    </>
  ),
  guard: (
    <>
      <path d="M9 7 4 14l5 7M19 7l5 7-5 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m10.5 14.5 2.5 2.5 4.5-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  intel: (
    <path d="M3 18h6l3-9 4 12 3-6h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  ),
};

export function JobGlyph({ job, className = '' }) {
  return (
    <span className={`job-glyph job-glyph-${job}${className ? ` ${className}` : ''}`} aria-hidden="true">
      <svg width="28" height="28" viewBox="0 0 28 28">{PATHS[job]}</svg>
    </span>
  );
}
