import JsonLd from '../../components/marketing/JsonLd';
import { breadcrumbLd } from '../../../lib/marketing/schema.js';
import { pageMeta } from '../../../lib/seo/meta.js';
import { awardsView, fmtDate, MIN_FIELD } from '../../../lib/awards/view.js';
import { CRAFTS, METHOD_VERSION } from '../../../lib/awards/crafts.js';
import { GENERIC_CHECKS, UI_DURATION_MAX_MS } from '../../../lib/awards/score.js';
import { KINDS, LEAGUES } from '../../../lib/awards/categories.js';
import { DETECTORS } from '../../../../src/slop/detectors.js';
import { AwardsNav } from '../parts.js';
import '../../marketing.css';
import '../awards.css';

export const metadata = pageMeta({
  title: `How the designlang awards are scored (method ${METHOD_VERSION})`,
  description: 'Every number in the designlang awards explained: the six crafts, their weights and sources, ties, leagues, refusals, awards, claims and what the score does not measure.',
  path: '/awards/method',
});

const SOURCES = {
  type: ['The extractor’s Typography Consistency score, unchanged.', 'Two font families or fewer scores 100, three scores 80, more scores 50. The score is then capped by the number of weights (up to 3: 100, 5: 90, 7: 80) and of font sizes (up to 8: 100, 14: 92, 20: 82), with points taken off beyond those.'],
  colour: ['The extractor’s Color Discipline score, unchanged.', 'From the number of distinct colours painted on the page: 12 or fewer scores 100, 25 or fewer 92, 40 or fewer 80, 60 or fewer 65, 100 or fewer 50, more 35. A page with no clear primary colour loses 15.'],
  system: ['The mean of four extractor scores: Spacing System, Border Radius Consistency, Shadow Consistency and CSS Tokenization.', 'Spacing scores highest when the values share one base unit. Radii score 100 at four or fewer distinct values. Shadows score highest with a small elevation scale. Tokenization measures how much of the styling is held in CSS variables.'],
  accessibility: ['The extractor’s WCAG 2.1 contrast audit, unchanged.', 'The share of text and background colour pairs that meet WCAG AA contrast. It covers contrast only. It does not test keyboard use, labels, focus order or screen readers, and a high score here is not a claim that a site is accessible.'],
  motion: ['Worked out by this method. The extractor measures motion but does not score it.', `Three parts. Duration scale, 40 points: three or more interface durations score 40, two score 28, one scores 15. Durations over ${UI_DURATION_MAX_MS / 1000} seconds are loops, not interface motion, and are left out. Easing choice, 30 points: 30 when the most-used easing is a custom curve, ease-out or a spring, 20 for ease-in-out or ease-in, 10 for linear or steps. Easing focus, 30 points: the share of all easing uses carried by the most-used family, times 30.`],
  originality: ['100 minus the extractor’s Slop Score.', 'The Slop Score counts known tells of generic, template-built pages. See the list below for the checks that run on a stored reading.'],
};

