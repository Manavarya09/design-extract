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
