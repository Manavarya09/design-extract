// Renders help center blocks (lib/marketing/docs.js) as plain elements.
// Inline `code` and [label](href) are parsed without innerHTML.

function Inline({ text }) {
  const parts = [];
  const re = /`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1] !== undefined) parts.push(<code key={m.index}>{m[1]}</code>);
    else {
      const ext = /^https?:/.test(m[3]);
      parts.push(<a key={m.index} href={m[3]} {...(ext ? { target: '_blank', rel: 'noreferrer' } : {})}>{m[2]}</a>);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

export { Inline };

export default function DocBlocks({ blocks }) {
  return blocks.map((b, i) => {
    const [type, a, c] = b;
    switch (type) {
      case 'p': return <p key={i}><Inline text={a} /></p>;
      case 'h2': return <h2 key={i}>{a}</h2>;
      case 'h3': return <h3 key={i}>{a}</h3>;
      case 'ul': return <ul key={i}>{a.map((t) => <li key={t}><Inline text={t} /></li>)}</ul>;
      case 'ol': return <ol key={i}>{a.map((t) => <li key={t}><Inline text={t} /></li>)}</ol>;
      case 'code': return <pre key={i} className="dk-pre" tabIndex={0}><code>{a}</code></pre>;
      case 'callout': return <div key={i} className={`dk-callout${c === 'note' ? ' is-note' : ''}`}><p><Inline text={a} /></p></div>;
      case 'table':
        return (
          <div key={i} className="dk-table-wrap">
            <table className="dk-table">
              <thead><tr>{a.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
              <tbody>{c.map((row, r) => <tr key={r}>{row.map((cell, k) => (k === 0 ? <th key={k} scope="row"><Inline text={cell} /></th> : <td key={k}><Inline text={cell} /></td>))}</tr>)}</tbody>
            </table>
          </div>
        );
      default: return null;
    }
  });
}