export default function MethodPage() {
  const view = awardsView();
  const checks = DETECTORS.filter((d) => GENERIC_CHECKS.includes(d.id));
  return (
    <main className="aw">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Awards', '/awards'], ['Method', '/awards/method']])] }} />
      <section className="aw-top">
        <div className="wrap">
          <AwardsNav current="/awards/method" asOf={fmtDate(view.asOf)} />
          <h1 className="h1">How the score <strong>works</strong></h1>
          <div className="aw-prose">
            <p>The awards rank websites on what designlang measures when it reads a page in a real browser. There is no jury and no vote. Nobody can pay for a place or a score. This page explains every number on the board, so anyone can check a score against the reading it came from.</p>

            <h2 id="reading">1. What is read</h2>
            <p>One reading is one page of a site, normally its home page, loaded in a real browser at desktop width. The extractor records the colours, fonts, sizes, spacing, radii, shadows and motion the page actually renders, runs a contrast audit, and writes the result to a reading file. Each site page links to its reading file, and each number names the section of the file it came from.</p>
            <p>A score describes that page on the day it was read. It is not a judgement of the company, the product or the people who made it.</p>

            <h2 id="crafts">2. The six crafts</h2>
            <p>The overall score is the weighted mean of six craft scores, each from 0 to 100. Where the extractor already produces a score, the awards use it unchanged.</p>
          </div>
          <div className="aw-table-wrap">
            <table className="aw-table">
              <thead><tr><th>Craft</th><th>Weight</th><th>Source</th><th>What it measures</th></tr></thead>
              <tbody>
                {CRAFTS.map((c) => (
                  <tr key={c.id} id={c.id}>
                    <td><b>{c.label}</b><br />Award: {c.award}</td>
                    <td className="num">{c.weight}%</td>
                    <td>{SOURCES[c.id][0]}</td>
                    <td>{SOURCES[c.id][1]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="aw-prose">
            <p>The overall score is rounded to one decimal place. If a page has no transitions or animations, motion is not measured: it is left out and the other five crafts carry the score in proportion. It is never counted as zero or as full marks.</p>
            <p>Each site page also shows the extractor’s own Design System Score. That number does not include motion or genericness, so it differs from the awards score.</p>

            <h3 id="generic">The genericness checks</h3>
            <p>The full Slop Score runs {DETECTORS.length} checks, most of them on page-level facts read in the browser. A stored reading file holds enough to answer {checks.length} of them, so the board runs these {checks.length} and says so on every site page. A new reading through the claim flow will run the full set once that is connected.</p>
            <ul>
              {checks.map((d) => <li key={d.id}><b>{d.label}.</b> {d.why}</li>)}
            </ul>
            <p>These checks are automatic. They can misread a deliberate brand choice, for example a brand colour that sits close to a framework default. Each flag shows what was found so an owner can judge it.</p>

            <h2 id="refusals">3. Readings that get no score</h2>
            <p>A reading is refused, and the site left off the board, when:</p>
            <ul>
              <li><b>Bot check.</b> The page that loaded was a challenge or block page, not the site.</li>
              <li><b>Too thin.</b> The reading has no font families, fewer than four font sizes, or fewer than three colours.</li>
              <li><b>Incomplete.</b> The contrast audit found no colour pairs to test. Accessibility is a fifth of the score, so the site is not ranked on the rest.</li>
              <li><b>No score.</b> The reading has no Design System Score.</li>
            </ul>
            <p>Of the {view.sites.length + view.refused.length} sites read so far, {view.sites.length} are scored and {view.refused.length} are refused. The refused readings are listed on <a href="/awards#refused-h">the board</a> with the reason for each.</p>

            <h2 id="categories">4. Kinds of site and size leagues</h2>
            <p>Every site has a kind: {KINDS.map((k) => k.label).join(', ')}. The kind is a fact about the site, not a measurement, so it is set by hand for the sites read so far. For a new site it is suggested from the page type and confirmed by the owner when they claim the page.</p>
            <p>Every site also has a size league, from the number of elements the extractor analysed on the page:</p>
            <ul>{LEAGUES.map((l) => <li key={l.id}><b>{l.label}:</b> {l.range}.</li>)}</ul>
            <p>The league describes the page that was read, not the size of the company. A large page has more to keep consistent, so sites are compared with pages of a similar size. A kind or a league needs at least {MIN_FIELD} scored sites before leading it is shown as an honour.</p>

            <h2 id="ranking">5. Ranks and ties</h2>
            <p>Sites are ranked by score, highest first, overall or by one craft, across the whole board or within a kind and a league. Equal scores share a rank and the next rank is skipped: 1, 2, 2, 4.</p>

            <h2 id="awards">6. Awards</h2>
            <ul>
              <li><b>Best in each craft.</b> The highest craft score across all scored sites. A tie goes to the site with more evidence behind the score (for accessibility, more colour pairs tested), then to the higher overall score. If those are equal too, the award is shared.</li>
              <li><b>Site of the day, week and month.</b> The highest overall score among the sites whose current reading was taken in that period. Weeks run Monday to Sunday, in UTC. A period with no readings has no winner, and every award shows its dates.</li>
              <li><b>Most improved.</b> For a site with two or more readings, the newest overall score minus the one before it. Both must be scored under the same method version. Only a rise counts.</li>
            </ul>

            <h2 id="claims">7. Owners</h2>
            <p>The owner of a site can claim its page by proving control of the domain, with a meta tag in the head of the home page or a DNS TXT record. The proof should stay in place: if someone else later proves control of the same domain, the first owner's proof is checked again. They keep the claim while it is there, and whenever the check cannot be made. The claim moves only when the proof has been confirmed missing twice, at least seven days apart, and a hidden or removed page stays that way when it does. A claim never changes a score. It gives the owner:</p>
            <ul>
              <li>a badge that shows the live rank, and a certificate image;</li>
              <li>a new reading on request, at most once every seven days;</li>
              <li>the choice to hide the page or remove it. A hidden or removed site leaves the board, the awards and the badge.</li>
            </ul>
            <p>Anyone can also ask for removal without an account on the <a href="/takedown">takedown page</a>.</p>

            <h2 id="limits">8. What the score does not measure</h2>
            <ul>
              <li>Taste, originality of ideas, brand fit or how well the site serves its visitors.</li>
              <li>Content, performance, search ranking or conversion.</li>
              <li>Accessibility beyond colour contrast.</li>
              <li>Any page other than the one that was read, or any width other than desktop.</li>
            </ul>
            <p>The score rewards systems that are tight and consistent. A site can break those rules on purpose and be better for it. The board is a measurement, and it should be read as one.</p>

            <h2 id="versions">9. Versions</h2>
            <p>The method has a version number, shown on every page. A change to a weight, a formula, a refusal rule or a tie-break makes a new version. Scores from different versions are never compared, and most improved only counts readings scored under the same version.</p>
            <ul>
              <li><b>1.0.</b> First version. Six crafts; type, colour, spacing and consistency, and accessibility at 20% each; motion and least generic at 10% each.</li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
