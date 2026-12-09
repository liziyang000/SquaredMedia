#!/usr/bin/env bash
set -eu
base=$(cd "$(dirname "$0")" && pwd)
bin=${NGINX_BIN:-/www/server/nginx/sbin/nginx}
zones=${1:-$base/ping2-video-crawler-zones.conf}
d=$(mktemp -d /tmp/pfv-ssr.XXXXXX)
finish() {
    if test -f "$d/nginx.pid"; then "$bin" -p "$d/" -c "$d/config" -s quit; fi
    rm -rf "$d"
}
trap finish EXIT
mkdir -p "$d/logs" "$d/html/index.php/pingfangapi"
touch "$d/html/index.php/pingfangapi/index" "$d/html/img.php"
chmod 755 "$d"
: > "$d/lua-runtime.conf"
if [ -f /www/server/nginx/conf/nginx.conf ]; then
    awk '$1=="lua_package_path" || $1=="lua_package_cpath"' /www/server/nginx/conf/nginx.conf > "$d/lua-runtime.conf"
fi
# Simulate both original server ports in an isolated Unix-socket listener.
sed 's/\$server_port:/\$http_x_fixture_port:/' "$base/ping2-ssr-list-query.conf" > "$d/maps"
cat > "$d/config" <<CONF
worker_processes 1;
pid $d/nginx.pid;
error_log $d/error.log;
events { worker_connections 48; }
http {
    access_log off;
    include $d/lua-runtime.conf;
    include $zones;
    include $d/maps;
    server {
        listen unix:$d/check.sock;
        root $d/html;
        add_header X-Effective-Query "\$pfv_ssr_content_query" always;
    }
}
CONF
"$bin" -p "$d/" -c "$d/config" -t
"$bin" -p "$d/" -c "$d/config"
baseq='action=content&compact=1&scope=library'
route='/index.php/pingfangapi/index'
check() {
    label=$1 ua=$2 qs=$3 expected=$4 port=${5:-3102} path=${6:-$route} method=${7:-GET}
    actual=$(curl -D - -o /dev/null --noproxy '*' --unix-socket "$d/check.sock" -sS -X "$method" -H "X-Fixture-Port: $port" -A "$ua" "http://localhost$path?$qs" | sed -n 's/^X-Effective-Query: //p' | tr -d '\r')
    test "$actual" = "$expected" || { echo "FAIL $label $actual" >&2; exit 1; }
    echo "ok $label"
}
for dim in year type_id class area lang letter; do
    check "$dim" 'sample crawler' "$baseq&$dim=A&include_facets=1" "$baseq&$dim=A&include_facets=0"
done
fq="$baseq&lang=zh&include_facets=1"
check normal Mozilla/5.0 "$fq" "$fq"
check public 'sample crawler' "$fq" "$fq" 443
check otherpath 'sample crawler' "$fq" "$fq" 3102 /img.php
check post 'sample crawler' "$fq" "$fq" 3102 "$route" POST
check nofilter 'sample crawler' "$baseq&year=&page=2&include_facets=1" "$baseq&year=&page=2&include_facets=1"
check omit 'sample crawler' "$baseq&year=2026" "$baseq&year=2026"
check different_scope 'sample crawler' 'action=content&compact=1&scope=yearly&year=2026&include_facets=1' 'action=content&compact=1&scope=yearly&year=2026&include_facets=1'
check argument_order 'sample crawler' "include_facets=1&$baseq&lang=zh" "include_facets=0&$baseq&lang=zh"
check encoding 'sample crawler' "$baseq&include_facets=1&lang=%E4%B8%AD" "$baseq&include_facets=0&lang=%E4%B8%AD"
