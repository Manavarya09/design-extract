import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isAcceptLabel, dismissConsent } from '../src/utils/consent.js';
import { launchChromium } from '../src/browser.js';

describe('isAcceptLabel', () => {
  it('accepts affirmative labels only', () => {
    for (const t of ['Accept all', 'I agree', 'Got it', 'OK', 'Allow cookies']) assert.equal(isAcceptLabel(t), true, t);
    for (const t of ['Reject all', 'Manage preferences', 'Accept necessary only', 'Cookie settings', 'Learn more', '', 'Sign up now']) assert.equal(isAcceptLabel(t), false, t);
  });
});

describe('dismissConsent', () => {
  it('clicks a known CMP button and one inside an open shadow root, and ignores a plain page', async (t) => {
    let browser;
    try { browser = await launchChromium({ headless: true }); } catch { t.skip('no browser'); return; }
    try {
      const page = await browser.newPage();
      await page.setContent('<h1>hi</h1><button id="x">Accept</button>');
      assert.equal((await dismissConsent(page, { settleMs: 0 })).dismissed, false, 'a stray Accept outside a consent surface is left alone');

      await page.setContent('<div id="banner"><button id="onetrust-accept-btn-handler" onclick="document.getElementById(\'banner\').remove()">Accept All</button></div>');
      const r = await dismissConsent(page, { settleMs: 0 });
      assert.equal(r.dismissed, true);
      assert.equal(await page.$('#banner'), null);

      await page.setContent('<div id="host"></div><script>const s=document.getElementById("host").attachShadow({mode:"open"});s.innerHTML=\'<button class="cky-btn-accept" onclick="this.getRootNode().host.remove()">Accept</button>\'</script>');
      assert.equal((await dismissConsent(page, { settleMs: 0 })).dismissed, true);
      assert.equal(await page.$('#host'), null);
    } finally { await browser.close(); }
  });

  it('does not click an off-origin link', async (t) => {
    let browser;
    try { browser = await launchChromium({ headless: true }); } catch { t.skip('no browser'); return; }
    try {
      const page = await browser.newPage();
      await page.setContent('<a href="https://evil.example/x"><button class="cky-btn-accept" onclick="window.__c=1">Accept</button></a>');
      assert.equal((await dismissConsent(page, { settleMs: 0 })).dismissed, false);
      assert.equal(await page.evaluate(() => window.__c), undefined);
    } finally { await browser.close(); }
  });
});
