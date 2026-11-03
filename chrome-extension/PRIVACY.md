# designlang Chrome extension: privacy policy

## What stays on your device

- The **preview** (palette, fonts, tokens) is computed in the popup from the
  active tab's computed styles. It is not sent anywhere.
- Your **designlang key** is stored in `chrome.storage.local` in this browser.
  Remove it from the popup at any time.

## What is sent, and when

Only when you press **Save to my projects**: the address of the active tab
(without the fragment or any credentials) is sent to `api.designlang.app`
together with your key. The server reads that public page, saves the result to
your projects, and spends one credit. Opening the popup also calls
`api.designlang.app` once to check your key and plan, if a key is stored.

Nothing else is sent: no page content, cookies, form data or browsing history.

## Permissions

- `activeTab`: read the tab you opened the popup on, only while you use it.
- `scripting`: run the page reader in that tab.
- `storage`: keep your key.
- `https://api.designlang.app/*`: the only server the extension contacts.

No analytics, no tracking, no remote code, no background service worker.

## Contact

Questions: https://github.com/Manavarya09/design-extract/issues
