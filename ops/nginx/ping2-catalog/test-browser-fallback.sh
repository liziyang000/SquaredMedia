#!/usr/bin/env bash
set -eu
src=$(cd "$(dirname "$0")" && pwd)
bin=${NGINX_BIN:-/www/server/nginx/sbin/nginx}
cgi=${PHP_CGI_BIN:-/www/server/php/82/bin/php-cgi}
zones=${1:-$src/ping2-video-crawler-zones.conf}
d=$(mktemp -d /tmp/pfv-fcgi.XXXXXX)
cpid=''
finish() {
  if test -s "$d/nginx.pid"; then "$bin" -p "$d/" -c "$d/nginx.conf" -s quit; fi
  if test -n "$cpid"; then kill "$cpid" 2>/dev/null || :; wait "$cpid" 2>/dev/null || :; fi
  rm -rf "$d"
}
trap finish EXIT
chmod 755 "$d"
mkdir "$d/logs"
printf '%s\n' '<?php echo $_SERVER["QUERY_STRING"];' > "$d/show.php"
: > "$d/lua.conf"
if test -f /www/server/nginx/conf/nginx.conf; then
    awk '$1=="lua_package_path" || $1=="lua_package_cpath"' /www/server/nginx/conf/nginx.conf > "$d/lua.conf"
fi
sed 's/\$server_port:/\$http_x_fixture_port:/' "$src/ping2-ssr-list-query.conf" > "$d/maps"
cat > "$d/nginx.conf" <<NGINX
worker_processes 1;
pid $d/nginx.pid;
error_log $d/error.log;
events { worker_connections 48; }
http {
    access_log off;
    include $d/lua.conf;
    include $zones;
    include $d/maps;
    server {
        listen unix:$d/front.sock;
        include $src/ping2-browser-fallback.conf;
        location / {
            fastcgi_param REDIRECT_STATUS 200;
            fastcgi_param SCRIPT_FILENAME $d/show.php;
            fastcgi_param REQUEST_METHOD \$request_method;
            fastcgi_param QUERY_STRING \$query_string;
            fastcgi_pass unix:$d/cgi.sock;
        }
    }
}
NGINX
"$bin" -p "$d/" -c "$d/nginx.conf" -t
"$cgi" -n -b "$d/cgi.sock" > "$d/cgi.log" 2>&1 &
cpid=$!
for _ in {1..30}; do test ! -S "$d/cgi.sock" || break; sleep .1; done
test -S "$d/cgi.sock" || { cat "$d/cgi.log" >&2; exit 1; }
chmod 666 "$d/cgi.sock"
"$bin" -p "$d/" -c "$d/nginx.conf"
q='action=content&year=2021&sort=latest&page=1&page_size=24&scope=library&compact=1&include_facets=1'
ref='https://www.ping2.my/videos?year=2021'
path='/index.php/pingfangapi/index'
check() {
    label=$1 ua=$2 qs=$3 expected=$4 referer=$5 site=${6:-same-origin} dest=${7:-empty} host=${8:-www.ping2.my} route=${9:-$path} method=${10:-GET}
    got=$(curl -fsS --max-time 4 --noproxy '*' --unix-socket "$d/front.sock" -X "$method" -A "$ua" -H "Host: $host" -H 'X-Fixture-Port: 443' -H "Referer: $referer" -H "Sec-Fetch-Site: $site" -H "Sec-Fetch-Dest: $dest" "http://localhost$route?$qs")
    test "$got" = "$expected" || { echo "FAIL $label expected=$expected got=$got" >&2; exit 1; }
    echo "ok $label"
}
check actual-crawler 'test crawler' "$q" "${q%1}0" "$ref"
check browser 'Mozilla/5.0' "$q" "$q" "$ref"
check direct 'test crawler' "$q" "$q" ''
check other-doc 'test crawler' "$q" "$q" 'https://www.ping2.my/?year=2021'
check foreign-doc 'test crawler' "$q" "$q" 'https://www.ping2.my.example.org/videos?year=2021'
check plain-doc 'test crawler' "$q" "$q" 'https://www.ping2.my/videos?page=2'
check cross-origin 'test crawler' "$q" "$q" "$ref" cross-site
check navigation 'test crawler' "$q" "$q" "$ref" same-origin document
check other-host 'test crawler' "$q" "$q" "$ref" same-origin empty staging.local
check other-api 'test crawler' "$q" "$q" "$ref" same-origin empty www.ping2.my /index.php/other
check post 'test crawler' "$q" "$q" "$ref" same-origin empty www.ping2.my "$path" POST
check no-filter 'test crawler' "${q/year=2021/year=}" "${q/year=2021/year=}" "$ref"
check explicit-zero 'test crawler' "${q%1}0" "${q%1}0" "$ref"
check other-scope 'test crawler' "${q/library/other}" "${q/library/other}" "$ref"
check other-action 'test crawler' "${q/action=content/action=other}" "${q/action=content/action=other}" "$ref"
check other-compact 'test crawler' "${q/compact=1/compact=0}" "${q/compact=1/compact=0}" "$ref"
