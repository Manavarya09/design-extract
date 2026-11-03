# Reddit posts (draft)

Read each sub's sidebar and pinned rules on the day you post. Rules change, and the summaries below are from public rules mirrors and moderator comments, not the official wiki. Post from your own account, reply to comments yourself, and don't cross-post the same text to many subs on one day.

---

## r/webdev

### Rules that apply (check the sidebar before posting)

- Projects, portfolios and "I made this" posts are allowed only on **Showoff Saturday**. Posted on another day, they're removed.
- Commercial promotion and solicitation are not allowed. Even on Saturday, a post that reads like an ad can be removed. Lead with the open-source tool and what you learned, not the paid plans.
- Reddit's self-promotion guideline (often called the 9:1 rule) applies: most of your activity on the sub should be normal participation, not your own links.
- Use the **Showoff Saturday** flair.

### When

A Saturday, US morning.

### Title

[Showoff Saturday] I built an open-source CLI that reads a site's design system into Tailwind, shadcn and DTCG tokens

### Body

I kept asking Cursor and Claude for UI and getting the same generic look back, so I wrote a CLI that gives them the real design system instead.

    npx designlang stripe.com

It opens the page in headless Chromium and reads what the browser computed: colours with their usage counts, the type scale, spacing, radii, shadows, breakpoints, transitions and recurring components. Then it writes:

- W3C DTCG tokens (primitive / semantic / composite)
- a Tailwind config and a shadcn/ui globals.css
- CSS custom properties and Figma variables
- a markdown description of the system for pasting into an LLM

`designlang mcp` runs an MCP server over the result so your editor can look up tokens while it writes code, and `designlang check src/` flags hard-coded colours or spacing that aren't in the system.

Things I learned building it, in case they help anyone:

- Waiting for "network idle" on modern marketing sites is a trap. Analytics beacons mean it never happens. Capping the wait at 5 seconds cut median runs on the slow sites from about 19s to 10s.
- Comparing colours in OKLab instead of RGB removes most of the false positives when you diff two versions of a site.
- Inferring "primary" and "surface" from usage is right most of the time and very wrong some of the time. Brand pages with one big hero image are the worst case.

It's MIT, no account: github.com/Manavarya09/design-extract. There's a gallery of 37 real extractions at designlang.app/gallery if you want to see the output first.

Feedback on where it gets a site wrong is the most useful thing I can get.

(There is a hosted paid tier. Don't mention it in the post. If someone asks in the comments, answer plainly.)

---

## r/design

### Rules that apply (check the sidebar before posting)

- r/design is about design work and discussion. Self-promotion of products is restricted, and posts that are mainly ads are removed. Check the current rules for whether tool posts are allowed at all, and whether there's a weekly thread for them; if there is, post there instead.
- No low-effort posts: show the work and say what you want feedback on.
- Pick the flair that matches (often a discussion or feedback flair; check the list on the day).

If the rules on the day say no tool promotion, skip r/design and consider r/UI_Design or r/userexperience, after checking their rules the same way.

### When

A weekday, US morning. Not the same day as r/webdev.

### Title

What 37 brand design systems look like when you measure them from the live site

### Body

I've been extracting design systems from live websites (colours by usage, type scales, spacing steps, radii, motion) and lining them up. A few patterns from the 37 I've done so far:

- Brand colour is rare. On linear.app the primary accent (#e4f222) shows up on 2 elements and the main neutral (#f7f8f8) on 6,042. Notion's primary is on 2 elements, Vercel's on 4. Stripe is the exception: its purple (#533afd) is on 899.
- Spacing scales are rarely a clean 4 or 8 point system. Linear's homepage uses 29 distinct spacing values, Notion's 19, Stripe's and Vercel's 13 each.
- Every one of those four has at least one text/background pair that fails WCAG contrast (Stripe 3, Vercel 2, Linear 1, Notion 1).

All 37 are browsable with palettes, type scales and spacing here: designlang.app/gallery (it's built with an open-source tool I make, designlang, which is how the numbers were measured).

I'm curious what designers here think the measurements miss. Usage counts say what's on the page, not what the designer intended, and I'd like to know where that gap matters most to you.

(Figures come from the `*-design-language.md` files in website/public/gallery/<brand>/, extracted in May 2026. The sites have changed since, so say "when I extracted them" if anyone asks.)
