#!/usr/bin/env bash
set -eu
src=$(cd "$(dirname "$0")" && pwd)
nginx_bin=${NGINX_BIN:-/www/server/nginx/sbin/nginx}
testdir=$(mktemp -d /tmp/pfv-nginx.XXXXXX)
finish() {
  if [ -s "$testdir/nginx.pid" ]; then
    "$nginx_bin" -p "$testdir/" -c "$testdir/test.conf" -s quit
  fi
  rm -rf "$testdir"
}
trap finish EXIT
chmod 755 "$testdir"
mkdir "$testdir/html" "$testdir/logs"
printf 'ok\n' > "$testdir/html/videos"
printf 'ok\n' > "$testdir/html/other"
touch "$testdir/lua-runtime.conf"
if [ -r /www/server/nginx/conf/nginx.conf ]; then
  awk '$1 == "lua_package_path" || $1 == "lua_package_cpath"' /www/server/nginx/conf/nginx.conf > "$testdir/lua-runtime.conf"
fi
cat > "$testdir/test.conf" <<EOF
worker_processes 1;
pid $testdir/nginx.pid;
error_log $testdir/error.log;
events { worker_connections 64; }
http {
    access_log off;
    include $testdir/lua-runtime.conf;
    include $src/ping2-video-crawler-zones.conf;
    server {
        listen unix:$testdir/test.sock;
        root $testdir/html;
        include $src/ping2-video-crawler-limit.conf;
    }
}
EOF
"$nginx_bin" -p "$testdir/" -c "$testdir/test.conf" -t
"$nginx_bin" -p "$testdir/" -c "$testdir/test.conf"
check() {
    ua=$1
    url=$2
    expected=$3
    actual=$(curl --noproxy '*' --unix-socket "$testdir/test.sock" -sS -o /dev/null -w '%{http_code}' -A "$ua" "http://localhost$url")
    if [ "$actual" != "$expected" ]; then
        echo "FAILED $url $actual (expected $expected)" >&2
        exit 1
    fi
    echo "$ua $url $actual"
}
check 'example-crawler' '/videos?x=1&year=2026' 200
check 'example-crawler' '/videos?class=action' 200
check 'Googlebot/2.1' '/videos?letter=A' 429
check 'ExampleSpider' '/videos/?lang=en' 429
for sample in 1 2 3; do
    check 'Mozilla/5.0' '/videos?year=2026&class=action' 200
done
check 'example-crawler' '/videos?page=2' 200
check 'example-crawler' '/videos?class=&year=' 200
check 'example-crawler' '/videos' 200
check 'example-crawler' '/other?year=2026' 200
