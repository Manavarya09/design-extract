# designlang API server

The website is static on Cloudflare: the marketing pages on
`https://designlang.app` and the product on `https://app.designlang.app`. The
live tools (extract, motion, studio, PDF) and billing run here, on one Oracle
Cloud Always Free VM, at `https://api.designlang.app`.

Browsers on both hosts call this API, so `ALLOWED_ORIGINS` in `.env` must list
both (see `.env.example`):

```sh
ALLOWED_ORIGINS=https://designlang.app,https://www.designlang.app,https://app.designlang.app
```

`APP_URL` (default `https://app.designlang.app`) is where checkout and the
billing portal send people back.

## One-time setup on the VM (Ubuntu, Ampere A1)

```sh
sudo apt-get update && sudo apt-get install -y docker.io docker-compose-v2 git
sudo usermod -aG docker $USER && newgrp docker
# Oracle's Ubuntu image blocks 80/443 in iptables as well as the VCN.
sudo iptables -I INPUT 6 -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save
git clone https://github.com/Manavarya09/design-extract.git
cd design-extract/website/server
cp .env.example .env   # then fill it in
./deploy.sh --local
```

Also open TCP 80 and 443 in the VCN's security list, and point an `A` record
for `api` at the VM's public IP in Cloudflare (DNS only, so Caddy can get its
certificate).

## Deploy an update

From your laptop (rsyncs the repo, builds on the VM, switches over):

```sh
cd design-extract/website/server
./deploy.sh ubuntu@api-vm            # SSH_OPTS="-i ~/.ssh/oracle" for a key
```

Or on the VM, from the checkout: `git pull && ./deploy.sh --local`. The full
procedure is in the Runbook below.

## Services

The stack is four services (the api exists as a blue and a green copy, one live at a time):

| Service | What it does |
|---|---|
| `api-blue` / `api-green` | The Next app behind the ops layer (`server/api-server.mjs`): live tools, billing, vault and monitor APIs. |
| `worker` | The monitor worker (`node worker/index.mjs`), same image as `api`. |
| `backup` | Nightly `pg_dump` of the Supabase database to `/data/backups`. |
| `caddy` | HTTPS in front of `api`. |

```sh
docker compose logs -f worker     # what the worker is checking
docker compose restart worker     # safe any time; unfinished checks come back
                                  # after their 30 minute lease
docker compose exec worker node worker/index.mjs --once   # run what is due, then exit
```

## Monitoring worker

Monitors live in Postgres (`monitors`, `monitor_checks`, `alerts`). The worker
has no queue service. Every 30 seconds it calls `claim_due_monitors()`, which
takes due rows with `FOR UPDATE SKIP LOCKED` and pushes their `next_run_at` 30
minutes out as a lease, so a crash gives the monitor back and two workers never
run the same one. It checks `WORKER_CONCURRENCY` (1, at most 2) at a time.

A check, in order:

1. Re-validate the address (SSRF check at run time, not only at creation).
2. Read `robots.txt`. If it disallows the `designlang` user agent the monitor
   is paused and the owner of the monitor gets one email.
3. Spend 1 credit (`claim_credits(..., 'monitor')`). Out of credits pauses the
   user's monitors as `quota` with one email; they restart on the 1st (UTC). A
   plan that no longer allows monitors pauses them too.
4. Extract with the request guard and the bot user agent, take the snapshot,
   and diff it against the last stored snapshot.
5. No change: write a `monitor_checks` row and nothing else. A change: hold it
   as `pending` and look again 10 minutes later. The confirm re-run costs no
   credit. Only changes present in both runs count; the second capture is
   stored (`save_snapshot`) and an alert is created. Keys that changed in 3 of
   the last 6 checks are marked flapping and never alert.
6. A failed run gives the credit back. Three failures in a row mark the monitor
   `failing` and send one "can't reach" email; it keeps retrying and pauses
   itself after 14 days.

Once a day (after `DIGEST_HOUR_UTC`, default 08:00 UTC) the worker also sends
one digest email per user for the alerts waiting, deletes orphaned vault files,
expired screenshots and cache files older than 24 hours, prunes checks older
than 90 days, and warns `ALERTS_OWNER_EMAIL` if the database passes 350 MB or
the backup is overdue.

