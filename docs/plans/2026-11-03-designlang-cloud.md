# designlang Cloud: Release 1 plan

Date: 2026-11-03. Branch: `feat/accounts-billing`. Status: proposal for the owner's decision. No product code is in this change.

Release 1 ships a hosted Vault, a noise-filtered Diff and weekly-or-faster site Monitoring behind one $9 Pro plan with credits. It runs on the Oracle free VM and the Supabase free tier. It also ships the SSRF hardening that has to land before any of it can go live.

---

## 0. Summary of decisions

1. **Ship one paid plan, Pro at $9/month (or $90/year) with 200 credits a month. Retire "$5 unlimited".** A $5 sale loses about 12.5% to Dodo's fixed fee. Unlimited has no ceiling and doesn't fit monitoring. Compute is not the constraint on this VM; the fee and abuse are. Section 2 has the numbers.
2. **Release 1 is five things.**
   1. SSRF hardening. Required first, and free for everyone.
   2. A snapshot and diff engine.
   3. The Vault: projects with immutable snapshots.
   4. Monitors with email alerts.
   5. Credit metering that replaces the site-wide daily cap.
   Everything else is Release 2 or later.
3. **Don't ship Team ($29) or Agency ($79) yet.** There are no workspaces, seats or white-label output to put in them. Selling tiers without features is how a first release stalls.
4. **The diff engine lives in the MIT repo (`src/`).** The CLI gets it free, which keeps the hard rule intact. What costs money is the hosted part: history, scheduling, alerts and sharing.
5. **Snapshots are small and structured, not full extractions.** A full `design` object is 5-9 MB raw (measured, section 3.2). A canonical snapshot is about 10-15 KB. Tokens go in Postgres, screenshots and export bundles go on the VM disk, and a monitor stores a new snapshot only when something real changed.
6. **No Redis, no queue service.** The worker is a second container running the same image. It claims due monitors from Postgres with `FOR UPDATE SKIP LOCKED`. Email goes through Resend's free tier, which needs a new account and a DNS-verified sender domain.

---

## 1. Competition: what the research got right and wrong

Verified on 2026-11-03 from dembrandt.com, its GitHub README and third-party listings. Items I could not verify are marked.

### Dembrandt: closer than the research says

| Claim in the research | Finding |
|---|---|
| Closest direct competitor: extraction, DTCG, CLI, MCP, drift CI, multi-page | Right, and it has more. MIT, about 3.9k stars, v0.39.2. `--crawl N`, `--sitemap`, `--dark-mode`, `--login`, `--wcag`. Exports DTCG, DESIGN.md, Tailwind v4, shadcn, HTML, brand-guide PDF. `--compare` against a baseline exits 1 on drift, with a 0-100 drift score. A GitHub Action gates PRs. An MCP server exposes tokens, findings and drift. |
| (not mentioned) | **It already has a hosted app, in beta, at dembrandt.com/app.** The README describes it as snapshot history, drift tracking, visual diffs and timelines, API keys (`--key`) for CI cloud sync, and GitHub sign-in. The app page shows Home, Extractions, Compare, API keys and Settings. |
| (not mentioned) | Alerts are described as Slack, Linear and GitHub, in a "team dashboard". These are what sponsorship is said to fund. |
| What's free versus paid | **No public prices or tiers anywhere.** The CLI is free. The hosted enforcement layer (CI ingest, app, alerts) is described as sponsor-funded, with no plan page. I could not see inside the app. |
| "Agency workflows" | No evidence. The only agency-like offer is a fixed-price design system audit (two working days) sold as a service. |

**Consequence:** Vault, Diff and Monitoring are parity with a competitor's beta, not open ground. We win on four things:

- A priced, self-serve product that works today.
- Fewer false alerts.
- Deeper capture (motion, brand essence, voice, components, 20+ output formats, Studio).
- Speed and accuracy.

On speed and accuracy we have our own benchmark: `bench/results/2026-09-23.md`. designlang 13.3.0 had a median of 10.1 s against 26.3 s for Dembrandt 0.33.0 on 8 sites. Primary-colour hits were 3/6 against 2/6, and fonts 8/8 against 7/8. Dembrandt is now at 0.39.2, so **re-run the bench before quoting it anywhere**. Don't claim a big accuracy win; the colour margin is one site.

### Other competitors

| Competitor | Status of the research's claim |
|---|---|
| Tokens Studio, "Team €39/mo" | **Unverified.** Sources conflict: €39 per user per month, or per year. I found no "Team" tier by that name. It is a Figma-side token authoring and sync tool, so adjacent to extraction, not a rival. |
| Chromatic, $179/mo | Matches the Starter plan (about 35k snapshots). Pro is about $399, and the free tier is 5k snapshots. Third-party aggregators only; the official page wasn't readable. It tests Storybook components, so it's not a rival for site extraction. |
| Builder.io, $24-40/user | Not checked. It's design-to-code and out of scope. |
| Style Dictionary | Open-source build tooling. Not a competitor; a consumer of our DTCG output. |

**Missing from the research:**

- **Brandfetch** (about $99-129/mo for the Growth API tier, sources disagree) and **Brand.dev** (a Styleguide API in beta that returns colours, type, spacing and shadows). They are the real competition for the API product in Release 2.
- **Project Wallace**: free CSS analytics that tracks complexity and branding over time and takes a URL. It is the closest free "history" product.
- **Token Drift** (Chrome extension): audits one page against your token file.

### Other points to correct

- **Pricing arithmetic.** The research argues $9 with quotas beats $5 unlimited because hosted browsers cost money. On this VM the marginal compute is about $0. The stronger argument is the fixed payment fee and the lack of a ceiling.
- **AI design assistant.** Out of Release 1. Every call costs LLM money, which breaks the $0 constraint. If built later, make it bring-your-own-key.
- **Free SEO tools, README Cloud section, launch demo.** Skip the SEO tools. A README Cloud section is ten minutes of copy and worth doing at launch (it's the owner's, see open questions).
- **Multi-page crawling** already exists in the CLI as `src/multipage.js`. Hosting it costs N credits per run and needs the SSRF guard on every hop, so it is Release 2.

---

## 2. Positioning, plans and pricing

### Positioning

designlang Cloud is the memory and the alarm for a site's design system. The CLI tells you what a site looks like now. The Cloud keeps every version you care about, tells you exactly which tokens moved between two of them (with measurement noise removed), and emails you when a site you watch really changes. It is for freelancers and small agencies who inherit, audit or maintain other people's sites, and for teams who want to know when a competitor or their own production site drifts from the design system. The CLI stays free forever and the diff engine is MIT. You pay for hosted history, scheduled checks, alerts and share links.

### How it beats Dembrandt

- It is priced and buyable today. Their hosted app has no public pricing.
- Alerts are trustworthy because of the confirm-and-suppress pipeline (section 6). Most monitoring tools die on false positives.
- Captures are richer, and diffs are explained in roles ("primary changed, a 4.1 dE shift"), not raw token paths.
- It is faster (own bench, re-run first).
- Share links are built for client conversations.
- In Release 2, white-label reports from the existing brand-book formatter. That's the agency angle Dembrandt doesn't have.

### Real cost of a run on the VM

I measured `extractDesignLanguage` on this machine (an Apple-silicon laptop):

