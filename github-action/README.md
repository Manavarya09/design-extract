# designlang Preview Gate

A GitHub Action for pull requests. It reads your **preview deploy**, compares its design tokens with a **baseline**, runs **Brand Check** on the files the PR changed, and posts **one comment** that it updates on every push:

- the token diff, grouped (Color, Type, Spacing, Shape, Shadow, Motion) with a severity per change,
- new accessibility regressions (a text/background pair that passed AA 4.5:1 in the baseline and fails now),
- Brand Check findings in the changed files, with the nearest token as the suggestion.

It can fail the job on severity, but only if you ask it to. By default it reports.

## Quick start

```yaml
name: Preview Gate
on:
  pull_request:
    paths: ['src/**', 'app/**', '**/*.css', 'tailwind.config.*']   # skip pushes that cannot change the design

permissions:
  contents: read
  pull-requests: write          # for the comment

jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '22' }

      # Wait for your host's preview, however you get its URL. Vercel example:
      - uses: patrickedqvist/wait-for-vercel-preview@v1.3.2
        id: preview
        with:
          token: ${{ secrets.GITHUB_TOKEN }}
          max_timeout: 300

      - uses: Manavarya09/design-extract/github-action@v13.3.2     # pin a release tag
        with:
          preview-url: ${{ steps.preview.outputs.url }}
          designlang-key: ${{ secrets.DESIGNLANG_KEY }}            # baseline = your saved project's latest snapshot
          fail-on: major                                           # none | patch | minor | major
          fail-on-a11y: true
          fail-on-brand: error                                     # none | error | warn
```

Netlify, Cloudflare Pages and the others work the same way: pass whatever URL your deploy step outputs.

### Baseline from a committed file instead (free, no account)

```yaml
      - uses: Manavarya09/design-extract/github-action@v13.3.2
        with:
          preview-url: ${{ steps.preview.outputs.url }}
          baseline: ./design-tokens.baseline.json
```

Make the file once with `npx designlang https://your-production-site.com` and commit the `*-design-tokens.json` it writes. Update it in the same PR when a design change is intended.

## How the preview is read

| `extract` | Where it runs | Needs |
|---|---|---|
| `local` (default) | The free engine, in your runner. Installs designlang and Chromium (about a minute). | Nothing. Works with a protected or private preview if the runner can reach it. |
| `hosted` | The designlang API reads the URL. Faster to start. Costs **1 credit** per run and needs Pro. | `designlang-key`. The preview must be public. |

## Where the baseline comes from

1. `baseline`: a tokens file in your repo (DTCG, designlang's `*-design-tokens.json`). Used when set.
2. Otherwise `designlang-key`: the saved project's **latest snapshot** (pinned snapshot for a pinned key). Reading it counts as one call of the key's monthly allowance, not a credit.

The same key supplies the design system for Brand Check. With a `baseline` file, Brand Check uses that file's tokens.

## Setup (the saved-project route)

1. Save your production site to a project on designlang.app (run it, then *Save*), or add a monitor so it stays current.
2. Open the project, go to **Connect**, create a key. A key that **follows the latest snapshot** is the right one for CI (Pro); a free key stays on the snapshot you pinned.
3. In GitHub: *Settings > Secrets and variables > Actions > New repository secret*, name `DESIGNLANG_KEY`, paste the key.
4. Add the workflow above.

Secrets are not available to workflows triggered by pull requests from forks. The gate then stops with a clear message; use a `baseline` file for fork-friendly runs (the token diff and Brand Check still work, but the comment falls back to the job summary because the token is read-only).

## Inputs

| Name | Default | Description |
|---|---|---|
| `preview-url` | | The preview deploy to read. Required (`url` is the old name and still works). |
| `baseline` | | Path to a committed tokens file. Wins over `designlang-key`. |
| `designlang-key` | | Context key (`dlk_...`) from a secret. Baseline and Brand Check system; required for `extract: hosted`. |
| `extract` | `local` | `local` or `hosted`. |
| `api-url` | `https://api.designlang.app` | Only change this for a self-hosted server. Must be https. |
| `wait-seconds` | `120` | Wait this long for the preview to answer. `0` skips. |
| `fail-on` | `none` | Fail when token drift reaches `patch`, `minor` or `major`. |
| `fail-on-a11y` | `false` | Fail on any new contrast regression. |
| `fail-on-brand` | `none` | Fail on Brand Check `error`s, or on `warn` and above. |
| `brand-check` | `true` | Run Brand Check on the PR's changed files. |
| `comment` | `true` | Post or update the PR comment. |
| `github-token` | `github.token` | Used for the comment and to list changed files. |

## Outputs

`result` (`pass`, `fail`, `error`), `changed-count`, `severity`, `a11y-regressions`, `brand-errors`, `version`.

## What the severities mean

| Severity | Examples |
|---|---|
| `patch` | A colour moved by less than a just-noticeable difference (dE under 2.3), a length changed by 1px or less, a token was added. |
| `minor` | A palette colour or primitive changed visibly, a length changed by under 25%, a primitive was removed. |
| `major` | A brand or semantic colour changed a lot (dE 10 or more), a semantic token was removed, a font family changed, a length changed by 25% or more. |

Aliases are resolved first, so rewiring a semantic token to another token with the same colour is not a change.

## What the accessibility check covers

Pairs that your tokens define: a surface with its `on` colour (`surface.primary` and `surface.onPrimary`), and `text.body` on `surface.default`. It compares against the baseline, so existing failures do not fail every PR, only new ones. It is not a replacement for a full audit of the page.

## Security

- The key and the GitHub token are read from environment variables, masked in the log, sent only as a `Bearer` header to the API base (https only) and never printed.
- Anything that came from the audited page is shown inside code spans in the comment, with control characters removed and lengths capped.
- The job summary always carries the same report as the comment.

## Why a job failed

| Exit | Meaning |
|---|---|
| `0` | Ran. Passed, or reported without a failing threshold. |
| `1` | A `fail-on*` threshold was reached. The comment says which. |
| `2` | The gate could not run: bad input, the preview did not answer, the key was rejected, the page could not be read. The design was not compared. |

## Upgrading from the regression guard

The previous action compared a live URL with a baseline file and failed on any change. It is now this action; `url` and `fail-on-change` still work (`fail-on-change: true` means `fail-on: patch`). What changed:

- The default no longer fails. Add `fail-on: patch` to keep the old behaviour.
- `full` and `extra-args` are gone; the preview is read with the default engine settings.
- The PR comment is edited in place instead of added on every push.
