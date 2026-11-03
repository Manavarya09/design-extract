// The three devices the responsive capture emulates. Mobile and tablet use
// touch, a device pixel ratio and a real mobile user agent, so sites that
// branch on the device (not just the width) serve what a phone or tablet sees.

export const DEVICES = [
  {
    id: 'mobile', label: 'Mobile', width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  },
  {
    id: 'tablet', label: 'Tablet', width: 834, height: 1194, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  },
  {
    id: 'desktop', label: 'Desktop', width: 1440, height: 900, deviceScaleFactor: 1, isMobile: false, hasTouch: false,
    userAgent: null,
  },
];

export const WIDTHS = Object.fromEntries(DEVICES.map((d) => [d.id, d.width]));

// Widths probed when looking for the exact width a layout flips at.
export const SCAN_LADDER = [320, 390, 480, 600, 768, 834, 1024, 1180, 1280, 1440, 1680];