### Email alerts

Alerts go through Resend's HTTP API (free tier: 100 emails a day, so the worker
sends at most 90 and defers the rest to the next day).

1. Create a Resend account, add `designlang.app` as a domain, and put the SPF
   and DKIM records it shows into Cloudflare DNS.
2. Create an API key and set `RESEND_API_KEY`, `ALERTS_FROM` and a random
   `WORKER_HMAC_SECRET` (it signs the unsubscribe links) in `.env`.
3. `docker compose up -d worker`.

With no `RESEND_API_KEY` the worker prints each email to its log instead of
sending it, which is how to try it locally. Every alert email has a one-click
unsubscribe link (`/api/alerts/unsubscribe`) and `List-Unsubscribe` headers.

## Backups

The Supabase free tier has no backups. The `backup` service runs `backup.sh`
daily at `BACKUP_HOUR_UTC` (default 03:00 UTC): `pg_dump` in custom format of
the `public` and `auth` schemas to `/data/backups/designlang-<time>.dump`,
checked with `pg_restore --list`, keeping the newest `BACKUP_KEEP` (14). Set
`BACKUP_DATABASE_URL` to the Supabase **session pooler** connection string (the
direct host is IPv6 only on the free tier).

```sh
docker compose exec backup sh /backup.sh        # take one now
docker compose exec backup ls -lh /data/backups
# restore into a scratch database to check, or into a new Supabase project:
pg_restore --no-owner --dbname "$TARGET_URL" designlang-<time>.dump
```

Copies off the VM are optional and use env vars only (see `.env.example`):
`BACKUP_RCLONE_REMOTE` for rclone (Oracle Object Storage over S3, or anything
rclone supports) with `BACKUP_REMOTE_KEEP_DAYS` for remote rotation, or
`BACKUP_HOOK` for any command that takes the file as `$1`. The VM's own disk
is a single point of failure, so set up at least one.

## Database

`website/supabase/migrations/` holds the schema. Apply it with
`supabase db push` after `supabase link --project-ref <ref>`.

`website/supabase/tests/monitors.test.sql` checks the monitor plan limits and
the claim function against a throwaway Postgres (the file header has the
command).

## Firewall

Extraction opens arbitrary user-supplied sites in Chromium, on a machine that
holds the Supabase service-role key. The application guards (URL checks, DNS
checks, a pinned egress proxy for Chromium, see `website/lib/net-guard.js`) are
the first layers. This host firewall is the one that holds if they are wrong.

`website/server/firewall.sh` adds `DOCKER-USER` and `INPUT` rules for the
compose network's bridge. From the containers it drops anything headed for
`169.254.0.0/16` (Oracle metadata), RFC1918, loopback, CGNAT `100.64.0.0/10`,
multicast, reserved and test ranges, and the VM's own addresses, for IPv4 and
IPv6 (ULA, link-local, multicast, NAT64, 6to4, Teredo). Of what is left, only
TCP 80/443 and DNS may leave. Container-to-container traffic (Caddy to the api)
and replies are untouched.

```sh
cd design-extract/website/server
./deploy.sh --local                   # the network must exist first
sudo ./firewall.sh apply              # installs, verifies, writes EGRESS_FIREWALL=1 to .env
./deploy.sh --local                   # pick up the flag
./firewall.sh status                  # exit 1 if the rules are missing
./firewall.sh --dry-run apply         # print the rules without touching anything
```

In `.env`, hosted mode needs both flags:

```
DESIGNLANG_HOSTED_GUARD=1   # engine and PDF run behind the request guard and egress proxy
EGRESS_FIREWALL=1           # written by firewall.sh apply; hosted mode refuses to run without it
```

Re-run `sudo ./firewall.sh apply` after anything recreates the compose network
(the bridge name changes) and after a reboot if `netfilter-persistent` is not
installed. `apply` is idempotent. `sudo ./firewall.sh remove` takes the rules
out and sets `EGRESS_FIREWALL=0`, so extractions stop until it is applied again.

