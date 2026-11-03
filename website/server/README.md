# designlang API server

The website is static on Cloudflare. The live tools (extract, motion, studio,
PDF) and billing run here, on one Oracle Cloud Always Free VM, at
`https://api.designlang.app`.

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
docker compose up -d --build
```

Also open TCP 80 and 443 in the VCN's security list, and point an `A` record
for `api` at the VM's public IP in Cloudflare (DNS only, so Caddy can get its
certificate).

## Deploy an update

```sh
cd design-extract && git pull && cd website/server && docker compose up -d --build
```

## Services

`docker compose up -d --build` starts four containers:

| Service | What it does |
|---|---|
| `api` | The Next app: live tools, billing, vault and monitor APIs. |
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
docker compose up -d --build          # the network must exist first
sudo ./firewall.sh apply              # installs, verifies, writes EGRESS_FIREWALL=1 to .env
docker compose up -d                  # pick up the flag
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
