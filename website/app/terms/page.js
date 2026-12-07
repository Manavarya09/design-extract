import Art from '../components/Art';
import { pageMeta } from '../../lib/seo/meta.js';

export const metadata = pageMeta({
  title: 'Terms — designlang',
  description: 'The terms for using designlang.app, the designlang app and the open-source designlang CLI.',
  path: '/terms',
});

const UPDATED = '6 November 2026';

export default function TermsPage() {
  return (
    <main className="acct-page legal">
      <Art name="privacy" className="is-hero" sizes="(max-width: 900px) 100vw, 760px" priority />
      <h1 className="acct-title">Terms</h1>
      <p className="acct-lede">Last updated {UPDATED}.</p>

      <h2>The CLI</h2>
      <p>designlang is open source under the MIT licence. You can use, copy and change it as that licence allows. It is provided as is, without warranty.</p>

      <h2>What designlang does</h2>
      <p>designlang measures what a web page renders: colours, type, spacing, corners and the like. The Slop Score, the Design Index, the AI Design Leaderboard and DesignBench publish those measurements for research, reference and benchmarking. A measurement is a statement about a rendered page on a given day, not a judgement of anyone&apos;s work or a claim about how it was made.</p>

      <h2>Using it responsibly</h2>
      <p>Only read sites you are allowed to. Respect each site&apos;s terms, its robots rules and the rights of its owners, including trademarks, logos, fonts and images. designlang reports what a page renders; it does not give you any rights to it. Using designlang to pass off, copy a brand or impersonate anyone is not allowed: see the <a href="/acceptable-use">acceptable use policy</a>.</p>

      <h2>Your brand files</h2>
      <p>When you create a brand file you confirm that you own the brand or are licensed to use it. You are responsible for what you confirm, and for the code you, your editor or designlang&apos;s suggestions produce from it. Review every change before you ship it.</p>

      <h2>What it costs</h2>
      <p>designlang is free to use. The command-line tool is open source. The hosted tools need a Google account and have a daily limit, which may change. Anything bought from designlang through Dodo Payments, our merchant of record, stays under the terms shown at the time of purchase.</p>

      <h2>Indemnity</h2>
      <p>If you use designlang to break the acceptable use policy or someone else&apos;s rights, you agree to cover the costs of any claim that results against designlang.</p>

      <h2>Removal requests</h2>
      <p>Site owners can have their site removed from the Design Index and from Slop Score share pages. See <a href="/takedown">how removal works</a>.</p>

      <h2>Contact</h2>
      <p><a href="mailto:manav@designlang.app">manav@designlang.app</a></p>
    </main>
  );
}
