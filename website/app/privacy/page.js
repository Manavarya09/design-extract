import { SITE_URL } from '../seo-config';
import Art from '../components/Art';

export const metadata = {
  title: 'Privacy policy — designlang',
  description: 'designlang.app is a static site with no accounts. The designlang CLI runs on your machine and sends nothing to us.',
  alternates: { canonical: `${SITE_URL}/privacy` },
};

const UPDATED = '4 November 2026';

export default function PrivacyPage() {
  return (
    <main className="acct-page legal">
      <Art name="privacy" className="is-hero" sizes="(max-width: 900px) 100vw, 760px" priority />
      <h1 className="acct-title">Privacy policy</h1>
      <p className="acct-lede">Last updated {UPDATED}.</p>

      <h2>The CLI</h2>
      <p>The designlang command-line tool runs on your own machine. It visits the sites you point it at and writes the results to your disk. It does not send your results, your URLs or any usage data to us.</p>

      <h2>This website</h2>
      <p>designlang.app is a static site. There are no accounts, no sign-in and no forms that send us personal data. We do not set tracking cookies. Our host, Cloudflare, keeps standard request logs (such as IP address and the page requested) to run and protect the service.</p>

      <h2>Contact</h2>
      <p>Questions about privacy: <a href="mailto:manavarya0178@gmail.com">manavarya0178@gmail.com</a>.</p>
    </main>
  );
}
