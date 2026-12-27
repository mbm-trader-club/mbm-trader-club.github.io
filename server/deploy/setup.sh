#!/usr/bin/env bash
# Нагласява нов сървър (Ubuntu 24.04 или 26.04) за сайта на клуба. Пуска се веднъж, като root:
#   bash setup.sh адресът-на-сайта.com
# Слага Node.js, Caddy (https), потребител mbm, хранилището в /srv/mbm/site, сървъра на клуба и проверката за новини.
# Може да се пусне пак: не трие нищо и не пипа /etc/mbm/mbm.env, ако вече го има.
set -euo pipefail
D="${1:-}"
[[ "$D" =~ ^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$ ]] || { echo "Напиши адреса, например: bash setup.sh mbmtraderclub.com"; exit 1; }
[ "$(id -u)" = 0 ] || { echo "Пусни го като root (sudo bash setup.sh $D)"; exit 1; }
REPO="${REPO:-https://github.com/mbm-trader-club/mbm-trader-club.github.io.git}"
export DEBIAN_FRONTEND=noninteractive

apt-get update
apt-get install -y ca-certificates curl gnupg git ufw debian-keyring debian-archive-keyring apt-transport-https

# Node.js 20 или по-нов (ако няма: Node 24 от NodeSource)
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
  apt-get install -y nodejs
fi

# Caddy от официалното му хранилище (https://caddyserver.com/docs/install)
if ! command -v caddy >/dev/null; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  chmod o+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg /etc/apt/sources.list.d/caddy-stable.list
  apt-get update
  apt-get install -y caddy
fi

# потребител и хранилище
id mbm >/dev/null 2>&1 || useradd --system --home-dir /srv/mbm --shell /usr/sbin/nologin mbm
install -d -o mbm -g mbm -m 755 /srv/mbm
[ -d /srv/mbm/site/.git ] || runuser -u mbm -- git clone "$REPO" /srv/mbm/site
S=/srv/mbm/site/server/deploy

# настройки (само на сървъра)
install -d -m 700 /etc/mbm
[ -f /etc/mbm/mbm.env ] || install -m 600 "$S/mbm.env.example" /etc/mbm/mbm.env
sed -i "s#^ORIGINS=.*#ORIGINS=https://$D#" /etc/mbm/mbm.env

# услуги
install -m 644 "$S/mbm-api.service" "$S/mbm-pull.service" "$S/mbm-pull.timer" /etc/systemd/system/
install -m 755 "$S/mbm-pull" /usr/local/sbin/mbm-pull
sed "s/mbm\.example\.com/$D/" "$S/Caddyfile" > /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile

# защитна стена: само SSH, http и https
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

systemctl daemon-reload
systemctl enable --now mbm-api mbm-pull.timer
systemctl restart caddy
sleep 2
curl -fsS http://127.0.0.1:8787/api/health && echo
echo "Готово. Остава: OWNER_IDS в /etc/mbm/mbm.env (после systemctl restart mbm-api) и адресът за вход в Discord (виж README.md)."
