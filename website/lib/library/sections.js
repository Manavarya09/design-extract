// The Website pack, section by section: the name each has on /packs
// (lib/packs/offer.js CONTENTS), its file in registry/website-pack, and what
// the library page says about it. The registry, the previews and the pages
// are all built from this list.

import { CONTENTS } from '../packs/offer.js';

// name on /packs → [slug, exported component, runs in the browser?, one line, keyboard and screen-reader notes]
const DETAIL = {
  'Navigation bar with mobile menu': ['navbar', 'Navbar', true, 'Brand, links, sign-in and one button. Below 768px the links move into a menu.', 'The menu button states whether it is open. Escape closes the menu and returns focus to the button.'],
  'Announcement bar': ['announcement-bar', 'AnnouncementBar', true, 'One line across the top of the page, with a link and a dismiss button.', 'The dismiss button has a name. The bar is a labelled region, so it can be skipped.'],
  'Hero with product shot': ['hero-product', 'HeroProduct', false, 'Headline and two buttons on the left; the product on the right, running off the edge on wide screens.', 'The drawn schedule is one image with a text description. Pass your own screenshot through shot.'],
  'Hero with sign-up form': ['hero-signup', 'HeroSignup', true, 'A full-width headline, an email form, and three facts set as a list.', 'The field has a visible label and a described note. The result is announced when the form is sent.'],
  'Logo row': ['logo-row', 'LogoRow', false, 'A short statement and six customer names. Takes image logos when you have them.', 'A plain list. Image logos take the customer name as their text.'],
  'Feature grid': ['feature-grid', 'FeatureGrid', false, 'One feature in a large panel with a picture, four more as ruled text. No icons.', 'Headings in order: one h2, then an h3 for each feature.'],
  'Feature with screenshot, left and right': ['feature-split', 'FeatureSplit', false, 'Text and points on one side, a screenshot on the other. side sets which.', 'The text always comes first in reading order, whichever side the picture is on.'],
  'How it works steps': ['how-it-works', 'HowItWorks', false, 'Three numbered steps in a row; a vertical line of steps on a phone.', 'An ordered list, so the count and order are announced. The large numerals are decoration.'],
  'Stats row': ['stats-row', 'StatsRow', false, 'A heading with its source, and three large figures on a panel.', 'A description list: each figure is read with its label.'],
  'Comparison table': ['comparison-table', 'ComparisonTable', false, 'Your product against two alternatives, row by row, with your column picked out.', 'A real table with row and column headers. Ticks and dashes read as Yes and No. On a narrow screen the table scrolls sideways and can be focused to scroll by keyboard.'],
  'Testimonial quote': ['testimonial-quote', 'TestimonialQuote', false, 'One long quote with its author, and the result it led to beside it.', 'A figure with a caption. Initials stand in for a photo and are hidden from screen readers.'],
  'Testimonial wall': ['testimonial-wall', 'TestimonialWall', false, 'Six quotes of different lengths in columns, one picked out in inverted colours.', 'A list of figures, read top to bottom in each column.'],
  'Customer story card': ['customer-story', 'CustomerStory', false, 'A two-part card: the headline number on the brand colour, the story and facts beside it.', 'One article with a heading, a description list and a link.'],
  'Frequently asked questions': ['faq', 'Faq', true, 'Heading and contact on the left, questions that open in place on the right.', 'Each question is a button that states whether its answer is open. Enter or Space toggles; Up, Down, Home and End move between questions. Closed answers are out of the tab order.'],
  'Pricing table with monthly and yearly': ['pricing-table', 'PricingTable', true, 'Three plans in one frame with a monthly and yearly switch.', 'The switch is a pair of radio buttons: Tab reaches it, the arrow keys change it. The new price is announced.'],
  'Call to action band': ['cta-band', 'CtaBand', false, 'A band in the brand colour with a headline, one button and one link.', 'Focus rings on the band use the band’s own text colour so they stay visible.'],
  'Newsletter sign-up': ['newsletter', 'Newsletter', true, 'What the newsletter is on the left, the form on the right, on a panel.', 'The field has a visible label and a described note. The result is announced when the form is sent.'],
  'Footer with link columns': ['footer', 'Footer', false, 'Brand and one sentence, four columns of links, and a legal row.', 'Each column is a labelled navigation region.'],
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