Hosted mode cannot use a remote browser (`BROWSERLESS_TOKEN`): a remote browser
cannot reach the local egress proxy, so the guarded engine refuses it and
falls back to the bundled Chromium.

## Health, status and metrics

| Endpoint | Who | What |
|---|---|---|
| `GET /api/health` | anyone | Liveness. The process answers; no dependencies. Docker's HEALTHCHECK uses it. |
| `GET /api/ready` | anyone (detail with `METRICS_TOKEN`) | Readiness: Supabase reachable, disk above the floor, Chromium opens a page, the egress proxy refuses a metadata address, `EGRESS_FIREWALL=1`. 503 when any fails or while draining. Cached 15 s; `?fresh=1` forces a run. |
| `GET /api/status` | anyone | The small public JSON behind `https://designlang.app/status`: state, uptime, queue depth, last worker tick, p50/p95 run time. |
| `GET /api/metrics` | `Authorization: Bearer $METRICS_TOKEN` | Prometheus text (`?format=json` for JSON). 404 without the token. |
| `GET /api/admin/ops` and the page `/admin/ops` | confirmed e-mails in `ADMIN_EMAILS` | Queues, runs per hour, failures, credit burn, slowest sites, worker health, breakers, disk. 404 for everyone else. |

The worker has no HTTP port. Each tick it writes `/data/ops/worker.json`
(shared volume); Docker's worker HEALTHCHECK, `/api/status` and `/admin/ops`
read it. A heartbeat older than 3 minutes means the worker is down or wedged.

