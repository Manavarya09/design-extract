// Layout for help center pages: a sidebar of topics beside the content.
import { docsByGroup, EXTERNAL_DOCS } from '../../../lib/marketing/docs.js';
import { SITE_INDEX } from '../../../lib/marketing/site-index.js';
import DocsSearch from './DocsSearch';
import '../../marketing.css';

export default function DocsShell({ current, children }) {
  const groups = docsByGroup();
  return (
    <main>
      <div className="wrap dk-shell">
        <aside className="dk-side" aria-label="Documentation">
          <DocsSearch index={SITE_INDEX} />
          <nav aria-label="Topics" style={{ display: 'grid', gap: 22 }}>
            {groups.map((g) => (
              <div key={g.group}>
                <h2>{g.group}</h2>
                <ul>
                  {g.docs.map((d) => (
                    <li key={d.slug}>
                      <a href={`/docs/${d.slug}`} aria-current={current === d.slug ? 'page' : undefined}>{d.title}</a>
                    </li>
                  ))}
                  {EXTERNAL_DOCS.filter((e) => e.group === g.group).map((e) => (
                    <li key={e.href}><a href={e.href}>{e.title}</a></li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </aside>
        <div className="dk-content">{children}</div>
      </div>
    </main>
  );
}
