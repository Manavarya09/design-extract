import Art from '../components/Art';
import JsonLd from '../components/marketing/JsonLd';
import { breadcrumbLd } from '../../lib/marketing/schema.js';
import '../marketing.css';
import '../launch.css';
import { pageMeta } from '../../lib/seo/meta.js';

export const metadata = pageMeta({
  title: 'Contact — designlang',
  description: 'Talk to the person who builds designlang: questions, plans and billing, Labs evaluations, press, removal requests and bugs.',
  path: '/contact',
});

const EMAIL = 'manav@designlang.app';
const mail = (subject) => `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}`;

const WAYS = [
  { title: 'Questions, plans and billing', body: 'Anything about designlang, Pro, Team or Agency, extra Team seats, or an invoice.', href: mail('designlang: a question'), cta: 'Email me' },
  { title: 'Labs and partnerships', body: 'Private design evaluations for your model or app builder, or building something together.', href: mail('designlang Labs'), cta: 'Email about Labs' },
  { title: 'Remove a site or fix a number', body: 'Take your site out of the Design Index and the Slop Score, or tell me a measurement is wrong.', href: '/takedown', cta: 'How removal works' },
  { title: 'Bugs and feature requests', body: 'Something broke, or the CLI should do something it doesn’t yet. Public and searchable.', href: 'https://github.com/Manavarya09/design-extract/issues', cta: 'Open an issue' },
];

export default function ContactPage() {
  return (
    <main>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Contact', '/contact']])] }} />
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
            <h1 className="h1">Talk to the person who <strong>builds it</strong></h1>
            <p className="lede">designlang is made by Manav Arya Singh. Every message is read by me, usually within a day.</p>
            <div className="pg-hero-cta">
              <a className="btn-pill" href={mail('designlang: hello')}>Email me</a>
              <span className="ix-optout"><span>{EMAIL}</span></span>
            </div>
          </div>
          <Art name="faq" priority />
        </div>
      </section>
      <section className="section" aria-labelledby="ways-h">
        <div className="wrap">
          <header className="pg-section-head"><div><h2 id="ways-h" className="h2">What it&rsquo;s about</h2></div></header>
          <ul className="tells">
            {WAYS.map((w) => (
              <li key={w.title}>
                <h3>{w.title}</h3>
                <p>{w.body}</p>
                <a className="contact-link" href={w.href} {...(w.href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}>{w.cta}</a>
              </li>
            ))}
          </ul>
          <p className="ix-optout" style={{ marginTop: 18 }}>Also on <a href="https://x.com/manavaryasingh" target="_blank" rel="noreferrer">X (@manavaryasingh)</a>, <a href="https://www.linkedin.com/company/designlang" target="_blank" rel="noreferrer">LinkedIn</a> and <a href="https://github.com/Manavarya09" target="_blank" rel="noreferrer">GitHub</a>.</p>
        </div>
      </section>
    </main>
  );
}