Point an uptime monitor (UptimeRobot's free tier is fine) at
`https://api.designlang.app/api/ready`; use `/api/health` for "is it up at all".
Docker only uses liveness, so a Supabase blip never restarts a container.

## Logs

Every container logs one JSON object per line to stdout; Docker's `json-file`
driver rotates them (5 files of 10 MB per container, set in
`docker-compose.yml`). A request line:

```json
{"ts":"2026-11-03T15:35:12.258Z","level":"info","msg":"request","service":"api","reqId":"0bf0213b6abad8b9","method":"POST","route":"/api/extract","status":200,"durationMs":14210,"outcome":"ok","user":"a3f9c2d41b07","ip":"2d5b8e1d9663"}
```

`user` and `ip` are 12-character HMAC fingerprints (salt: `LOG_HASH_SALT`), so one
person's lines correlate without anyone being identifiable. Secrets never reach
the log: sensitive keys (token, authorization, password, e-mail, ...) are
replaced; JWTs, bearer tokens, API-key shapes, e-mail addresses, URL
credentials and `?token=` parameters are scrubbed from strings; and the exact
values of secret env vars are removed wherever they appear. `outcome` is one of
`ok`, `client_error`, `server_error`, `rate_limited`, `aborted`. The edge (Caddy)
assigns the request id and the API echoes it as `x-request-id`, so a user can
quote it.

```sh
docker compose logs -f --tail 100 api-blue worker       # follow (use the live colour)
docker compose logs --since 30m api-blue | jq -c 'select(.level=="error")'
docker compose logs api-blue | jq -c 'select(.reqId=="0bf0213b6abad8b9")'
docker compose logs api-blue | jq -c 'select(.msg=="request" and .durationMs>30000) | {route,durationMs,status}'
docker compose logs worker | jq -c 'select(.msg|test("failed|exceeded"))'
```

## Resilience

- **Graceful shutdown.** On SIGTERM the api and worker stop taking new work
  (`/api/ready` turns 503, new live runs get 503 with `Retry-After`), then wait
  up to `DRAIN_TIMEOUT_MS` / `WORKER_DRAIN_MS` (60 s) for runs to finish. Anything
  still running is cut off: its slot is released and the credits it claimed are
  refunded (`release_credits`). Compose allows 75 s before SIGKILL. One edge: a
  run whose result had already reached the user but was still writing its cache
  when cut off is refunded too.
- **Chromium.** Each extraction launches its own browser, so no context is ever
  shared between users. PDFs use one pooled browser with a fresh context per
  render. The pool relaunches after a crash, backs off for a minute after 5
  relaunches in 5 minutes (crash-loop guard), and recycles every 100 renders or
  30 minutes. Each renderer's JS heap is capped by `BROWSER_HEAP_MB`, and a
  reaper kills any browser whose total memory passes `BROWSER_MEM_MB` (the run
  fails and its credit is refunded). The containers have memory limits as well.
- **Concurrency.** Browsers on the VM are capped at the core count
  (`GLOBAL_BROWSER_CAP`). The worker keeps `WORKER_CONCURRENCY`; live runs get
  the rest, at most `MAX_INTERACTIVE` (default: half the cores).
- **Supabase calls** go through a fetch with a 20 s timeout and jittered
  exponential retries. Reads retry on network errors, 429 and 502/503/504.
  Writes retry only when the request provably never left (connection refused,
  DNS failure) or on 429, so `claim_credits` is never applied twice.
- **Circuit breakers** for archive.org, Dodo and Resend: 4 to 5 failures in a
  minute open the breaker for 30 to 60 s, calls fail at once, then one probe
  decides. State is on `/admin/ops` and as `circuit_open` in the metrics.
- **Disk.** Under `DISK_MIN_FREE_MB` (2 GB) free, live runs get 503 and the
  worker stops claiming jobs until there is 25% more room than the floor. The
  derived caches (`extract-cache`, `reels`, `timemachine-cdx`) are trimmed
  least-recently-used first to `CACHE_MAX_MB` every 5 to 10 minutes, and harder
  when the disk is low. Vault files and backups are never evicted.
- **HTTP.** Every `GET /api/*` response gets an `ETag` (and `If-None-Match`
  gets a 304) and `Cache-Control: no-cache` (`private, no-cache` when signed in)
  unless the route set its own; streams are never buffered. Caddy compresses
  text and JSON with zstd or gzip, and leaves the NDJSON stream alone.

## Runbook

### Deploy

```sh
./deploy.sh ubuntu@api-vm        # laptop: rsync, build on the VM, switch
./deploy.sh --local              # on the VM
./deploy.sh status               # which colour is live
```

It builds `designlang-api:<release>`, starts the idle colour next to the live
one, waits until Docker says healthy and `/api/ready` returns 200, points Caddy
at it (`caddy/upstream.caddy`, graceful `caddy reload`), restarts the worker on
the new image, then stops the old colour with a 75 s drain. If the new colour
never becomes ready it is removed and nothing changes for users. Streams on the
old colour finish (or are refunded); new requests go to the new one, so the
visible gap is at most the Caddy reload: nearly zero, not zero.

First deploy on a fresh VM: `./deploy.sh --local`, then `sudo ./firewall.sh
apply` (hosted mode refuses to run until it has), then deploy again so the api
picks up `EGRESS_FIREWALL=1`.

### Roll back

```sh
./deploy.sh rollback
```

The previous colour was stopped, not removed, so this starts it, waits for
ready, flips Caddy and stops the bad one, and puts the worker back on that
image. One step back is kept. For an older release, set `API_IMAGE_BLUE` or
`API_IMAGE_GREEN` in `.env` to an older tag (`docker image ls
designlang-api`) and run `docker compose up -d`.

### Restore a backup

```sh
docker compose exec backup ls -lh /data/backups
docker compose cp backup:/data/backups/designlang-<time>.dump .
pg_restore --list designlang-<time>.dump | head            # is it readable?
# restore into a scratch database first, or into a new Supabase project:
pg_restore --no-owner --clean --if-exists --dbname "$TARGET_URL" designlang-<time>.dump
```

The dump has the `public` and `auth` schemas. Before restoring over the live
project, stop the worker (`docker compose stop worker`) so nothing writes
meanwhile, and start it after. Vault files and screenshots live on the VM
volume, not in the dump. Take a fresh dump before risky work:
`docker compose exec backup sh /backup.sh`.

### Rotate secrets

Edit `website/server/.env` on the VM, then `./deploy.sh --local` (containers
read `.env` when they start, so a redeploy applies it; the worker restarts too).

| Secret | How | Side effects |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase: Project Settings > API, roll the key; update `.env` at once and redeploy | Live runs fail until redeployed. If the DB password changed, update `BACKUP_DATABASE_URL` too |
| `DODO_API_KEY`, `DODO_WEBHOOK_SECRET` | create the new one in Dodo, set in `.env`, redeploy, then delete the old | Webhooks fail between the change and the redeploy; Dodo retries them |
| `RESEND_API_KEY` | create a new key, update, redeploy, delete the old | Alert e-mails are logged instead of sent in between |
| `WORKER_HMAC_SECRET` | `openssl rand -hex 32` | Unsubscribe links in e-mails already sent stop working |
| `METRICS_TOKEN` | `openssl rand -hex 32`; update your monitor | none |
| `LOG_HASH_SALT` | any new string | Log fingerprints change; old lines stop correlating |
| `ADMIN_EMAILS` | edit the list | applies after redeploy |

Afterwards `curl -s https://api.designlang.app/api/ready` should say
`"ok":true`. Edit the file rather than typing a secret on a command line, so it
stays out of shell history.

### Read the logs

See Logs above. Triage order: `/admin/ops` (worker healthy? anything queued?
a breaker open? disk paused?), then
`docker compose logs --since 15m api-<colour> | jq -c 'select(.level!="info")'`.

### Common problems

| Symptom | Look at | Fix |
|---|---|---|
| `/api/ready` 503, `failing: ["firewall"]` | `./firewall.sh status` | `sudo ./firewall.sh apply`, then redeploy |
| `failing: ["browser"]` | `docker compose logs api-<colour>` for `browser-pool` lines | `docker compose restart api-<colour>`; check `mem_limit` and `shm_size` |
| `failing: ["supabase"]` | status.supabase.com, the key in `.env` | wait, or fix the key; live runs 503 meanwhile |
| Live runs 503 "paused (maintenance)" | `/admin/ops` disk card | free space (`docker system prune`); caches shrink by themselves |
| Status page: worker "not responding" | `docker compose logs --tail 50 worker` | `docker compose restart worker`; unfinished checks return after their lease |
| Circuit open for archive.org | `/admin/ops` readiness table | nothing: it probes again after the cooldown |

## Environment variables added for operations

| Variable | Default | Purpose |
|---|---|---|
| `METRICS_TOKEN` | unset | Bearer token for `/api/metrics` and detail in `/api/ready`; unset means 404 |
| `ADMIN_EMAILS` | unset | Comma-separated confirmed e-mails allowed into `/admin/ops` |
| `LOG_HASH_SALT` | built-in | Salt for user and IP fingerprints in logs |
| `LOG_LEVEL` | `info` | `debug`, `info`, `warn`, `error` |
| `GLOBAL_BROWSER_CAP` | CPU cores | Browsers the VM runs at once |
| `MAX_INTERACTIVE` | half the cores | Live-run browsers (clamped to the cap minus the worker's share) |
| `BROWSER_HEAP_MB` | `1024` | Chromium renderer JS heap limit |
| `BROWSER_MEM_MB` | `1800` | Total memory per Chromium before the reaper kills it |
| `DISK_MIN_FREE_MB` | `2048` | Below this free space, heavy jobs pause |
| `CACHE_MAX_MB` | `2048` | Cache size before least-recently-used eviction |
| `DRAIN_TIMEOUT_MS` | `60000` | API shutdown drain time |
| `WORKER_DRAIN_MS` | `60000` | Worker shutdown drain time |
| `WORKER_HEALTH_MAX_AGE_MS` | `180000` | Heartbeat age at which Docker marks the worker unhealthy |
| `BREAKER_COOLDOWN_MS` | per provider | Overrides the circuit breaker cooldown |
| `SERVICE_NAME` | set in compose | `api` or `worker`, stamped on every log line |
| `API_IMAGE_BLUE`, `API_IMAGE_GREEN`, `API_IMAGE_WORKER`, `ACTIVE`, `PREVIOUS` | written by `deploy.sh` | Written to `.env` by `deploy.sh`; leave them alone |
