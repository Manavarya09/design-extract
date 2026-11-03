// The CLI reference, rendered from lib/docs/cli-reference.json, which
// scripts/gen-cli-reference.mjs writes from bin/design-extract.js.

import ref from '../../../lib/docs/cli-reference.json';

function Options({ options }) {
  if (!options.length) return <p className="mk-cell-note">No options.</p>;
  return (
    <div className="dk-table-wrap">
      <table className="dk-table">
        <thead><tr><th scope="col">Option</th><th scope="col">Default</th><th scope="col">What it does</th></tr></thead>
        <tbody>
          {options.map((o) => (
            <tr key={o.flags}>
              <th scope="row"><code>{o.flags}</code></th>
              <td>{o.default === undefined ? '' : <code>{String(o.default)}</code>}</td>
              <td>{o.description}{o.mandatory ? ' Required.' : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Command({ id, cmd, heading }) {
  return (
    <section className="dk-cmd" id={id} aria-labelledby={`${id}-h`}>
      <h3 id={`${id}-h`}><code>{heading}</code></h3>
      <p>{cmd.description}</p>
      <pre className="dk-pre" tabIndex={0}><code>{cmd.usage}</code></pre>
      <Options options={cmd.options} />
    </section>
  );
}

export default function CliReference() {
  return (
    <>
      <p>
        Generated from the CLI source for version {ref.version}. Run <code>npx designlang --help</code> or{' '}
        <code>npx designlang &lt;command&gt; --help</code> for the same text in your terminal.
      </p>
      <ul className="dk-toc" aria-label="Commands">
        <li><a href="#extract">designlang &lt;url&gt;</a></li>
        {ref.commands.map((c) => <li key={c.name}><a href={`#${c.name}`}>{c.name}</a></li>)}
      </ul>
      <h2>Extract a site</h2>
      <Command id="extract" cmd={ref.root} heading="designlang <url>" />
      <h2>Other commands</h2>
      {ref.commands.map((c) => <Command key={c.name} id={c.name} cmd={c} heading={`designlang ${c.name}`} />)}
    </>
  );
}
