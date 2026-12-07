export default function PillLink({ href, children }) {
  return (
    <a href={href} className="btn-pill">
      {children}
      <span className="btn-pill-arrow" aria-hidden>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14 14 4M6 4h8v8" /></svg>
      </span>
    </a>
  );
}
