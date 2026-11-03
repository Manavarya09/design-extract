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

## Database

`website/supabase/migrations/` holds the schema. Apply it with
`supabase db push` after `supabase link --project-ref <ref>`.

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
