// The sections in the Website pack, grouped the way a marketing site is
// built. /packs and the library read the list from here.
export const CONTENTS = [
  ['Top of the page', ['Navigation bar with mobile menu', 'Announcement bar', 'Hero with product shot', 'Hero with sign-up form', 'Logo row']],
  ['Explaining the product', ['Feature grid', 'Feature with screenshot, left and right', 'How it works steps', 'Stats row', 'Comparison table']],
  ['Building trust', ['Testimonial quote', 'Testimonial wall', 'Customer story card', 'Frequently asked questions']],
  ['Closing the sale', ['Pricing table with monthly and yearly', 'Call to action band', 'Newsletter sign-up', 'Footer with link columns']],
];
export const SECTION_COUNT = CONTENTS.reduce((n, [, items]) => n + items.length, 0);
