// The Website pack, section by section: the name each has on /packs
// (lib/packs/contents.js CONTENTS), its file in registry/website-pack, and what
// the library page says about it. The registry, the previews and the pages
// are all built from this list.

import { CONTENTS } from '../packs/contents.js';

// name on /packs → [slug, exported component, runs in the browser?, one line, keyboard and screen-reader notes]
const DETAIL = {
  'Navigation bar with mobile menu': ['navbar', 'Navbar', true, 'Brand, a product menu that opens a panel of links, sign-in and one button. Below 768px everything moves into a menu.', 'The product button and the menu button each state whether they are open. Escape closes the open one and returns focus to its button; the product panel also closes when focus leaves it.'],
  'Announcement bar': ['announcement-bar', 'AnnouncementBar', true, 'One line across the top of the page with a link and a dismiss button, in three tones.', 'The dismiss button has a name. The bar is a labelled region, so it can be skipped. The pulsing dot stops with reduced motion.'],
  'Hero with product shot': ['hero-product', 'HeroProduct', false, 'Headline, two buttons and a line of proof beside a drawn app window with two notices laid over it. Split or centred.', 'The drawn schedule is one image with a text description. Pass your own screenshot through shot. The entrance is skipped with reduced motion.'],
  'Hero with sign-up form': ['hero-signup', 'HeroSignup', true, 'A headline and an email form beside a working sample of the booking page: pick a day and a time.', 'The field has a visible label and a described note, and the result is announced. The sample is a labelled group of buttons that state which day and time are chosen.'],
  'Logo row': ['logo-row', 'LogoRow', false, 'Customer names drifting sideways as a marquee that pauses under the pointer. Takes image logos when you have them.', 'The names are a list; the second copy that closes the loop is hidden from screen readers. With reduced motion the row stands still and wraps.'],
  'Feature grid': ['feature-grid', 'FeatureGrid', false, 'A bento of five cells in different widths, each with a small drawing of the feature: a text thread, a queue, lanes, a form, a chart.', 'Headings in order: one h2, then an h3 for each feature. The drawings are decoration and are hidden from screen readers.'],
  'Feature with screenshot, left and right': ['feature-split', 'FeatureSplit', false, 'Text, points and one figure on one side; a drawn screen on a tilted sheet on the other. side sets which.', 'The text always comes first in reading order, whichever side the picture is on. Each drawn screen is one image with a text description.'],
  'How it works steps': ['how-it-works', 'HowItWorks', false, 'Three numbered steps on a line, each with a small drawing of what you do in it. The line runs down the side on a phone.', 'An ordered list, so the count and order are announced. The numerals and drawings are decoration.'],
  'Stats row': ['stats-row', 'StatsRow', false, 'Three large figures, each with a chart drawn from the numbers you pass: a trend line, bars, and a ratio.', 'A description list: each figure is read with its label. The charts repeat the figures and are hidden from screen readers.'],
  'Comparison table': ['comparison-table', 'ComparisonTable', false, 'Your product against two alternatives, row by row. Your column is filled and raised, with a button at its foot.', 'A real table with row and column headers. Ticks and dashes read as Yes and No. On a narrow screen the table scrolls sideways, keeps the feature names in view, and can be focused to scroll by keyboard.'],
  'Testimonial quote': ['testimonial-quote', 'TestimonialQuote', false, 'One long quote with its author, and the result it led to drawn beside it as before and after.', 'A figure with a caption. Initials stand in for a photo and are hidden from screen readers; the before and after are a description list.'],
  'Testimonial wall': ['testimonial-wall', 'TestimonialWall', false, 'Three columns of quotes drifting upwards at different speeds, pausing under the pointer, with one quote in inverted colours.', 'A list of figures. The copies that close each loop are hidden from screen readers. With reduced motion the wall stands still and shows every quote.'],
  'Customer story card': ['customer-story', 'CustomerStory', false, 'A two-part card: the headline number on the brand colour, and the story, a quote and the facts beside it.', 'One article with a heading, a quote with its source, a description list and a link.'],
  'Frequently asked questions': ['faq', 'Faq', true, 'Heading and a contact card on the left; on the right, questions that open in place, filtered by topic.', 'Each question is a button that states whether its answer is open. Enter or Space toggles; Up, Down, Home and End move between questions. Closed answers are out of the tab order. The topic buttons state which is chosen.'],
  'Pricing table with monthly and yearly': ['pricing-table', 'PricingTable', true, 'Three plans with a monthly and yearly switch, the saving worked out, and one plan raised.', 'The switch is a pair of radio buttons: Tab reaches it, the arrow keys change it. The new price and saving are announced.'],
  'Call to action band': ['cta-band', 'CtaBand', false, 'A band in the brand colour with a headline, one button, one link and a card from the product leaning out of it.', 'Focus rings on the band use the band’s own text colour so they stay visible. The drawn card is one image with a text description.'],
  'Newsletter sign-up': ['newsletter', 'Newsletter', true, 'A panel with the sign-up form on the left and the three most recent issues as links on the right.', 'The field has a visible label and a described note. The result is announced when the form is sent. Recent issues are an ordered list of links.'],
  'Footer with link columns': ['footer', 'Footer', false, 'Brand, a status line, four columns of links, a legal row, and the brand name set very large as an outline.', 'Each column is a labelled navigation region. The outlined name is decoration and is hidden from screen readers.'],
};

export const GROUPS = CONTENTS.map(([group, names]) => ({
  group,
  sections: names.map((name) => {
    const d = DETAIL[name];
    if (!d) throw new Error(`No section for “${name}”`);
    const [slug, component, client, summary, access] = d;
    return { slug, name, component, client, summary, access, group, file: `registry/website-pack/${slug}.tsx` };
  }),
}));

export const SECTIONS = GROUPS.flatMap((g) => g.sections);
export const getSection = (slug) => SECTIONS.find((s) => s.slug === slug) || null;

// The themes a preview can wear: the fitted brands, then nothing fitted.
export const THEME_KEYS = ['stripe', 'linear', 'posthog', 'none'];
