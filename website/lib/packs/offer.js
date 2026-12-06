// The pre-sale terms for the first brand pack, in one place. /packs reads
// everything from here, so a change of price or date is one edit.

export const OFFER = {
  pack: 'Website pack',
  price: '$79',
  laterPrice: '$149',
  goal: 10,                       // pre-orders needed for the pack to be built
  closes: '5 January 2027',       // the day pre-orders are counted
  ships: '28 February 2027',      // delivery date if the goal is met
  // The Dodo Payments checkout link for the one-time pre-order. While this is
  // empty the page says pre-orders are not open yet and takes no money.
  checkoutUrl: 'https://checkout.dodopayments.com/buy/pdt_0NtUFCyU0iSHFnhSP0FE6?quantity=1',
  contact: 'manav@designlang.app',
};

// The sections planned for the pack, grouped the way a marketing site is
// built. The list can change before delivery; buyers are told if it does.
export const CONTENTS = [
  ['Top of the page', ['Navigation bar with mobile menu', 'Announcement bar', 'Hero with product shot', 'Hero with sign-up form', 'Logo row']],
  ['Explaining the product', ['Feature grid', 'Feature with screenshot, left and right', 'How it works steps', 'Stats row', 'Comparison table']],
  ['Building trust', ['Testimonial quote', 'Testimonial wall', 'Customer story card', 'Frequently asked questions']],
  ['Closing the sale', ['Pricing table with monthly and yearly', 'Call to action band', 'Newsletter sign-up', 'Footer with link columns']],
];
export const SECTION_COUNT = CONTENTS.reduce((n, [, items]) => n + items.length, 0);
