// The three job mocks on the homepage, each a drawing of the real output:
// the re-theme pull request, Brand Guard in an editor and on a pull request,
// and the Monday competitor brief. Every mock plays one short sequence the
// first time it scrolls into view (PlayOnView) and is drawn final otherwise.
// The content is an example; company names in the brief are made up.

const PrIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="4" cy="3.5" r="1.8" /><circle cx="4" cy="12.5" r="1.8" /><circle cx="12" cy="12.5" r="1.8" /><path d="M4 5.3v5.4M12 10.7V7a3 3 0 0 0-3-3H7" /><path d="m8.5 2.3-1.7 1.7 1.7 1.7" /></svg>
);

const FILES = [
  ['tailwind.config.ts', 18, 11],
  ['app/globals.css', 42, 37],
  ['components/ui/button.tsx', 6, 6],
  ['components/ui/card.tsx', 4, 4],
  ['app/layout.tsx', 3, 2],
];

function MiniApp({ variant }) {
  return (
    <div className={`mk-app mk-app-${variant}`}>
      <div className="mk-app-nav"><i /><i /><i /></div>
      <div className="mk-app-body">
        <span className="mk-app-h" />
        <span className="mk-app-line" />
        <span className="mk-app-line short" />
        <div className="mk-app-row"><span className="mk-app-tile" /><span className="mk-app-tile" /></div>
        <span className="mk-app-btn" />
      </div>
    </div>
  );
}

export function RethemeMock() {
  return (
    <div
      className="mk mk-pr"
      data-play
      role="img"
      aria-label="Example pull request #142, Re-theme to linear.app, opened by designlang on a repository called acme/web. Five files change: the Tailwind config, globals.css, the shadcn button and card, and the root layout's font. Before and after screenshots of the app's dashboard sit side by side, and a check reports a brand match of 94, up from 38."
    >
      <div className="mk-pr-head" aria-hidden="true">
        <div className="mk-pr-title">
          <span className="mk-pr-state"><PrIcon />Open</span>
          <b>Re-theme to linear.app</b>
          <span className="mk-pr-num">#142</span>
        </div>
        <p className="mk-pr-sub"><b>designlang</b> wants to merge 1 commit into <code>main</code> from <code>designlang/retheme-linear-app</code></p>
      </div>

      <div className="mk-pr-grid" aria-hidden="true">
        <ul className="mk-files">
          {FILES.map(([name, add, del], i) => (
            <li key={name} className="pa" style={{ '--i': i }}>
              <code>{name}</code>
              <span className="mk-add">+{add}</span>
              <span className="mk-del">−{del}</span>
            </li>
          ))}
        </ul>

        <div className="mk-shots">
          <figure>
            <MiniApp variant="before" />
            <figcaption>Before</figcaption>
          </figure>
          <figure className="mk-shot-after">
            <div className="mk-wipe pa"><MiniApp variant="after" /></div>
            <MiniApp variant="before" />
            <figcaption>After</figcaption>
          </figure>
        </div>
      </div>

      <div className="mk-check pa" aria-hidden="true">
        <span className="mk-check-dot" />
        <span><b>designlang / brand match</b> 94 against linear.app, up from 38</span>
        <span className="mk-check-pass">Passed</span>
      </div>
    </div>
  );
}

export function GuardMock() {
  return (
    <div
      className="mk mk-guard"
      data-play
      role="img"
      aria-label="Example: in an editor, the AI agent calls designlang's get_brand_rules tool over MCP and gets back the brand's primary colour #8a4fe0, a 12px radius and the font Plus Jakarta Sans. Below, a pull request review flags the line bg-[#3b82f6] rounded-md as off-brand, names the token it should use, and offers a one-click fix commit, which is then applied."
    >
      <div className="mk-editor" aria-hidden="true">
        <div className="mk-tabs"><span className="is-on">PricingCard.tsx</span><span>Agent</span></div>
        <div className="mk-call pa">
          <span className="mk-call-tool">designlang.get_brand_rules</span>
          <span className="mk-call-from">MCP, called by Claude</span>
          <pre>{`{
  "color.primary": "#8a4fe0",
  "radius.card":   "12px",
  "font.sans":     "Plus Jakarta Sans"
}`}</pre>
        </div>
      </div>

      <div className="mk-review" aria-hidden="true">
        <div className="mk-review-file"><code>components/PricingCard.tsx</code></div>
        <div className="mk-code">
          <div className="mk-ln"><span>41</span><code>{'<Card className="p-6">'}</code></div>
          <div className="mk-ln mk-ln-bad pa"><span>42</span><code>{'  <Button className="bg-[#3b82f6] rounded-md">'}</code></div>
          <div className="mk-ln mk-ln-fixed pa"><span>42</span><code>{'  <Button className="bg-primary rounded-card">'}</code></div>
          <div className="mk-ln"><span>43</span><code>{'    Upgrade'}</code></div>
        </div>
        <div className="mk-note pa">
          <p><b>Off-brand colour and radius.</b> <code>#3b82f6</code> is not in your palette; use <code>bg-primary</code> (#8a4fe0). Cards and buttons use <code>rounded-card</code> (12px).</p>
          <span className="mk-note-btn"><span className="mk-note-idle">Commit fix</span><span className="mk-note-done">Fixed in 3e1f9a2</span></span>
        </div>
      </div>
    </div>
  );
}

const BRIEF = [
  { tag: 'Pricing', site: 'halcyon.io', text: 'Moved Teams from $20 to $24 a seat and added an annual-only Scale plan.', why: 'Your Team plan is now the cheapest in the group.' },
  { tag: 'Rebrand', site: 'pillar.dev', text: 'New palette and typeface across the homepage and docs. Primary went from green to near-black.', why: 'Three of five competitors now lead with a dark hero.' },
  { tag: 'Launch', site: 'fernway.com', text: 'A new /ai page went live on Thursday, linked from the main nav.', why: 'Their first page aimed at your AI buyers.' },
];

export function IntelMock() {
  return (
    <div
      className="mk mk-brief"
      data-play
      role="img"
      aria-label="Example weekly design brief email from designlang, subject: 3 changes at your competitors this week. It lists a pricing change at halcyon.io with before and after price cards, a rebrand at pillar.dev and a new launch page at fernway.com, each with a line on why it matters. The company names are made up."
    >
      <div className="mk-mail-head" aria-hidden="true">
        <span className="mk-mail-from"><i />designlang brief</span>
        <span className="mk-mail-time">Mon 08:00</span>
        <b className="mk-mail-subj">3 changes at your competitors this week</b>
      </div>
      <ul className="mk-items" aria-hidden="true">
        {BRIEF.map((b, i) => (
          <li key={b.site} className="pa" style={{ '--i': i }}>
            <div className="mk-item-top"><span className={`mk-tag mk-tag-${b.tag.toLowerCase()}`}>{b.tag}</span><b>{b.site}</b></div>
            <p>{b.text}</p>
            {i === 0 && (
              <div className="mk-ba">
                <div className="mk-price"><span>Teams</span><b>$20</b><small>Before</small></div>
                <div className="mk-price is-new"><span>Teams</span><b>$24</b><small>After</small></div>
              </div>
            )}
            <p className="mk-why">{b.why}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
