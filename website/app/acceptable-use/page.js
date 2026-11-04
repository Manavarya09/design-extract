import { SITE_URL } from '../seo-config';
import Art from '../components/Art';

export const metadata = {
  title: 'Acceptable use — designlang',
  description: 'What designlang may and may not be used for: measure and build on your own brand, never pass off, copy trademarks or impersonate.',
  alternates: { canonical: `${SITE_URL}/acceptable-use` },
};

export default function AcceptableUsePage() {
  return (
    <main className="acct-page legal">
      <Art name="brand" className="is-hero" sizes="(max-width: 900px) 100vw, 760px" priority />
      <h1 className="acct-title">Acceptable use</h1>
      <p className="acct-lede">designlang is for measuring design and building on brands you own or are licensed to use.</p>

      <h2>You may</h2>
      <ul>
        <li>Measure any public page for research, reference, accessibility checks and benchmarking.</li>
        <li>Build, check and fix your own product against your own brand, or a client&apos;s brand with their permission.</li>
        <li>Compare your design with others&apos; to make yours more distinct.</li>
      </ul>

      <h2>You may not</h2>
      <ul>
        <li>Pass off: make something that could be mistaken for another company&apos;s product, site or materials.</li>
        <li>Copy trademarks, logos, brand names, licensed font files or images that are not yours.</li>
        <li>Impersonate a person or organisation, or build pages meant to collect someone&apos;s credentials or payment details.</li>
        <li>Read pages behind a login you are not entitled to, or get around a site&apos;s access controls.</li>
        <li>Use the Slop Score or the index to harass or publicly shame a named person or small business.</li>
      </ul>

      <h2>Brand files and re-theming</h2>
      <p>Creating a brand file or re-theming to a brand means confirming: <strong>I own or am licensed to use this brand.</strong> designlang never copies logos or font files into your project.</p>

      <h2>If someone breaks this policy</h2>
      <p>We may remove content and close accounts. To report misuse, write to <span className="legal-mail">manavarya0178@gmail.com</span>.</p>
    </main>
  );
}
