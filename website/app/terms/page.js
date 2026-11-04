import { SITE_URL } from '../seo-config';
import Art from '../components/Art';

export const metadata = {
  title: 'Terms — designlang',
  description: 'The terms for using designlang.app and the open-source designlang CLI.',
  alternates: { canonical: `${SITE_URL}/terms` },
};

const UPDATED = '4 November 2026';

export default function TermsPage() {
  return (
    <main className="acct-page legal">
      <Art name="privacy" className="is-hero" sizes="(max-width: 900px) 100vw, 760px" priority />
      <h1 className="acct-title">Terms</h1>
      <p className="acct-lede">Last updated {UPDATED}.</p>

      <h2>The CLI</h2>
      <p>designlang is open source under the MIT licence. You can use, copy and change it as that licence allows. It is provided as is, without warranty.</p>

      <h2>Using it responsibly</h2>
      <p>Only read sites you are allowed to. Respect each site’s terms, its robots rules and the rights of its owners, including trademarks, fonts and images. designlang reports what a page renders; it does not give you rights to it.</p>

      <h2>This website</h2>
      <p>The gallery, guides and docs on designlang.app are for information. We may change or remove them at any time.</p>

      <h2>Contact</h2>
      <p><a href="mailto:hello@designlang.app">hello@designlang.app</a></p>
    </main>
  );
}
