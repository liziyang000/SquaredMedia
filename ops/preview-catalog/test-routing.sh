#!/usr/bin/env bash
set -euo pipefail
base=$(cd "$(dirname "$0")" && pwd)
config=${1:-$base/catalog-map.conf}
nginx=${NGINX_BIN:-/www/server/nginx/sbin/nginx}
d=$(mktemp -d /tmp/pfv-catalog-map.XXXXXXXX)
finish() {
    if test -s "$d/nginx.pid"; then "$nginx" -p "$d/" -c "$d/nginx.conf" -s quit; fi
    rm -rf -- "$d"
}
trap finish EXIT
mkdir "$d/logs" "$d/html"
chmod 755 "$d"
echo fixture > "$d/html/index.php"
: > "$d/lua.conf"
if test -f /www/server/nginx/conf/nginx.conf; then
    awk '$1=="lua_package_path" || $1=="lua_package_cpath"' /www/server/nginx/conf/nginx.conf > "$d/lua.conf"
fi
cat >"$d/nginx.conf" <<CONF
pid $d/nginx.pid;
error_log $d/error.log;
events { worker_connections 32; }
http {
    access_log off;
    include $d/lua.conf;
    include $config;
    server {
        listen unix:$d/check.sock;
        root $d/html;
        add_header X-Effective-URI \$uri always;
        add_header X-Backend \$pfv_test_catalog_backend always;
        location ~ ^/index[.]php/ {
            fastcgi_split_path_info ^(.+?[.]php)(/.*)$;
            set \$index_script_name \$fastcgi_script_name;
            try_files \$index_script_name =404;
        }
    }
}
CONF
"$nginx" -p "$d/" -c "$d/nginx.conf" -t
"$nginx" -p "$d/" -c "$d/nginx.conf"
check() {
    local expected=$1 path=$2 headers
    headers=$(curl -sS -X "${3:-GET}" -D - -o /dev/null --noproxy '*' --unix-socket "$d/check.sock" "http://localhost$path" | tr -d '\r')
    grep -Fxq 'X-Effective-URI: /index.php' <<< "$headers"
    grep -Fxq "X-Backend: $expected" <<< "$headers" || { echo "Wrong backend for $path" >&2; exit 1; }
}
route='/index.php/pingfangapi/index'
args='action=content&scope=library&compact=1'
new=unix:/run/squaredmedia-catalog/php.sock
normal=unix:/tmp/php-cgi-82.sock
check "$new" "$route?$args&letter=Y"
check "$new" "$route?sort=score&compact=1&scope=library&action=content"
check "$normal" "$route?$args" POST
check "$normal" "$route?action=session"
check "$normal" "$route?action=content&scope=yearly&compact=1"
check "$normal" "$route?action=content&scope=library"
check "$normal" "/index.php/other?$args"
echo 'Catalog routing after try_files passed.'
