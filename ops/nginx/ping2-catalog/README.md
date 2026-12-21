# 影片列表抓取限速

配置属于 `www.ping2.my` 的 Nginx 和同机的私有 Next.js 渲染接口。MacCMS 主题发布包单独维护。

| 文件 | Nginx 加载位置 |
| --- | --- |
| `ping2-video-crawler-zones.conf` | HTTP 配置 `/www/server/panel/vhost/nginx/03-ping2-video-crawler-zones.conf` |
| `ping2-video-crawler-limit.conf` | 在 `www.ping2.my` 的 HTTPS server 中、`react-spa.conf` 之前 include |
| `ping2-browser-fallback.conf` | 在同一 HTTPS server 中、限速规则之后 include |
| `ping2-ssr-list-query.conf` | HTTP 配置 `/www/server/panel/vhost/nginx/04-ping2-ssr-list-query.conf` |

自标识爬虫对 `/videos` 的非空频道、年份、地区、题材、语言或字母筛选共用每分钟 2 次的额度，允许连续 2 次，同时最多处理 2 个请求。超额返回 429。普通浏览器、单独翻页或排序均使用空限速键。

内部渲染接口通过 `/www/wwwroot/squaredMediaOnline/shared/cinema-fastcgi.conf` 的 `fastcgi_param QUERY_STRING $pfv_ssr_content_query;` 接入列表规则。私有端口 3102 上的爬虫片库筛选请求将 `include_facets=1` 改为 `0`。浏览器端回退请求只有同时满足爬虫标识、同源筛选页 Referer、同源 fetch、片库列表动作和非空筛选时，才应用相同规则。PHP 继续应用相同的影片筛选、排序和分页条件。

在能运行 Nginx 的机器上用 `bash test-nginx.sh` 、`bash test-ssr-mapping.sh` 和 `bash test-browser-fallback.sh` 验证规则。可通过 `NGINX_BIN`、`PHP_CGI_BIN` 指定 Nginx 和 PHP-CGI 二进制。测试使用独立的 Unix socket。更新生产配置时先验证 `nginx -t`，再平滑重载。回滚时先恢复依赖映射的 FastCGI 与站点配置，再移除 HTTP 映射。
