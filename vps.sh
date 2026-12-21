#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
cd "$(dirname "$0")"
fail(){ echo "ERKA: $*" >&2; exit 1; }
[[ $EUID == 0 ]] || fail 'Run as VPS administrator'
action=${1:-}
[[ $action == --install || $action == --https ]] || fail 'Use --install or --https'
domain=erkakozmetik.com
conf=/etc/nginx/conf.d/$domain.conf
web=/var/www/erka-acme
cert=/etc/letsencrypt/live/$domain
export ERKA_HOME="${ERKA_HOME:-$HOME/.local/share/erka}"
export ERKA_NGINX_CHECK=1
for cmd in nginx systemctl flock pm2 node curl; do command -v "$cmd" >/dev/null || fail "Missing $cmd"; done
exec 8>/run/erka-vps.lock
flock -n 8 || fail 'VPS setup already running'
nginx -t
systemctl is-active --quiet nginx || fail 'Check nginx service'
[[ ! -L $conf ]] || fail "Unexpected symlink $conf"
if [[ -e $conf ]]; then
  grep -qx '# managed by ERKA vps.sh' "$conf" || fail "Existing $conf"
fi
if [[ $action == --install ]]; then
  for cmd in mysql mysqldump; do command -v "$cmd" >/dev/null || fail "Missing $cmd"; done
  source_env=../masamqr/backend/.env
  [[ -f $source_env ]] || source_env=../masamqr/.env
  export ERKA_VPS_SOURCE="${MASAMQR_ENV:-$source_env}"
  bash deploy.sh 8>&-
  install -d -m 755 "$web"
else
  [[ -s $conf && -s $ERKA_HOME/shared/port ]] || fail 'Run --install first'
  [[ -n ${VPS_IP:-} ]] || fail 'Set VPS_IP to the public IPv4 address'
  for host in "$domain" "www.$domain"; do
    ips=$(getent ahostsv4 "$host" | awk '{print $1}' | sort -u)
    [[ $ips == "$VPS_IP" ]] || fail "Check DNS for $host"
  done
  node scripts/port.cjs --verify 8>&-
  certbot certonly --webroot -w "$web" --cert-name "$domain" -d "$domain" -d "www.$domain" \
    --deploy-hook 'nginx -t && systemctl reload nginx'
fi
port=$(cat "$ERKA_HOME/shared/port")
[[ $port =~ ^[1-9][0-9]{3,4}$ && $port -le 65535 ]] || fail 'Invalid port'
redirect='return 503;'
if [[ -s $cert/fullchain.pem && -s $cert/privkey.pem ]]; then
  redirect='return 301 https://erkakozmetik.com$request_uri;'
elif [[ $action == --https ]] || { [[ -e $conf ]] && grep -q '443 ssl' "$conf"; }; then
  fail 'Missing TLS certificate'
fi
tmp=$(mktemp -d /etc/nginx/conf.d/.erka.XXXXXX)
trap 'rm -f "$tmp/new" "$tmp/old"; rmdir "$tmp"' EXIT
cat >"$tmp/new" <<EOF
# managed by ERKA vps.sh
server {
    listen 80;
    server_name $domain www.$domain;
    location ^~ /.well-known/acme-challenge/ { root $web; }
    location / { $redirect }
}
EOF
if [[ $redirect != 'return 503;' ]]; then
  cat >>"$tmp/new" <<EOF
server {
    listen 443 ssl;
    server_name $domain www.$domain;
    ssl_certificate $cert/fullchain.pem;
    ssl_certificate_key $cert/privkey.pem;
    if (\$host = www.$domain) { return 301 https://$domain\$request_uri; }
    client_max_body_size 11m;
    location / {
        proxy_pass http://127.0.0.1:$port;
        proxy_http_version 1.1;
        proxy_set_header Host $domain;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$remote_addr;
        proxy_set_header X-Forwarded-Proto https;
        proxy_set_header X-Forwarded-Host $domain;
        proxy_buffering off;
    }
}
EOF
fi
if [[ -e $conf ]]; then cp -p "$conf" "$tmp/old"; fi
mv "$tmp/new" "$conf"
included(){ nginx -T 2>/dev/null | grep -Fx "# configuration file $conf:" >/dev/null; }
if ! nginx -t || ! included || ! systemctl reload nginx; then
  if [[ -e $tmp/old ]]; then mv "$tmp/old" "$conf"; else rm -f "$conf"; fi
  fail 'Nginx configuration restored'
fi
if [[ $redirect == 'return 503;' ]]; then
  echo 'ACME ready. Update DNS, then run VPS_IP=... bash vps.sh --https'
else
  curl -fsS --retry 4 --retry-connrefused --resolve "$domain:443:127.0.0.1" "https://$domain/api/health/" | grep '"ok":true'
fi
