# Directories, registries and lists (draft)

25 places to submit designlang. Nothing has been submitted. "Check before submitting" marks a requirement I could not confirm from the site's own docs; open the URL and read the current rules first.

## Prep that needs repo changes first

The official MCP registry verifies npm ownership through a field in the published package, so do this before submitting there:

1. Add `"mcpName": "io.github.Manavarya09/designlang"` to the root `package.json` and publish a release to npm.
2. Run `mcp-publisher init` in the repo root and edit `server.json`: `name` must equal `mcpName`, `description` 100 characters or fewer, `version` equal to the npm version, and one `packages` entry with `registryType: "npm"`, `identifier: "designlang"`, `transport: { "type": "stdio" }` and the args `["mcp"]` (check the current schema for how runtime arguments are expressed).
3. `mcp-publisher login github` (device-code flow), then `mcp-publisher publish`.

Suggested `server.json` description (98 characters): "Design tokens, colours, type and components extracted from any website, served to your AI editor."

`docs/MCP-REGISTRY.md` describes an older flow (a PR to modelcontextprotocol/servers). That repo has moved third-party listings to the registry above (check its README to confirm). Update or delete that doc after publishing.

## The list

| # | Name | URL | Category | Requirements | What to submit |
|---|---|---|---|---|---|
| 1 | Official MCP Registry | https://registry.modelcontextprotocol.io | MCP registry | Published npm package with matching `mcpName`; `server.json`; GitHub login via `mcp-publisher`; namespace `io.github.Manavarya09/` | `server.json` for the stdio server (`npx -y designlang mcp`) |
| 2 | Smithery | https://smithery.ai | MCP registry | `smithery.yaml` (already in the repo) and `smithery.dockerfile`; GitHub sign-in. Check before submitting whether the CLI or the web "Add server" flow is current | The repo; config schema exposes `outputDir` |
| 3 | Glama MCP servers | https://glama.ai/mcp/servers | MCP directory | Public GitHub repo; GitHub sign-in, then "Add Server". Glama also scores servers (license, README, tool descriptions) | Repo URL. Make sure the README has an MCP section with tool names |
| 4 | mcp.so | https://mcp.so | MCP directory | Submit form on the site or an issue on its GitHub repo; check before submitting which one is current | Name, repo URL, one-line description, tags |
| 5 | PulseMCP | https://www.pulsemcp.com | MCP directory | Has a submit page; also ingests the official registry. Check before submitting whether a manual submission is still needed after #1 | Repo URL and description |
| 6 | awesome-mcp-servers (punkpeye) | https://github.com/punkpeye/awesome-mcp-servers | Awesome list | PR adding one line in the right category, alphabetical, with the language and scope emoji legend the list uses; read CONTRIBUTING.md | One line under a design or developer-tools category |
| 7 | MCP Market | https://mcpmarket.com | MCP directory | Submit form; check before submitting | Repo URL, description, screenshots |
| 8 | Cursor Directory | https://cursor.directory | Cursor rules and MCP directory | Sign in, submit an MCP server or rule; check before submitting | The MCP config snippet for `designlang mcp` |
| 9 | awesome-claude-code | https://github.com/hesreallyhim/awesome-claude-code | Awesome list | Has its own submission process (issue form rather than a raw PR); read the README first | The Claude Code plugin (`.claude-plugin/`) and skills |
| 10 | Awesome Design Tokens | https://github.com/sturobson/Awesome-Design-Tokens | Awesome list | PR adding a line under tools; read CONTRIBUTING if present | "designlang: extract W3C DTCG tokens from any live website" |
| 11 | awesome-design-systems | https://github.com/alexpate/awesome-design-systems | Awesome list | This list is mostly design systems, not tools. Check before submitting whether a tools section exists; skip if not | Only if there's a tools section |
| 12 | Product Hunt | https://www.producthunt.com/posts/new | Launch platform | Account in good standing; logo, gallery images (1270x760), tagline under 60 characters | See product-hunt.md |
| 13 | Hacker News (Show HN) | https://news.ycombinator.com/showhn.html | Launch platform | Something people can try without signing up; no marketing language in the title | See show-hn.md; link the GitHub repo |
| 14 | DevHunt | https://devhunt.org | Dev tool launch platform | GitHub sign-in; launches are scheduled by week, with a paid option to skip the queue. Check before submitting | Name, tagline, logo, screenshots, repo |
| 15 | Uneed | https://www.uneed.best | Launch directory | Free queue or paid fast-track; check before submitting | Name, tagline, logo, screenshots |
| 16 | There's An AI For That | https://theresanaiforthat.com | AI tool directory | Submission form; listing is paid. Check before submitting the current price | Name, one-line task ("Extract design systems from websites for AI editors"), pricing model |
| 17 | Futurepedia | https://www.futurepedia.io | AI tool directory | Submit-a-tool form; may be paid or queued. Check before submitting | Name, description, pricing, category |
| 18 | AlternativeTo | https://alternativeto.net | Software alternatives | Free account; add the app and list it as an alternative to tools users already search for. Only list real overlaps | Listing marked open source, with alternatives such as Style Dictionary and Tokens Studio |
| 19 | SaaSHub | https://www.saashub.com | Software alternatives | Free account; submit product; verification by email on the domain | Product, category, alternatives |
| 20 | Console.dev | https://console.dev | Dev tools newsletter | Curated, not a directory: suggestions by email (hello@console.dev per its About page). Read https://console.dev/selection-criteria first; it is strict about open source and clear docs | A short email: what it does, repo, why devs would care |
| 21 | npm | https://www.npmjs.com/package/designlang | Package registry | Already published. Keep `description`, `keywords`, `homepage` and README current; npm search ranks on these | Nothing to submit; this release's package.json pass covers it |
| 22 | Open Source Alternative | https://www.opensourcealternative.to | Open-source alternatives | Submit form; check before submitting | Listing as an open-source alternative to design-extractor.com and similar |
| 23 | LibHunt (JavaScript) | https://js.libhunt.com | Open-source index | Projects are indexed from GitHub; you can claim or add a project. Check before submitting | Repo URL and category |
| 24 | Raycast Store | https://www.raycast.com/store | Extension store | The repo has `raycast-extension/`. Submission is a PR to raycast/extensions following their review guidelines | The Raycast extension |
| 25 | VS Code Marketplace | https://marketplace.visualstudio.com | Extension store | The repo has `vscode-extension/`. Needs a publisher account and `vsce publish`; check before submitting whether it's already published | The VS Code extension |

## Notes

- Use the same name, one-line description and logo everywhere. Suggested line: "Read any website's design system and make your AI editor build on-brand."
- Don't pay for listings until the free ones have been tried. Track which ones send traffic (UTM tags such as `?ref=devhunt`) before spending.
- Do not create accounts or submit on Manav's behalf. Each of these is for him to post.
