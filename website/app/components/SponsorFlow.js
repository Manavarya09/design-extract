// The sponsors who keep designlang free, as a band of cards that flows
// sideways under the hero. Pure CSS: the track holds the list twice and slides
// by half its width, so the loop never shows a seam. It stops when someone
// hovers it or tabs into it, and stands still for people who ask for reduced
// motion. Each card shows the sponsor's own icon, taken from their site.
// Every link is a paid placement, so each carries rel="sponsored".

export const SPONSORS = [
  {
    name: 'Byteful',
    logo: '/sponsors/byteful.png',
    line: 'Ethical residential, mobile, ISP and datacenter proxies, plus scraping and AI automation tools. 10% off with DESIGNEXTRACT10.',
    href: 'https://byteful.com/',
  },
  {
    name: 'Infistar.cc',
    logo: '/sponsors/infistar.png',
    line: 'Claude, GPT, Gemini, Grok, DeepSeek and 200+ models with one key, from 0.1× official pricing.',
    href: 'https://www.infistar.cc/register?aff=K75QCZ2F&ref_source=link',
  },
  {
    name: 'Bloome',
    logo: '/sponsors/bloome.png',
    line: 'Deploys your AI clone to handle every audience conversation, running in the cloud, 24/7.',
    href: 'https://bloome.im/agent/join/XP8NQwFj?ref=9ZZRRy82',
  },
  {
    name: 'Atlas Cloud',
    logo: '/sponsors/atlas-cloud.svg',
    line: 'OpenAI-compatible inference behind designlang’s --smart classification.',
    href: 'https://www.atlascloud.ai/?utm_source=designlang&utm_medium=referral&utm_campaign=design-extract',
  },
];

function Cards({ hidden = false }) {
  return SPONSORS.map((s) => (
    <a
      key={s.name}
      className="spf-card"
      href={s.href}
      target="_blank"
      rel="sponsored noopener"
      {...(hidden && { tabIndex: -1 })}
    >
      <span className="spf-head">
        <img src={s.logo} alt="" width="28" height="28" loading="lazy" decoding="async" />
        <b>{s.name}</b>
      </span>
      <span className="spf-line">{s.line}</span>
    </a>
  ));
}

export default function SponsorFlow() {
  return (
    <div className="spf" aria-labelledby="spf-label">
      <p className="spf-label" id="spf-label">
        Sponsored by
        <span>They keep the CLI free and open source. <a href="/sponsors">Become a sponsor</a></span>
      </p>
      <div className="spf-view">
        <div className="spf-track">
          <Cards />
          {/* The second copy only completes the loop; screen readers and the
              keyboard skip it. */}
          <div className="spf-dup" aria-hidden="true">
            <Cards hidden />
          </div>
        </div>
      </div>
    </div>
  );
}
