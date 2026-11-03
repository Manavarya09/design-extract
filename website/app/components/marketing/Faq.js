// Visible FAQ as <details>, same look as the homepage list.
export default function Faq({ items }) {
  return (
    <div className="faq-list">
      {items.map(([q, a]) => (
        <details className="faq-item" key={q}>
          <summary className="faq-q">{q}</summary>
          <div className="faq-a">{a}</div>
        </details>
      ))}
    </div>
  );
}
