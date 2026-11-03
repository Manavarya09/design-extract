import ExtensionKeys from './ExtensionKeys';
import '../projects/projects.css';
import './extension.css';

export const metadata = {
  title: 'Chrome extension — designlang',
  description: 'Preview any site\'s palette and fonts from the toolbar, then save it to your designlang projects in one click.',
  alternates: { canonical: '/extension' },
};

const REPO_FOLDER = 'chrome-extension';

export default function ExtensionPage() {
  return (
    <main className="vt-page">
      <header className="vt-head">
        <div>
          <h1 className="vt-title">designlang for <strong>Chrome</strong></h1>
          <p className="vt-sub">See a site&apos;s palette, fonts and tokens without leaving the tab. Save it to your projects when it&apos;s worth keeping.</p>
        </div>
      </header>

      <section className="ext-hero" aria-labelledby="ext-what">
        <div className="ext-hero-copy">
          <h2 id="ext-what">A quick look now. The real read when you save.</h2>
          <p>
            The toolbar popup reads the page you are on and shows its colours, type and a few tokens straight away,
            using the same ideas as the engine. Nothing leaves your browser for that.
            Hit Save and designlang reads the page properly on our servers, spends one credit and adds it to your projects.
          </p>
          <a className="vt-btn vt-btn-navy" href="#install">Install it</a>
        </div>
        <div className="ext-hero-shot">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/extension/popup-preview.png" width="784" height="1656" alt="The designlang popup on a website: a navy card with the site name and a colour strip, then a palette grid, fonts, and tokens, with a Save to my projects button." />
        </div>
      </section>

      <h2 className="acct-subtitle" id="install">Install in three steps</h2>
      <ol className="ext-steps">
        <li>
          <h3>Load the extension</h3>
          <p>
            The Chrome Web Store listing is coming. Until then, open <code>chrome://extensions</code>, switch on
            <b> Developer mode</b>, choose <b>Load unpacked</b> and pick the <code>{REPO_FOLDER}</code> folder
            from the <a href="https://github.com/Manavarya09/design-extract/tree/main/chrome-extension">designlang repository</a>.
          </p>
        </li>
        <li>
          <h3>Make a key</h3>
          <p>Sign in below and make a key. It starts with <code>dlx_</code> and is shown once. Click the toolbar icon, then <b>Add key</b>, and paste it.</p>
        </li>
        <li>
          <h3>Save a site</h3>
          <p>Open any public website, click the designlang icon and press <b>Save to my projects</b>. The result links straight to the new project.</p>
        </li>
      </ol>

      <section className="vt-card" id="key" aria-labelledby="ext-key-h" style={{ marginBottom: 18 }}>
        <div className="vt-card-head"><h2 id="ext-key-h">Your extension keys</h2></div>
        <ExtensionKeys />
      </section>

      <h2 className="acct-subtitle">What it looks like</h2>
      <ul className="ext-shots">
        <li>
          <img src="/extension/popup-preview.png" width="784" height="1656" alt="The popup showing a local preview of a website." loading="lazy" />
          <div><h3>Instant preview</h3><p>Palette, fonts, spacing base, radii and text contrast, read from the tab. Tap a swatch to copy it, or copy everything as CSS variables.</p></div>
        </li>
        <li>
          <img src="/extension/popup-saved.png" width="784" height="1956" alt="The popup after saving, with a green card saying the site was saved and an Open project button." loading="lazy" />
          <div><h3>Saved to your projects</h3><p>One credit, one real extraction, and a link to the project where every future version of the site will sit.</p></div>
        </li>
        <li>
          <img src="/extension/popup-key.png" width="784" height="782" alt="The popup asking for a designlang key." loading="lazy" />
          <div><h3>Connect once</h3><p>Paste your key. It stays in this browser (<code>chrome.storage.local</code>) and can only save sites to your projects.</p></div>
        </li>
      </ul>

      <div className="ext-grid">
        <section className="vt-card" aria-labelledby="ext-perm">
          <h2 id="ext-perm">What it can access</h2>
          <ul>
            <li><b>activeTab</b>: the page you opened the popup on, only while you use it.</li>
            <li><b>scripting</b>: runs the page reader on that tab. No install warning, no always-on scripts.</li>
            <li><b>storage</b>: keeps your key in this browser.</li>
            <li><b>api.designlang.app</b>: the only site it talks to.</li>
          </ul>
        </section>
        <section className="vt-card vt-tone-lime" aria-labelledby="ext-cost">
          <h2 id="ext-cost">What it costs</h2>
          <p>
            The preview is free and local. Saving uses one credit, the same as running the site on designlang.app:
            3 free runs, then 200 credits a month on Pro. If the read fails, or nothing changed since your last save, the credit comes back.
          </p>
          <p className="ext-note" style={{ marginTop: 10 }}><a href="/pricing">See plans</a></p>
        </section>
      </div>
    </main>
  );
}
