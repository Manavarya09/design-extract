# Launch kit

Drafts for launching designlang. Nothing here has been posted or submitted.
Every file is a draft for Manav to review, edit and post from his own accounts.

| File | What it is |
|---|---|
| [product-hunt.md](product-hunt.md) | Product Hunt listing: tagline, description, maker comment, topics, gallery shot list |
| [show-hn.md](show-hn.md) | Show HN title and first comment |
| [x-thread.md](x-thread.md) | 9-post X/Twitter thread with media notes |
| [reddit.md](reddit.md) | r/webdev (Showoff Saturday) and r/design posts, with each sub's rules |
| [directories.md](directories.md) | 25 directories, registries and lists to submit to, with URLs and requirements |
| [devto-article.md](devto-article.md) | Long-form article for dev.to or Hashnode |

## Facts used, and where they come from

Keep every claim in these drafts tied to something checkable. Before posting, re-check the ones marked "verify".

| Claim | Source |
|---|---|
| CLI is free and MIT licensed, `npx designlang <url>`, Node 20+ | `LICENSE`, `package.json` (`engines`) |
| Each run writes 17+ files (DTCG tokens, Tailwind, shadcn, CSS variables, Figma variables, prompts, MCP payload...) | `README.md` "What you get" |
| `designlang mcp` is a stdio MCP server | `bin/design-extract.js` (`mcp` command), `src/mcp/` |
| `designlang check` lints code for off-palette colours, spacing, radii and fonts | `bin/design-extract.js` (`check` command) |
| `designlang drift`, `lint`, `visual-diff` exit non-zero for CI | `README.md` |
| 37 extracted design systems in the gallery | `website/public/gallery/` (37 brand folders) |
| Pro $9/month, Team $29/month, Agency $79/month | `website/lib/plan.js` |
| Current version 13.3.2 | `package.json`, `CHANGELOG.md` |
| GitHub stars: 4,484 on 2026-11-03 | `gh api repos/Manavarya09/design-extract` (verify on launch day, or leave the number out) |
| /retheme, /guard, /intel | Approved positioning. Verify each page is live on designlang.app before linking it |

## Order of operations (suggested)

1. Finish the directory prep steps that need repo changes (the `mcpName` field and `server.json` for the official MCP registry; see directories.md).
2. Submit to the MCP registries and awesome-lists first. They take days to merge and give the launch posts something to link.
3. Product Hunt on a Tuesday to Thursday, 00:01 Pacific.
4. Show HN the same day or the day after, US morning.
5. X thread the same morning as Product Hunt.
6. Reddit: r/webdev only on a Saturday (Showoff Saturday). r/design only if the post leads with the design work, not the product.
7. dev.to article a few days later, so it can link the gallery and the HN thread.
