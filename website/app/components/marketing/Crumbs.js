// Visible breadcrumb trail. items: [[label, href?], ...]; the last has no link.
export default function Crumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="mk-crumbs">
        {items.map(([label, href]) => (
          <li key={label}>{href ? <a href={href}>{label}</a> : <span aria-current="page">{label}</span>}</li>
        ))}
      </ol>
    </nav>
  );
}
