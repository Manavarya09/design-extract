import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SITE_DESCRIPTION, SITE_KEYWORDS, DEFINITION } from '../seo-config';
import { siteLd } from '../../lib/marketing/schema.js';

// The CLI version from the repo's package.json, when the build can see it.
function cliVersion() {
  for (const p of [join(process.cwd(), '..', 'package.json'), join(process.cwd(), 'package.json')]) {
    try {
      const pkg = JSON.parse(readFileSync(p, 'utf8'));
      if (pkg.name === 'designlang') return pkg.version;
    } catch { /* try next */ }
  }
  return undefined;
}

// Site-wide JSON-LD: Organization, Person, WebSite and SoftwareApplication with
// the real plan prices. Page graphs (breadcrumbs, FAQ, HowTo, articles) are
// rendered by each page. All content is server-literal; "<" is escaped so the
// string cannot close the script tag.
export default function StructuredData() {
  const graph = siteLd({ description: SITE_DESCRIPTION, definition: DEFINITION, version: cliVersion(), keywords: SITE_KEYWORDS });
  const json = JSON.stringify(graph).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