| Site | Wall time | RSS | Full design JSON |
|---|---|---|---|
| stripe.com | 11.5 s | 236 MB | 5.4 MB raw, 401 KB gzipped |
| linear.app | 7.9 s | 368 MB | 8.8 MB raw, 318 KB gzipped |

The DTCG tokens alone are about 6.5 KB (1.4 KB gzipped).

Budget **20 s of one core and about 400 MB per run** on the Ampere A1, which is 2x slower per core than a laptop.

- **Concurrency:** 4 cores, 24 GB. Cap at 3 browsers (2 interactive plus 1 worker, or the reverse), which leaves headroom for Next, Caddy and the OS.
- **Theoretical capacity:** about 13k runs a day.
- **Planning figure:** 30% duty gives about 4k runs a day, about 120k a month.
- **Subscribers it supports:** if every Pro user spent all 200 credits, that is 600 subscribers. At typical 25-30% quota use it is 2,000 or more. That is $5k-18k/month of revenue before the VM is the bottleneck. At that point paying for compute is a good problem.

Money out per sale (Dodo's public fee page: about 4% + $0.40, +0.5% on subscriptions; India-domestic rates and payout fees differ, so **confirm in your Dodo dashboard**):

| Price | Fee | Share of price |
|---|---|---|
| $5 / month | about $0.63 | 12.5% |
| $9 / month | about $0.81 | 8.9% |
| $90 / year | about $4.45 | 4.9% |

Refunds cost $1 each and chargebacks $30, and neither refunds the original fee. At $5 one chargeback wipes out about 7 months of that customer, and there is no usage ceiling to offset it.

### Recommended tiers

| | **Free** (signed in) | **Pro** |
|---|---|---|
| Price | $0 | **$9/mo or $90/yr** (two months free) |
| Hosted runs | **3 lifetime** (up from 1) | **200 credits/month**, calendar-month reset (UTC) |
| Projects | 1 | 10 |
| Snapshots per project | 5 | 100 (oldest unpinned pruned) |
| Monitors | none | 10, minimum interval 24 h |
| Alerts | none | email digest, plus webhook (stretch) |
| Screenshots kept | 30 days | 90 days |
| Share links | yes (footer says "made with designlang") | yes |
| CLI, local history, drift CI | unlimited, free | unlimited, free |

- **One credit is one page extraction.** A manual website run, a motion or studio run, and a monitor check each cost 1. A monitor's confirm re-run is free to the user.
- **Why 3 free runs, not 1.** One run can't demonstrate the product. Two snapshots plus a diff takes at least two runs, and the third covers a retry. The extra compute is about a minute. Abuse is bounded by GitHub/Google-only sign-up.
- **Why 200 credits.** Ten weekly monitors use about 45 credits a month. Three daily monitors use about 90. That leaves 110-155 for manual runs.
- **Cache hits.** A manual run served from the 24 h URL cache still costs 1 credit. This is simple and predictable, and the VM does no work. Monitor checks and "Save snapshot" always bypass the cache.
- **Why not the research's Team and Agency.** Section 8 says when to add them.

### Keep $5 unlimited or move to $9 with quotas

**Recommendation: move to $9 with 200 credits.** This is the owner's call.

- **At $5 the economics are worst.** The fixed fee is 12.5% of price, a chargeback costs 6x the monthly price, and "unlimited" caps nothing.
- **Cached repeats are free**, but anyone can script distinct URLs.
- **Monitoring multiplies usage.** "Unlimited" plus scheduled checks means one customer can legitimately demand a lot of compute.
- **$9 is not a hard sell** next to $179-399 for Chromatic or about $100 for Brandfetch, and it holds up as the paid compare point for a still-unpriced Dembrandt app.

**Migrating existing $5 subscribers:**

1. In the Dodo dashboard, count active subscriptions. The site went live this week, so it's likely zero to a handful.
2. Don't touch their subscriptions. Archive the $5 product in Dodo so it can't be bought again, and create two new products (monthly $9, yearly $90).
3. The webhook maps `product_id` to a plan key. Add `profiles.paid_plan` with values `pro` and `pro_legacy`. `pro_legacy` keeps the $5 price with `monthly_credits = 1000` (functionally unlimited), 10 projects and 10 monitors. They keep what they paid for, and honouring it costs nothing.
4. Email them once: price held at $5 for as long as they stay subscribed, plus what's new.
5. Update `lib/plan.js`, the pricing page, `terms` and `privacy`. The current copy promises "unlimited" and does not mention monitoring emails, snapshot retention or a bot user agent. Have the owner review the legal copy.

---

## 3. What exists today, and what's missing

### 3.1 Reusable

| Asset | State | Use in Release 1 |
|---|---|---|
| `src/diff.js` `diffDesigns` | Coarse set diff by hex and font name, exact equality, no tolerance. | Don't extend. The new engine supersedes it; leave it for existing CLI callers. |
| `src/drift.js` | Tolerance-based, but it compares a **local token file** to a **live site**, with RGB Euclidean distance. | Reuse the idea (nearest-token matching) and upgrade the colour metric to OKLab. |
| `src/history.js`, `src/watch.js` | Local compact snapshots in `~/.designlang`. `watch.js` reads `intervalMs` but I found **no timer or loop**; it runs once. | Nothing to reuse for scheduling. The compact-snapshot idea is the seed for the canonical snapshot. |
| `src/visual-diff.js` | Side-by-side HTML of component screenshots, file-path based, two full extractions. | Not reusable for the hosted path (disk paths, double extraction). Use `pixelmatch` on two stored screenshots. |
| `src/dna/` | Design vector plus distance. | Optional later as a coarse "overall change" score. Not needed in Release 1. |
| `github-action/diff-tokens.cjs` | Flat DTCG diff, **exact** string equality. | Stays as is. In Release 2 it can upload to the Vault. |
| `website/lib/build-files.js` | `buildFiles(design, url)` yields about 20 export files from a full design. | Used at capture time to produce the export bundle (section 4). |
| `src/formatters/dtcg-tokens.js` | 6.5 KB token set. | The base of the canonical snapshot. |
| `website/app/x/[hash]` and `lib/cache.js` | Permalink to a cached extraction, **24 h TTL**. | Not a Vault. Snapshots need their own ids and share links. |
| `website/app/drift/page.js` | Static array of hand-written rows ("replace with a cron job"). | Dogfood. Once the worker exists, point 10 public monitors at those hosts and feed this page. Marketing, near-zero cost. |
| `lib/account.js` and `claim_run()` | Free-run and subscription gate. `runs` already records every run. | Extended into credits (Stream C). |
| `website/server` | Caddy plus an api container, `shm_size: 1gb`, one `data` volume. | Add a worker service. |
| `src/formatters/brand-book.js` | Brand book HTML. | The white-label report base in Release 2. |

### 3.2 Problems found that Release 1 must fix

1. **`lib/url-safety.js` is a string check only. It is not safe for a hosted crawler.** I ran it against these inputs; the file's own header says DNS was "deferred to Wave 3":
   - **No DNS resolution.** A public hostname whose A record is `127.0.0.1`, `10.x` or `169.254.169.254` passes. `169.254.169.254.nip.io` and `localtest.me` both returned `ok: true`. This is DNS rebinding in its simplest form.
   - **No redirect handling.** Chromium follows 30x responses (the `page.goto` calls in `src/crawler.js` at lines 110, 189 and 215), and nothing re-validates after the first hop. The same applies to sub-resources, `fetch`/XHR, iframes and WebSockets issued by the page's own JavaScript.
   - **`localhost.` (trailing dot) passes.** It resolves to loopback.
   - **Single-label and internal names pass:** `http://api` (the Docker service name), `metadata.google.internal`, `foo.internal`.
   - **Missing ranges.** `100.64.0.0/10` (CGNAT), `198.18.0.0/15`, `192.0.0.0/24`, the TEST-NETs, multicast and class E (`224.0.0.1` passed), and IPv6 `2002::/16` (6to4 embedding `127.0.0.1`), `ff00::/8`, `2001:db8::/32`.
   - **Userinfo** (`user:pw@evil.com`) is accepted.
   - What it already does well: hex, decimal and short IPv4 forms, mapped and NAT64 IPv6, and the 80/443 port limit. Keep those tests.
2. **`LIVE_READS_PER_DAY` defaults to 20 site-wide** (`lib/rate-limit.js`). It was added when Vercel Hobby paused the account. On the VM it would stop the whole paid product after 20 runs a day. Replace it with a concurrency limit plus per-user credits (Stream C).
3. **The extraction cache writes the full design, uncompressed, with no sweeper.** That is 5-9 MB per URL, expired only on read. At 500 distinct runs a day that is 2.5-4.5 GB a day. Fix: gzip on write (20x smaller), a prune job in the worker, and monitors never write to the shared URL cache.
4. **`rate-limit.js`'s disk counter is read-modify-write**, not atomic. It is good enough for per-IP smoothing but not for money. Credits live in Postgres under a row lock (as `claim_run` already does).
5. **`claim_run` returns text** `'paid' | 'free' | 'denied'`, and `account.js` only checks `=== 'denied'`. If the SQL function returned a new value like `'quota'`, the JS would treat it as a successful billed run. **Don't change `claim_run`'s return domain.** Add a new function and cut the code over (section 5).
6. **The Supabase free tier has no backups, and pauses after 7 days of inactivity.** The worker's regular queries keep it awake. Nightly `pg_dump` to the VM, and optionally to Oracle object storage, is part of Stream E.

---

## 4. Release 1 scope

### F0. SSRF hardening and request guard (free for everyone; first merge)

**User story.** As the owner, I can run arbitrary user-supplied URLs and scheduled monitors on a server that holds a Supabase service-role key and Dodo secrets without fearing that a crafted page reaches my network.

**Acceptance criteria.** Section 7 has the design. A test suite must show:
- every input from section 3.2 item 1 is rejected;
- a redirect to `http://169.254.169.254/` aborts the navigation;
- a page with `fetch('http://10.0.0.1/')` is blocked at the network layer;
- a hostname that resolves to a private address is refused;
- a hostname that resolves to a public address on the first lookup and a private one on the second is refused (rebinding).

**Boundary.** Not a paid feature. It protects the existing free run too.

### F1. Snapshots and the Vault

**User stories**
- As a Pro user, after any extract run I click "Save to project", pick or create a project and get an immutable snapshot with a screenshot.
- I can browse a project's timeline, open a snapshot, copy a share link, and download tokens (DTCG, CSS variables, Tailwind v4, DESIGN.md) as of that snapshot.
- I can pin a snapshot so retention never prunes it.

**Acceptance criteria**
- A snapshot's `data` can't be updated, only `label` and `pinned`. A DB trigger enforces this, and a test proves an `UPDATE` of `data` fails even with the service role.
- A snapshot is at most 64 KB; the API rejects bigger ones.
- Saving applies the plan limits (projects, snapshots per project) inside one SQL function, so two tabs can't overshoot.
- Deleting a project deletes its snapshots and, within the sweep interval, their files on disk.
- If a screenshot or export bundle file is gone, the UI says "expired" and everything else still works.
- Row-level security: user A can't read user B's rows. A test with two real JWTs proves it.

**Boundary.** Free: 1 project, 5 snapshots, 30 days of screenshots. Pro: 10 projects, 100 snapshots each, 90 days. Free users hit a clear "upgrade for more projects" message, never a crash.

### F2. Diff engine and compare view

**User stories**
- As a user, I pick two snapshots of a project and see which tokens were added, removed or changed, grouped by role (colours, type, spacing, radii and shadows, motion, components), with severity and a 0-100 drift score.
- I see a screenshot diff: a changed-pixel percentage plus highlighted regions.
- I can copy a share link to the comparison. It shows the diff, not the whole account.

**Acceptance criteria**
- Pure function, deterministic, same input gives same output, no network.
- Passing two snapshots of the same site taken 10 minutes apart (the fixtures from the bench set) produces **zero** reported changes. This is the headline test, and it needs captured real fixtures, not synthetic ones.
- Section 6 thresholds are covered by unit tests, one per rule.
- The compare page works for Free users between their own snapshots.

**Boundary.** The engine is MIT and in `src/snapshot/`, so the CLI can use it. The hosted compare view and share links are for signed-in users. Free users can compare their 5 snapshots.

### F3. Monitors and alerts

**User stories**
- As a Pro user, I add a monitor for a URL in a project, choose weekly, every 3 days or daily, and get an email when the site's design really changes.
- I see the monitor's last 20 checks and why each was suppressed, changed or failed.
- I can pause a monitor and unsubscribe from a monitor's emails in one click, without signing in.

**Acceptance criteria**
- A scheduled check is validated for SSRF at run time, not only at creation.
- A change is stored as a snapshot and alerted only after the confirm re-run agrees (section 6.5). An unchanged site stores nothing.
- A monitor is failing after 3 consecutive errors. The user gets one "can't reach" email, not one per attempt. After 14 days of failure the monitor pauses.
- Alerts are batched into at most one email per user per day, so the 100/day Resend free limit supports about 100 active alerted users a day.
- Credit exhaustion pauses monitors with status `quota` and sends one email.
- The worker restarts mid-run without losing or double-running a check (lease, section 5).
- The monitor limit is enforced in SQL.

**Boundary.** Pro only. Free users see the monitors page with an upgrade prompt.

### F4. Credits, plans and billing changes

**User stories**
- As a Pro user, I see "142 of 200 credits left, resets 1 Dec" on `/account`.
- As the owner, I can change a plan's limits by editing one SQL row.

**Acceptance criteria**
- `plans` table holds limits. Nothing about limits is hard-coded in JS.
- `claim_credits` is atomic, and `release_credits` returns exactly the units claimed.
- The webhook maps Dodo `product_id` to `paid_plan` (confirm the field name in Dodo test mode).
- The daily site-wide cap is replaced by a concurrency semaphore (2 interactive browsers) that returns 429 with `Retry-After` when full.
- A cancelled subscription keeps Pro access to `current_period_end` (existing behaviour), and then drops to Free: monitors pause, projects over the limit become read-only. **Data is never deleted on downgrade.**

**Boundary.** Billing is paid-only by nature. The meter and the plan page are visible to everyone.

### Cut line

If time is short, cut in this order: webhook alerts, then share links, then yearly price, then the screenshot diff (keep the screenshot itself). Don't cut F0, the confirm re-run or the credit meter.

---

## 5. Data model

All writes go through the API or worker with the service role, as in the existing migration. Users get `select` on their own rows only; there are no user `insert`, `update` or `delete` policies. That keeps limits, SSRF validation and credits in one place.

Three migrations, one per owning stream, applied in this order.

### 5.1 `20261110000000_plans_and_credits.sql` (Stream C)

```sql
create table public.plans (
  key text primary key,                       -- 'free' | 'pro' | 'pro_legacy'
  monthly_credits int,                        -- null = none (free uses lifetime)
  lifetime_credits int,                       -- free: 3
  max_projects int not null,
  max_snapshots_per_project int not null,
  max_monitors int not null,
  min_monitor_interval_hours int not null,
  screenshot_retention_days int not null
);
insert into public.plans values
  ('free',       null, 3,    1,  5,   0,  0,   30),
  ('pro',        200,  null, 10, 100, 10, 24,  90),
  ('pro_legacy', 1000, null, 10, 100, 10, 24,  90);
alter table public.plans enable row level security;
create policy "plans are public" on public.plans for select using (true);

alter table public.profiles
  add column paid_plan text references public.plans (key);   -- set by the Dodo webhook

create function public.effective_plan(p public.profiles) returns text
language sql stable as $$
  select case when public.has_paid_access(p) then coalesce(p.paid_plan, 'pro') else 'free' end;
$$;

alter table public.runs
  add column units int not null default 1 check (units >= 0),
  add column source text not null default 'web' check (source in ('web','monitor','api'));

-- Same contract as claim_run, plus units, source and a monthly limit.
-- Returns jsonb: { billed: 'free'|'paid'|'denied'|'quota', run_id, used, limit }.
create function public.claim_credits(p_user uuid, p_tool text, p_url text,
                                      p_units int default 1, p_source text default 'web')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles; pl public.plans; used int; run bigint;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  select * into p from public.profiles where id = p_user for update;   -- serialises tabs and the worker
  select * into pl from public.plans where key = public.effective_plan(p);

  if public.has_paid_access(p) then
    select coalesce(sum(units), 0) into used from public.runs
      where user_id = p_user and billed_as = 'paid'
        and created_at >= date_trunc('month', now());                   -- UTC calendar month
    if used + p_units > pl.monthly_credits then
      return jsonb_build_object('billed','quota','used',used,'limit',pl.monthly_credits);
    end if;
    insert into public.runs (user_id, tool, url, billed_as, units, source)
      values (p_user, p_tool, p_url, 'paid', p_units, p_source) returning id into run;
    return jsonb_build_object('billed','paid','run_id',run,'used',used+p_units,'limit',pl.monthly_credits);
  end if;

  if p_source <> 'web' or p.free_runs_used + p_units > pl.lifetime_credits then
    return jsonb_build_object('billed','denied');                       -- monitors are Pro only
  end if;
  update public.profiles set free_runs_used = free_runs_used + p_units, updated_at = now() where id = p_user;
  insert into public.runs (user_id, tool, url, billed_as, units, source)
    values (p_user, p_tool, p_url, 'free', p_units, p_source) returning id into run;
  return jsonb_build_object('billed','free','run_id',run,'used',p.free_runs_used+p_units,'limit',pl.lifetime_credits);
end $$;

create function public.release_credits(p_run_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.runs;
begin
  delete from public.runs where id = p_run_id returning * into r;
  if r.billed_as = 'free' then
    update public.profiles set free_runs_used = greatest(free_runs_used - r.units, 0) where id = r.user_id;
  end if;
end $$;

revoke execute on function public.claim_credits(uuid,text,text,int,text), public.release_credits(bigint)
  from public, anon, authenticated;
grant  execute on function public.claim_credits(uuid,text,text,int,text), public.release_credits(bigint)
  to service_role;
```

- **Leave `claim_run` and `release_run` untouched** in this migration. Stream C switches `account.js` to `claim_credits` in the same PR and drops the old functions in a later cleanup migration.
- **Release by run id**, not "newest matching row" as `release_run` does. With concurrent runs and monitors the old approach can refund the wrong row.
- **Calendar month, not billing-period anchored.** This avoids depending on Dodo dates and works for yearly plans. The cost is that someone joining on the 28th gets a short first month, which is acceptable at this price.

### 5.2 `20261110000100_vault.sql` (Stream D)

```sql
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  root_url text not null,
  created_at timestamptz not null default now()
);
create unique index projects_user_name on public.projects (user_id, lower(name));

create table public.snapshots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,  -- denormalised for cheap RLS
  url text not null,                         -- page captured
  source text not null check (source in ('manual','monitor')),
  schema_v int not null default 1,
  engine_version text not null,
  data jsonb not null check (pg_column_size(data) <= 65536),           -- canonical snapshot (section 6.1)
  content_hash text not null,                -- of data, for exact-duplicate detection
  label text,
  pinned boolean not null default false,
  has_screenshot boolean not null default false,
  has_bundle boolean not null default false,  -- export files on the VM disk
  run_id bigint references public.runs (id) on delete set null,
  created_at timestamptz not null default now()
);
create index snapshots_project_created on public.snapshots (project_id, created_at desc);

-- Immutability: only label and pinned may change, for anyone, including the service role.
create function public.snapshots_immutable() returns trigger language plpgsql as $$
begin
  if new.data is distinct from old.data or new.url is distinct from old.url
     or new.created_at is distinct from old.created_at or new.project_id is distinct from old.project_id then
    raise exception 'snapshots are immutable';
  end if;
  return new;
end $$;
create trigger snapshots_immutable before update on public.snapshots
  for each row execute function public.snapshots_immutable();

create table public.shares (
  token text primary key,                    -- 22 chars of base64url, from 16 random bytes
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('snapshot','compare')),
  a uuid not null references public.snapshots (id) on delete cascade,
  b uuid references public.snapshots (id) on delete cascade,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

alter table public.projects  enable row level security;
alter table public.snapshots enable row level security;
alter table public.shares    enable row level security;
create policy "own projects"  on public.projects  for select using (auth.uid() = user_id);
create policy "own snapshots" on public.snapshots for select using (auth.uid() = user_id);
create policy "own shares"    on public.shares     for select using (auth.uid() = user_id);
-- Public share pages are served by the API with the service role after checking the token.

-- The one writer. Enforces plan limits and retention atomically; returns the new id.
-- save_snapshot(p_user, p_project, p_url, p_source, p_engine, p_data, p_hash, p_run) returns uuid
--   1. lock the project row; read effective plan
--   2. if count(snapshots in project) >= max_snapshots_per_project: delete the oldest
--      unpinned; if none can be deleted, raise 'project_full'
--   3. insert and return id
-- create_project(p_user, p_name, p_root_url) returns uuid  -- raises 'project_limit'
```

- The two RPCs are the interface Stream E (monitors) calls. Their exact signatures are frozen in this plan, and Stream D owns their bodies.
- Retention deletes rows, not the "immutable" property of a row. A pruned snapshot never changes, it just ages out, and the UI says so. A Free-to-Pro-to-Free user is never deleted from, only blocked from adding.

### 5.3 `20261110000200_monitors.sql` (Stream E)

```sql
create table public.monitors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  url text not null,
  interval_hours int not null check (interval_hours in (24, 72, 168)),
  min_severity text not null default 'minor' check (min_severity in ('major','minor')),
  notify_email boolean not null default true,
  webhook_url text,                                    -- stretch
  status text not null default 'active'
    check (status in ('active','paused','failing','quota')),
  next_run_at timestamptz not null default now(),
  last_checked_at timestamptz,
  last_snapshot_id uuid references public.snapshots (id) on delete set null,
  pending jsonb,                -- unconfirmed candidate: { at, changes[] } (section 6.5)
  consecutive_failures int not null default 0,
  last_error text,
  created_at timestamptz not null default now()
);
create index monitors_due on public.monitors (next_run_at) where status = 'active';

create table public.monitor_checks (
  id bigint generated always as identity primary key,
  monitor_id uuid not null references public.monitors (id) on delete cascade,
  checked_at timestamptz not null default now(),
  outcome text not null check (outcome in ('unchanged','pending','changed','suppressed','failed')),
  drift_score numeric(5,2),
  snapshot_id uuid references public.snapshots (id) on delete set null,
  note text                                            -- e.g. 'primary color flapped in 3 of last 6'
);
create index monitor_checks_m on public.monitor_checks (monitor_id, checked_at desc);

create table public.alerts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  monitor_id uuid not null references public.monitors (id) on delete cascade,
  from_snapshot uuid not null references public.snapshots (id) on delete cascade,
  to_snapshot uuid not null references public.snapshots (id) on delete cascade,
  severity text not null,
  summary jsonb not null,                              -- top changes, for the email and the UI
  emailed_at timestamptz,                              -- null = waiting for the daily digest
  created_at timestamptz not null default now()
);

alter table public.monitors       enable row level security;
alter table public.monitor_checks enable row level security;
alter table public.alerts         enable row level security;
create policy "own monitors" on public.monitors for select using (auth.uid() = user_id);
create policy "own alerts"   on public.alerts   for select using (auth.uid() = user_id);
create policy "own checks"   on public.monitor_checks for select using (
  exists (select 1 from public.monitors m where m.id = monitor_id and m.user_id = auth.uid()));

-- Lease-based claim: a crashed worker's monitor comes back after 30 minutes.
create function public.claim_due_monitors(p_limit int) returns setof public.monitors
language sql security definer set search_path = '' as $$
  update public.monitors set next_run_at = now() + interval '30 minutes'
   where id in (select id from public.monitors
                 where status = 'active' and next_run_at <= now()
                 order by next_run_at limit p_limit for update skip locked)
  returning *;
$$;
revoke execute on function public.claim_due_monitors(int) from public, anon, authenticated;
grant  execute on function public.claim_due_monitors(int) to service_role;

-- create_monitor(...) enforces max_monitors and min_monitor_interval_hours; raises 'monitor_limit'.
-- A nightly job deletes monitor_checks older than 90 days.
```

### 5.4 Storage

**Postgres (500 MB).** What lives there:
- Canonical snapshot: about 10-15 KB raw; jsonb TOAST-compresses it to a few KB.
- Monitor checks: about 100 bytes each.
- Alerts: under 2 KB each.

Estimate for 100 Pro users: each has 10 monitors, with about 2 real changes per site per month after noise filtering and confirmation, so about 2,000 stored snapshots a month at about 10 KB, which is **about 20 MB a month**. Add manual snapshots. Retention caps per project, so the steady state is about 100 users x 10 projects x 100 snapshots x 10 KB = **1 GB worst case**, which is more than the free tier. The soft limit of the free DB is therefore **about 40-50 fully-loaded Pro users**, and typical users sit at 15-30% of that.

Practical rules:
- **Monitor checks that find nothing store nothing**, which is most checks.
- Add a Postgres size check to the worker's nightly job that emails the owner at 350 MB. The upgrade is Supabase Pro at $25/month, which is a fine problem to have at that revenue.

**Supabase Storage (1 GB): not used for Release 1.** Screenshots and bundles would eat it in under 15k snapshots, and RLS-signed URLs add complexity.

**VM disk (`/data`, tens of GB on the Always Free boot volume):**

| Path | Contents | Size |
|---|---|---|
| `/data/vault/<snapshotId>/shot.webp` | One 1440x900 viewport screenshot, WebP q80 | about 60-120 KB |
| `/data/vault/<snapshotId>/bundle.json.gz` | DTCG tokens, CSS variables, Tailwind v4, DESIGN.md | about 8 KB |
| `/data/extract-cache/` | URL cache, now gzipped, 24 h | about 400 KB each |

- 10k snapshots is about 1 GB. Files are served by an API route that checks ownership, never directly by Caddy.
- The sweeper deletes files for deleted snapshots and screenshots past retention, and cache files older than 24 h.
- Loss of the VM loses screenshots and export bundles but **not the snapshots**, because those are in Postgres. The UI degrades to "screenshot expired".
- Nightly `pg_dump | gzip` to `/data/backups` (keep 14) and, optionally, `rclone` to Oracle Always Free object storage. Use a different cloud for the off-VM copy if the owner prefers.

---

## 6. Diff algorithm

### 6.1 Canonical snapshot (schema v1)

Built by `toSnapshot(design, { url, viewport })` from the extraction `design` object. It starts from `formatDtcgTokens(design)` (about 6.5 KB) and adds the evidence the diff needs:

```
{ v: 1, url, finalUrl, capturedAt, engine,
  viewport: { w: 1440, h: 900 },
  roles:  { primary, secondary, accent, text, background, surface,   // hex or null
            fontHeading, fontBody },
  colors: [ { hex, share, count } ],       // share = areaShare, from design.colors.all
  fonts:  [ { family, share } ],           // normalised family names
  sizes:  [ px ],                          // font-size scale
  spacing:{ base, scale: [ px ] },
  radii:  [ px ],
  shadows:[ { layers: [ { x, y, blur, spread, color } ] } ],
  motion: { durations: [ ms ], easings: [ string ] },
  components: { buttons: n, inputs: n, cards: n, ... },
  scores: { overall, a11y },
  tokens: { "color.primary": { type, value }, ... }   // flattened DTCG, for display and CLI parity
}
```

Verified field names from a real extraction: `colors.all[].{hex,rgb,hsl,count,areaShare,contexts}`, `spacing.{base,scale,tokens}`, `shadows.values[].{raw,offsetX,offsetY,blur,spread,color,inset,layers}`, `typography.{families,scale,...}`. The stream confirms the rest against live output.

**Normalisation (this is where noise is removed before diffing):**
- Colours: lowercase `#rrggbb`. Alpha below 0.05 is dropped. Alpha-blended values are composited onto the page background first. Drop colours with `share < 0.001` **and** `count < 3` (third-party widgets, ads, tracking pixels).
- Fonts: lowercase, strip quotes, strip the suffixes ` variable` and ` vf`, drop generic stack members (`sans-serif`, `serif`, `monospace`, `system-ui`, `-apple-system`, `blinkmacsystemfont`).
- Lengths: round to 0.5 px. Spacing and radii values above 128 px are layout widths, not tokens. The Stripe fixture had `340` and `366` in its spacing scale, and these are dropped.
- Everything sorted so output order never depends on DOM order.

### 6.2 Matching and thresholds

Colours are compared in **OKLab**, as dE = 100 x Euclidean distance. Colour matching is one-to-one: compute all pairs under 10, sort ascending, assign greedily. This avoids a hue shift of one swatch reading as "one removed, one added".

| Category | Equal (not reported) | Tweak (reported as minor) | Changed | Added / removed |
|---|---|---|---|---|
| Colour | dE < 1.0 | 1.0 <= dE < 3.0, only if the colour is a role or has `share >= 0.5%` | 3.0 <= dE < 10 | dE >= 10 or unmatched, and `share >= 0.5%` or `count >= 5` |
| Role colour (primary, secondary, accent, text, background) | dE < 1.0 | none | dE >= 1.0 is **major** (reported always) | role gained or lost is major |
| Font family | same normalised name | none | heading or body family changed is **major** | set add/remove reported only if `share >= 2%` |
| Length (spacing, sizes, radii) | `abs(a-b) <= max(1px, 3%)` | none | none | unmatched value, but a single unmatched spacing value is held back unless 2 or more differ, or the base unit changed (base unit change is major) |
| Shadow | same layer count, each of x/y/blur/spread within 1 px, colour dE < 3 | none | otherwise | unmatched |
| Motion | duration within `max(20ms, 10%)`, same easing string | none | otherwise | unmatched |
| Components | count within `max(1, 10%)` | none | otherwise | a component type appearing or vanishing |

Two reasons for the "hold back" rules: responsive pages and A/B tests move one value at a time, and real redesigns move many.

### 6.3 Severity and score

- **major:** a role colour change, a heading or body font change, a base spacing unit change, a component type appearing or vanishing.
- **minor:** a palette colour changed, added or removed above the share threshold, a radius or shadow change.
- **patch:** tweaks, motion, component count shifts.

Per-category dissimilarity `d_c` is `1 - weightedMatched / weightedTotal` using colour `share` as the weight (equal weights elsewhere). The score is

`drift = 100 * (0.35*d_colors + 0.25*d_type + 0.15*d_spacing + 0.15*d_shape + 0.05*d_motion + 0.05*d_components)`.

The default alert rule is "any major, or drift >= 5". The monitor's `min_severity` can raise the bar.

### 6.4 Visual diff

Screenshots are taken at a fixed 1440x900 viewport, above the fold only (full-page height varies and costs more). Before the shot, the crawler injects `*{animation:none!important;transition:none!important;caret-color:transparent!important}`, waits for fonts, and pauses video and autoplay.

Both images are decoded with `sharp`, which has arm64 prebuilt binaries. They are compared with `pixelmatch` (threshold 0.1, anti-aliasing ignored). Changed pixels are bucketed into a 12x8 grid. A cell is "changed" at over 5% differing pixels.

A visual diff under **0.5% changed pixels with no token change is reported as unchanged**. The diff is computed on demand when the compare page opens (about 100 ms) and not stored.

### 6.5 Confirm and suppress (the false-alert filter)

This is the difference between a toy and a monitor people keep.

1. A check produces a snapshot candidate and diffs it against the monitor's last stored snapshot.
2. If the non-noise change set is empty, record `unchanged` and stop. **Nothing is stored.**
3. If not empty, don't alert. Save the change keys (for example `colors.role.primary`, `font.body`) in `monitors.pending` and set `next_run_at = now() + 10 minutes`. Record `pending`.
4. The next run diffs again. Only the **intersection** of the new change keys and the pending ones is confirmed. If the intersection is empty, clear `pending` and record `suppressed`. This removes A/B variants, personalisation and one-off banners.
5. If confirmed: store the second capture as a new snapshot, create an alert from the confirmed changes only, and record `changed`.
6. **Volatile memory.** If a change key appeared in at least 3 of the monitor's last 6 checks (whether or not confirmed), mark it volatile. Volatile keys are shown in the diff with a "flaps" tag but never trigger alerts. Record this in `monitor_checks.note`.
7. The confirm re-run costs the user no credit.

---

## 7. Security

### 7.1 SSRF hardening (Stream A)

All of this is in front of the **same extraction code** that already runs, so it must be applied at the browser-context level, not in each route.

1. **`assertPublicUrl(raw)` (async).**
   - Run the existing `validateTargetUrl`, now extended with the gaps in section 3.2.
   - Strip nothing silently: reject userinfo, reject trailing-dot hostnames after normalising (or strip the dot, then check), reject single-label hosts, and reject the suffixes `.internal`, `.lan`, `.home.arpa`, `.local` and `.localhost`.
   - Add the missing ranges: `100.64.0.0/10`, `192.0.0.0/24`, `192.0.2.0/24`, `198.18.0.0/15`, `198.51.100.0/24`, `203.0.113.0/24`, `224.0.0.0/4`, `240.0.0.0/4`, `255.255.255.255`; IPv6 `ff00::/8`, `2001:db8::/32`, `2002::/16` (extract the embedded IPv4 and test it), `2001::/32` (Teredo) and `64:ff9b:1::/48`.
   - Then resolve the host with `dns.lookup(host, { all: true })` and reject if **any** returned address is non-public. A hostname with mixed answers is rejected.
2. **Per-request guard.** Playwright's `context.route('**/*', handler)` on every context the crawler creates (it makes two: `crawler.js` lines 70 and 210). For **every** request, which includes document redirects at every hop, sub-resources, XHR, fetch and iframes:
   - call the same host check, with a short per-host DNS cache (60 s) so a page with 200 requests doesn't do 200 lookups;
   - abort anything that fails with `blockedbyclient`.
   This catches redirects to internal hosts and page-initiated internal requests.
3. **Close the rebinding window.** The route handler resolves and the browser then resolves again. To close that race, launch Chromium with `--host-resolver-rules="MAP * ~NOTFOUND, EXCLUDE <ip>"`-style pinning is awkward for arbitrary hosts. The robust answer is a network layer: the next item. The route guard narrows rebinding to a tiny window and the egress block makes that window harmless.
4. **Egress firewall on the VM.** A script (`website/server/firewall.sh`) adds `DOCKER-USER` iptables rules dropping container traffic to `169.254.0.0/16` (Oracle's metadata service), `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `100.64.0.0/10` and the host's own address, with exceptions only for DNS. Containers keep full access to the public internet, which is all they need (Supabase, Dodo, Resend). This is the control that actually matters; the application checks are a second layer.
5. **Least privilege for the browser.** Run Chromium in the worker/api container as a non-root user with `--disable-dev-shm-usage`-equivalent shm sizing already set. The `SUPABASE_SERVICE_ROLE_KEY` is in the same process as Chromium's controller (not inside Chromium's sandbox), which is acceptable only because items 1-4 hold. Note this in the Stream A PR; a later split into a keyless browser container is the right next hardening step.
6. **Other limits.**
   - Navigation timeout 30 s, whole run 90 s, kill the page after.
   - Response size cap per request (10 MB) via the route handler.
   - Block `file:`, `data:` navigations at the top level and `chrome:`.
   - No downloads (`acceptDownloads: false`).
   - A crash or timeout releases credits.
7. **Outbound webhooks (stretch).** The user-supplied webhook URL goes through the same `assertPublicUrl`, plus a 5 s timeout, no redirects followed, and the response body discarded.

Tests (Stream A owns them): table-driven cases for every input in section 3.2, plus a local test server that serves a 302 to a loopback address and a page that tries `fetch` to a private address. Run it against the real crawler in CI.

### 7.2 Abuse limits

- **Auth.** Every credit-spending route requires a signed-in user (existing).
- **Concurrency.** 2 interactive browsers per VM and 1 worker browser, queueing the rest, 429 beyond a queue of 6. A single user can have only 1 interactive run in flight.
- **Per-user burst.** 10 runs per hour per user, in memory. It's separate from credits and stops a script from using a month in a minute.
- **Per-target.** Max 6 fresh extractions per hostname per hour across all users, so the product can't be used to hammer a third-party site.
- **Monitors.** Minimum interval 24 h in SQL. Jitter the schedule by up to 30 minutes by hashing the monitor id, so one customer's 10 monitors don't start together.
- **Politeness.** Monitors and extractions identify as `designlang/<version> (+https://designlang.app/bot)`. Publish `/bot` with an opt-out. Monitors honour a `Disallow` for that user agent in `robots.txt`; manual user-initiated runs do not, same as the CLI.
- **Sign-up farming.** Only GitHub and Google sign-in are enabled, which already limits it. Free credits are lifetime, not monthly. Add a hard cap of 50 Free first-time runs per day site-wide if abuse shows up.
- **Webhook idempotency.** Dodo webhooks are already signature-verified. Apply `webhook-id` de-duplication when the product-to-plan mapping lands, since replays would otherwise reset state.

---

## 8. Architecture

```
Browser (designlang.app, static on Cloudflare)
   |  Supabase JWT                              
   v
api.designlang.app (Caddy -> Next "api" container, 2 browsers max)
   |  /api/extract|motion|studio  /api/vault/*  /api/monitors/*  /api/account/*
   |  service-role Supabase client; reads/writes /data/vault
   v
Supabase Postgres (Mumbai) <------- worker container (same image, `node worker/index.mjs`)
   ^                                  loop every 30 s: claim_due_monitors(slots)
   |                                  extract (1 browser) -> toSnapshot -> diff -> confirm
   |                                  daily: email digest, sweeper, pg_dump, size check
   +--- /data volume (shared): vault files, gzipped cache, backups
                      \--> Resend HTTPS API (alerts)
```

- **Worker.** `website/worker/index.mjs` (`.mjs`, because `website/package.json` has no `"type": "module"`). It imports `../../src/index.js` and the `website/lib/*` helpers directly. The loop runs every 30 s, claims up to `slots` due monitors with `claim_due_monitors` (the 30-minute lease covers crashes), and processes them with a 1-browser semaphore. A monitor's flow:
  1. `assertPublicUrl`, then check `robots.txt`.
  2. `claim_credits(user, 'extract', url, 1, 'monitor')`. On `quota` or `denied`, set the monitor to `quota`, queue an email, and stop.
  3. Extract with the request guard and the viewport screenshot on. Bypass the shared URL cache.
  4. `toSnapshot`, diff against `last_snapshot_id`, run the confirm logic from section 6.5, and on confirm call `save_snapshot`.
  5. Write `monitor_checks`. On failure, `release_credits`, increment `consecutive_failures`, and back off (next run in `interval` x 1, then x 2, then fail at 3).
  6. Set `next_run_at = now() + interval_hours + jitter`.
- **Docker Compose.** Add a `worker` service (same build, `command`, `mem_limit: 4g`, `shm_size: 1gb`, the same `data` volume). Set `MAX_INTERACTIVE=2` on `api`.
- **Why a separate container.** A wedged Chromium in the worker can't take the API down, and the worker can be restarted without dropping streaming responses.
- **No cron needed.** The loop does the daily jobs by checking timestamps in a one-row `worker_state` table (add it to the monitors migration if convenient, or keep it in `/data/worker-state.json`).
- **Email: Resend.**
  - Free tier is **100 emails/day** (the official pricing page) and about 3,000/month (third-party sources, verify), with one verified domain. It stops sending at the limit and does not bill overages.
  - **The owner needs a new Resend account**, must add DNS records in Cloudflare (SPF and DKIM, typically on a `send.` subdomain) to verify `designlang.app`, and create an API key.
  - Env vars: `RESEND_API_KEY`, `ALERT_FROM=alerts@designlang.app`.
  - Call `https://api.resend.com/emails` with plain `fetch`, so there's no SDK dependency.
  - One digest email per user per day (batching the user's undelivered alerts) means 100 a day supports about 100 alerted users a day. Each email carries a signed one-click unsubscribe link (HMAC over the monitor id, stored in `WORKER_HMAC_SECRET`) and the `List-Unsubscribe` header.
  - Fallback if you outgrow it: Resend Pro, $20/month for 50,000 emails.
  - Supabase's built-in auth email is for sign-in only and can't be used for alerts.
- **API surface (Release 1).**
  - `POST /api/vault/projects`
  - `POST /api/vault/snapshots` (save the last run to a project)
  - `GET /api/vault/projects/:id`, `GET /api/vault/snapshots/:id`
  - `GET /api/vault/compare?a=&b=`
  - `GET /api/vault/files/:id/(shot|bundle)`
  - `POST /api/vault/shares`, `DELETE /api/vault/shares/:token`
  - `POST|PATCH|DELETE /api/monitors`
  - `GET /api/alerts/unsubscribe`
  - `GET /api/account/usage`
  - Public: `GET /s/:token` (share page, served by the API origin or proxied).
  - The static Cloudflare site calls the API origin the same way the live tools already do.
- **Capture hook in the engine** (Stream A edits `src/crawler.js` and `src/index.js`, additively): two optional options, `requestGuard(url) => Promise<boolean>` installed on each context, and `viewportScreenshot: true`, which returns a WebP buffer on the result as `design.meta.viewportShot` (or the stream's equivalent). Defaults are off, so CLI behaviour is unchanged.

---

## 9. Work breakdown

Five streams. Each owns disjoint files. The interfaces below are frozen now so streams can build and test against stubs in parallel. A stream may not edit a file owned by another.

### Stream A: Guard (security and engine hooks)

**Owns:** `website/lib/url-safety.js` and its test; new `website/lib/net-guard.js` and test; `src/crawler.js`, `src/index.js`, `src/browser.js` (additive options only); `website/server/firewall.sh`; new `tests/ssrf/` fixtures.

**Delivers:**
- `assertPublicUrl(raw) -> Promise<{ ok, url, reason?, status? }>`; `validateTargetUrl` stays sync with the new rules.
- `createRequestGuard({ cacheMs }) -> (url) => Promise<boolean>`.
- Engine options `requestGuard` and `viewportScreenshot`.
- A doc note in `website/server/README.md` appended under a new "Firewall" heading only.

**Depends on:** nothing. **Merges first.**

### Stream B: Engine (snapshot and diff)

**Owns:** new `src/snapshot/` (`normalize.js`, `color.js`, `diff.js`, `noise.js`, `index.js`), `tests/snapshot/` with real fixtures captured from `bench/sites.json`; new `website/lib/vault/visual.js` (sharp and pixelmatch) and its test; `website/package.json` and `package-lock.json` (only for `sharp` and `pixelmatch`).

**Delivers (frozen signatures):**
```js
toSnapshot(design, { url, viewport }) -> Snapshot       // section 6.1
diffSnapshots(a, b, { volatileKeys = [] }) -> {
  score: 0..100, severity: 'none'|'patch'|'minor'|'major',
  changes: [{ key, category, kind: 'added'|'removed'|'changed', severity, from, to, deltaE? }],
  suppressed: [{ key, reason }]
}
changeKeys(diff) -> string[]            // for the confirm step
diffScreenshots(bufA, bufB) -> Promise<{ changedPct, cells: [{x,y,pct}], diffPng }>
```

**Depends on:** nothing (works on `design` objects). **Merges second** (parallel with A).

### Stream C: Metering and billing

**Owns:** migration `20261110000000_plans_and_credits.sql`; `website/lib/account.js`, `website/lib/billing.js` and `billing.test.js`, `website/lib/plan.js`, `website/lib/rate-limit.js`; `website/app/api/{extract,motion,studio,billing}/**`; `website/app/api/account/usage/route.js`; `website/app/pricing/**`, `website/app/account/**` (functional changes only: usage meter, plan name, new price copy); `website/app/privacy`, `website/app/terms`.

**Delivers:**
- `claimLiveRun(request, tool, url, { units, source })` now backed by `claim_credits`, returning `{ user, billed, runId, used, limit }`.
- `releaseRun(claim)` calling `release_credits(runId)`. The 402 response gets `code: 'quota'`.
- The routes call `await assertPublicUrl` (from A) before any spend.
- An in-process interactive semaphore replacing `LIVE_READS_PER_DAY`.
- The webhook product-to-plan mapping (`DODO_PRODUCT_ID_PRO_MONTHLY`, `_YEARLY`, `_LEGACY`).
- `GET /api/account/usage -> { plan, used, limit, resetsAt }`.

**Depends on:** A's `assertPublicUrl` (can stub as `validateTargetUrl` until A merges). **Merges third.**

### Stream D: Vault (API and pages)

**Owns:** migration `20261110000100_vault.sql` (including `save_snapshot` and `create_project`); `website/lib/vault/` (except `visual.js`); `website/app/api/vault/**`; new `website/app/vault/**` (projects list, project timeline, snapshot view, compare view) and `website/app/s/[token]/**` (public share page). Reuses existing classes and components; the visual redesign is not part of this plan.

**Delivers:**
- Save flow: after a run, the client posts to `/api/vault/snapshots`; the server builds the snapshot from the cached design, writes `shot.webp` and `bundle.json.gz` to `/data/vault/<id>/`, then calls `save_snapshot`.
- File routes and the compare route, which call B's `diffSnapshots` and `diffScreenshots`.
- Ownership checks on every file route.

**Depends on:** B (interfaces), C's migration (`plans`, `effective_plan`, `claim_credits`), A's `viewportScreenshot`. **Merges fourth.**

### Stream E: Monitoring and ops

**Owns:** migration `20261110000200_monitors.sql`; new `website/worker/**`; `website/lib/email.js` and `website/lib/alerts.js`; `website/app/api/monitors/**`, `website/app/api/alerts/**`; `website/app/monitors/**`; `website/server/docker-compose.yml`, `website/server/Dockerfile`, `website/server/.env.example`, `website/server/backup.sh`; `website/app/bot/page.js`. Consolidates every stream's new env vars in `.env.example`.

**Delivers:** the worker loop and confirm logic (section 6.5), the daily digest, the sweeper, the nightly `pg_dump`, the Postgres-size check, the monitors UI (list, add, pause, last 20 checks) and the `/bot` page.

**Depends on:** A, B, C and D. **Merges last.**

### Interfaces between streams

| Producer | Consumer | Contract |
|---|---|---|
| A | C, D, E | `assertPublicUrl`, `createRequestGuard`, engine options `requestGuard` and `viewportScreenshot` |
| B | D, E | `toSnapshot`, `diffSnapshots`, `changeKeys`, `diffScreenshots` |
| C (SQL) | D, E | `plans`, `effective_plan`, `claim_credits`, `release_credits` as written in 5.1 |
| D (SQL) | E | `create_project`, `save_snapshot(p_user, p_project, p_url, p_source, p_engine, p_data, p_hash, p_run) -> uuid` |
| C | D, E | `GET /api/account/usage` response shape |

**Merge order: A, B (parallel), C, D, E.** A and B and the first half of C (the SQL) can start at once. D and E can build against stubs and fixtures while those land. Each stream's PR must pass `npm test` in `website/` and the root. Each migration must apply cleanly on top of the previous one (`supabase db reset`).

### Rough size

A: 1-2 days. B: 2-3 days (the fixtures take time). C: 1-2 days. D: 2-3 days. E: 3 days. With five agents in parallel this is a week of wall time, mostly gated by D and E waiting on merges.

---

## 10. Release 2 and later

**Release 2 (once Release 1 has paying users and real data):**
- API keys plus a Vault upload endpoint, and a mode for the existing GitHub Action that uploads to a project (this is the direct answer to Dembrandt's `--key` sync). Dependencies: the Vault and credits.
- Multi-page snapshots (3-5 pages per site), reusing `src/multipage.js`. They cost 1 credit per page and need the request guard on every navigation.
- White-label PDF and HTML reports from `brand-book.js`. Add a plan called **Agency at about $29** only when this and a client label per project exist. Don't sell it before then.
- Slack and generic webhook alerts, if not already done as the stretch item.
- Add to the CLI: `designlang diff a.json b.json` using the new engine.
- Feed `/drift` from real public monitors.

**Later, only with demand:**
- Client workspaces and seats. Shared libraries. SSO (P3: only on a request from a paying team).
- A Figma sync that writes variables, which is a read from the Vault and not a plugin.
- A public read API in the Brandfetch/Brand.dev style (priced per call).
- An AI assistant, bring-your-own-key only.
- Annual price tiers per plan, usage add-on packs of credits.

**Not to build:** a website builder, AI code generation, a complex Figma plugin, enterprise permissions, a marketplace, free single-purpose SEO tools, anything that makes the free CLI worse.

---

## 11. Open questions (only the owner can answer)

1. **Price.** Approve $9/mo with 200 credits and a $90/yr option, or choose another number. This is the one decision that changes Dodo products and the pricing page.
2. **Existing $5 subscribers.** How many are there now? Is grandfathering them at $5 with the 1,000-credit `pro_legacy` plan acceptable?
3. **Dodo fees.** Confirm the actual fee on your account (country, payout fee and subscription surcharge) from the Dodo dashboard. The numbers in section 2 are from Dodo's public pages and conflict between sources.
4. **Resend.** Create the account, verify `designlang.app` in Cloudflare DNS (SPF and DKIM), and issue an API key. Are you happy for alerts to come from `alerts@designlang.app`?
5. **Backups.** Do you want the nightly `pg_dump` copied off the VM to Oracle object storage (or elsewhere)? The Supabase free tier has no backups.
6. **Bot policy.** Are you comfortable with monitors identifying as `designlang/<v> (+designlang.app/bot)` and honouring `robots.txt` opt-outs? Monitoring other people's sites is the part most likely to draw complaints.
7. **Legal copy.** The Terms and Privacy pages need review for monitoring emails, snapshot retention, third-party site data and refunds. That needs your sign-off (and a lawyer's if you want one).
8. **Public positioning.** OK to say "faster than Dembrandt" after the bench is re-run on the current Dembrandt version?
9. **Free tier.** Raise lifetime free runs from 1 to 3?
10. **Launch.** Add a README "Cloud" section and a short launch demo? Who writes the copy?

## Decisions (3 November 2026)

The owner delegated the open calls. Settled:

- Price: Pro at $9/month or $90/year, 200 credits/month, 10 projects, 10 monitors. Team and Agency wait for workspaces.
- Free accounts: 3 lifetime live runs (up from 1).
- No one has paid yet, so there is no $5 cohort to grandfather; the $5 plan is dropped before launch.
- The crawler honours robots.txt and sends an identifying bot user agent.
- No "faster than Dembrandt" claim until the benchmark is re-run against its current release.
- Still with the owner: Resend account and domain verification, off-VM backups, legal review of Terms and Privacy.
