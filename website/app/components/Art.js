// One of the oil-paint illustrations in public/art, at two widths.
// `name` is the file stem, e.g. "gallery" for /art/art-gallery.webp.

export const ART = {
  showcase: { w: 1600, h: 900, alt: 'Oil painting of tiny people carrying the colours, type and spacing off a giant web page lying in a field' },
  proof: { w: 1600, h: 763, alt: 'Oil painting of eight framed website samples on a workbench, seven ticked off, a designer checking the last one' },
  cli: { w: 1600, h: 1067, alt: 'Oil painting of a developer on a rooftop at night with a laptop on his knees' },
  ai: { w: 1600, h: 1067, alt: 'Oil painting of a small robot at an easel copying a colour palette and type specimen' },
  faq: { w: 1600, h: 1600, alt: 'Oil painting of a person reading against a giant lavender question mark' },
  gallery: { w: 1600, h: 900, alt: 'Oil painting of visitors in a museum hall hung with paintings of websites' },
  'design-systems': { w: 1600, h: 900, alt: 'Oil painting of a woman on a library ladder pulling out a book of colour swatches' },
  studio: { w: 1600, h: 1067, alt: 'Oil painting of hands arranging paper cut-outs of buttons, cards and colour chips' },
  motion: { w: 1600, h: 1067, alt: 'Oil painting of a dancer spinning with ribbons of violet and lime paint' },
  features: { w: 1600, h: 900, alt: 'Oil painting of a palette holding a phone, tablet, laptop, brand book and colour chips' },
  platforms: { w: 1600, h: 1067, alt: 'Oil painting of a river of violet paint flowing into a phone, tablet, laptop and watch' },
  brandbook: { w: 1600, h: 1200, alt: 'Oil painting of a person on a park bench reading a book of colour palettes' },
  docs: { w: 1600, h: 900, alt: 'Oil painting of a figure walking a path of stepping stones shaped like design cards' },
  guides: { w: 1600, h: 1067, alt: 'Oil painting of a teacher at a lime board of colour swatches with three students' },
  changelog: { w: 1600, h: 1067, alt: 'Oil painting of a plant whose leaves shade from navy to lime, a new leaf unfurling' },
  blog: { w: 1600, h: 900, alt: 'Oil painting of a rocket made of colour swatches lifting off from a hill at sunrise' },
  compare: { w: 1600, h: 900, alt: 'Oil painting of a brass scale weighing neat colour chips against grey scraps' },
  signin: { w: 1600, h: 1600, alt: 'Oil painting of a lavender door standing open in a field, colour swatches drifting out' },
  limit: { w: 1600, h: 1067, alt: 'Oil painting of a tent at dusk with a laptop showing a terminal by the campfire' },
  404: { w: 1600, h: 1067, alt: 'Oil painting of a puzzled dog looking up at an empty picture frame' },
  loading: { w: 1600, h: 1600, alt: 'Oil painting of a brush painting a ring of colour dots' },
  privacy: { w: 1600, h: 1067, alt: 'Oil painting of a lavender padlock and a brass key on an indigo blanket' },
  slop: { w: 1600, h: 901, alt: 'Oil painting of a woman with a jeweller\'s loupe inspecting a pile of identical purple cards, one hand-painted card set apart' },
  leaderboard: { w: 1600, h: 901, alt: 'Oil painting of small robots painting web pages at easels while a woman hangs a scorecard on each' },
  index: { w: 1600, h: 901, alt: 'Oil painting of a map room whose walls are filled with measured colour swatches and type cards' },
  bench: { w: 1600, h: 901, alt: 'Oil painting of a tailor measuring a painted web page pinned to a dress form' },
  verify: { w: 1600, h: 1067, alt: 'Oil painting of a robot painter finishing a web page while a woman checks it with brass calipers' },
  brand: { w: 1600, h: 1067, alt: 'Oil painting of a brass seal pressing violet wax onto an open swatch book' },
  agency: { w: 1600, h: 1067, alt: 'Oil painting of a studio wall of client swatch books and a team reviewing reports' },
  originality: { w: 1600, h: 1067, alt: 'Oil painting of one lime and violet tree in a row of clipped grey trees' },
  'studio-preview': { w: 1600, h: 1067, alt: 'Oil painting of hands painting the last violet button onto a web page on an easel' },
  labs: { w: 1600, h: 901, alt: 'Oil painting of an observatory full of brass instruments pointed at a screen of web pages' },
  pricing: { w: 1600, h: 1067, alt: 'Oil painting of three glowing lanterns of different sizes on a shelf' },
  footer: { w: 1600, h: 686, alt: '' },
};

export default function Art({ name, className = '', sizes = '(max-width: 1480px) 100vw, 1480px', priority = false, alt }) {
  const a = ART[name];
  if (!a) return null;
  const base = `/art/art-${name}`;
  return (
    <div className={`pg-art pg-art-paint ${className}`.trim()}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${base}.webp`}
        srcSet={`${base}-800.webp 800w, ${base}.webp 1600w`}
        sizes={sizes}
        width={a.w}
        height={a.h}
        alt={alt ?? a.alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        {...(priority ? { fetchPriority: 'high' } : {})}
      />
    </div>
  );
}
