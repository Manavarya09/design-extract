// /library/credits: every third-party source the library and its
// previews use, with its licence. The list lives in lib/library/credits.js
// and is also written to registry/CREDITS.md.

import { pageMeta } from '../../../lib/seo/meta.js';
import { CREDITS, ORIGINAL, NOT_USED, BRAND_NOTE } from '../../../lib/library/credits.js';
import '../../packs/packs.css';
import '../library.css';

export const metadata = pageMeta({
  title: 'Credits and licences for the component library — designlang',
  description: 'Every open-source project the designlang website sections, UI components and their previews build on, with its licence and how it is used.',
  path: '/library/credits',
});

export default function CreditsPage() {
  return (
    <main className="pk-page">
      <section className="lb-top">
        <nav aria-label="Breadcrumb">
          <ol className="lb-crumbs">
            <li><a href="/library">Library</a></li>
            <li><span aria-current="page">Credits</span></li>
          </ol>
        </nav>
        <h1 className="acct-title lb-title">Credits and licences</h1>
        <p className="acct-lede">{ORIGINAL}</p>
        <p className="lb-prose">{NOT_USED}</p>
      </section>

      <section aria-labelledby="lb-cr-h">
        <h2 id="lb-cr-h" className="pk-h">What the library builds on</h2>
        <div className="lb-table-wrap">
          <table className="lb-credits">
            <thead>
              <tr><th scope="col">Source</th><th scope="col">By</th><th scope="col">Licence</th><th scope="col">How it is used</th><th scope="col">In what you install?</th></tr>
            </thead>
            <tbody>
              {CREDITS.map((c) => (
                <tr key={c.name}>
                  <th scope="row"><a href={c.url}>{c.name}</a></th>
                  <td>{c.by}</td>
                  <td>{c.licence}</td>
                  <td>{c.used}</td>
                  <td>{c.shipped}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="lb-note">Licences were read from each project’s own licence file on 6 December 2026.</p>
        <p className="lb-note">{BRAND_NOTE}</p>
      </section>
    </main>
  );
}
