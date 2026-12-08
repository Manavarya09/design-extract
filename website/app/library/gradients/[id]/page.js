// /library/gradients/<id>: one gradient. The studio (every colour and setting,
// shown on a hero, a card or a plain surface, kept in the address so a link
// brings it back), the CSS, Tailwind and React it writes, the install command,
// how it is made and what else is in its group.

import { notFound } from 'next/navigation';
import { pageMeta } from '../../../../lib/seo/meta.js';
import { libraryItemLd, itemTitle, itemDescription } from '../../../../lib/seo/library.js';
import JsonLd from '../../../components/marketing/JsonLd';
import { GRADIENT_ITEMS, GRADIENT_GROUPS, getGradient, usageOf } from '../../../../lib/library/gradients.js';
import { installCommand } from '../../../../lib/library/registry.js';
import CopyCmd from '../../../components/CopyCmd';
import { SideList } from '../../LibraryPreview';
import { GradientStudio, GradientMini } from '../../gradient/Gradient';
import '../../../packs/packs.css';
import '../../library.css';
import '../../sound/sound.css';
import '../../gradient/gradient.css';

export const dynamicParams = false;

export function generateStaticParams() {
  return GRADIENT_ITEMS.map((g) => ({ id: g.id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const g = getGradient(id);
  if (!g) return {};
  return pageMeta({ title: itemTitle(g), description: itemDescription(g), path: `/library/${g.slug}` });
}

const HOW = {
  surface: 'Layers of CSS gradients on one element, with the colours as custom properties. Film grain, when it has any, is a tile of SVG noise on a ::after layer behind the content, blended with overlay, so it never covers your text. Nothing to load: no image, no canvas, no script.',
  text: 'A gradient clipped to the letters with background-clip: text. The words stay real text: selectable, searchable and read out by screen readers.',
  fluid: 'An SVG of soft shapes, pushed into swirls by fractal noise (feTurbulence and feDisplacementMap) and blurred, with light streaks smeared along one direction. It is drawn in the browser as a background image from a few numbers, so there is no image file to load. Film grain is a tile of SVG noise on a ::after layer behind the content, so it never covers your text.',
  webgl: 'A fragment shader, run by WebGL on the graphics card: it works out the colour of every pixel, every frame, from noise, so the picture folds, drifts and glows in ways CSS cannot. A small runtime inside the component draws it at no more than 1.5 pixels per CSS pixel, stops when it is off screen, draws one still frame for people who ask for less motion, and leaves a CSS gradient in place where there is no WebGL. Grain is drawn in the shader, so it moves with the picture.',
  border: 'Two backgrounds on one element: the card colour on the padding box and the gradient on the border box, under a transparent border. The edge follows any corner radius you give it.',
};

export default async function GradientPage({ params }) {
  const { id } = await params;
  const g = getGradient(id);
  if (!g) notFound();
  const side = GRADIENT_GROUPS.map((x) => ({ group: x.group, items: x.items.map((y) => ({ slug: y.slug, name: y.name })) }));
  const at = GRADIENT_ITEMS.indexOf(g);
  const prev = GRADIENT_ITEMS[at - 1];
  const next = GRADIENT_ITEMS[at + 1];
  const inGroup = GRADIENT_ITEMS.filter((x) => x.group === g.group && x !== g).slice(0, 3);
  const moves = { drift: 'Drifts slowly', spin: 'Turns', pan: 'Slides through the text', shader: 'Live, every frame' }[g.motion];
  return (
    <main className="pk-page lb-page lb-item">
      <JsonLd data={libraryItemLd(g)} />
      <div className="lb-doc">
        <SideList groups={side} current={g.slug} label="Gradients" all="/library#gradient" />
        <div className="lb-doc-main">
          <nav aria-label="Breadcrumb">
            <ol className="lb-crumbs">
              <li><a href="/library">Library</a></li>
              <li><a href="/library#gradient">Gradients</a></li>
              <li>{g.group}</li>
            </ol>
          </nav>
          <header className="lb-dhead">
            <h1 className="lb-h1 lb-h1-item">{g.name}</h1>
            <p className="lb-lede">{g.summary}</p>
          </header>

          <GradientStudio id={g.id} />

          <section className="lb-use" aria-labelledby="lb-use-h">
            <div className="lb-use-get">
              <h2 id="lb-use-h">Install, free</h2>
              <CopyCmd cmd={installCommand(g.registryName)} />
              <p className="lb-note">Writes <code>components/gradients/{g.id}.tsx</code>, a React component with the colours above as its defaults. Or copy the CSS or the Tailwind utility from the studio, with your own settings in it.</p>
              <pre className="sd-usage" tabIndex={0} aria-label="Using it"><code>{usageOf(g)}</code></pre>
            </div>
            <div>
              <dl className="lb-facts">
                <div><dt>Group</dt><dd>{g.group}</dd></div>
                <div><dt>For</dt><dd>{g.use === 'surface' ? 'Backgrounds and sections' : g.use === 'text' ? 'Headlines and text' : 'Card and button edges'}</dd></div>
                <div><dt>Colours</dt><dd>{g.colours.length} {g.render ? 'colours' : 'stops'}{g.base ? ' and a base' : ''}{g.render ? ', set from props' : ', all custom properties'}</dd></div>
                <div><dt>Motion</dt><dd>{moves ? `${moves}; still for people who ask for less motion` : 'None'}</dd></div>
                <div><dt>Needs</dt><dd>{g.render === 'webgl' ? 'Nothing: the shader and its runtime are in the file' : g.render === 'svg' ? 'Nothing: CSS and an inline SVG, no image file' : 'Nothing: plain CSS, no image'}</dd></div>
                <div><dt>Browsers</dt><dd>{g.render === 'webgl' ? 'Every current browser (WebGL 1), with a CSS stand-in' : g.render === 'svg' ? 'Every current browser' : 'Every current browser (OKLCH blending since 2023)'}</dd></div>
              </dl>
              <p className="pk-fine">Written for designlang, MIT licence. <a href="/library/credits">Credits and licences</a>.</p>
            </div>
          </section>

          <section className="lb-block" aria-labelledby="gr-how-h">
            <div className="lb-block-head"><h2 id="gr-how-h">How it is made</h2></div>
            <p className="lb-prose lb-block-body">{g.render === 'webgl' ? HOW.webgl : g.render === 'svg' ? HOW.fluid : `${HOW[g.use]} Colours are blended in OKLCH by default, so the middle of a gradient between two bright colours stays bright instead of turning grey.`}</p>
          </section>

          {inGroup.length ? (
            <section className="lb-block" aria-labelledby="lb-more-h">
              <div className="lb-block-head"><h2 id="lb-more-h">More in {g.group}</h2><a href="/library#gradient">See them all</a></div>
              <ul className="lb-grid lb-grid-3">
                {inGroup.map((x) => <GradientMini key={x.id} id={x.id} />)}
              </ul>
            </section>
          ) : null}

          <nav className="lb-pager" aria-label="Previous and next">
            {prev ? <a href={`/library/${prev.slug}`}><span>Previous</span><b>{prev.name}</b></a> : <a href="/library#gradient"><span>Back to</span><b>All gradients</b></a>}
            {next ? <a href={`/library/${next.slug}`} className="is-next"><span>Next</span><b>{next.name}</b></a> : <a href="/library#gradient" className="is-next"><span>Back to</span><b>All gradients</b></a>}
          </nav>
        </div>
      </div>
    </main>
  );
}
