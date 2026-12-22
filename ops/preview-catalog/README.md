# 测试站片库索引

仅在 www.ping2.my 和其回环 SSR 服务启用。两处共用同一套接口参数，分别服务测试站根页面和 /react-sync。共享 MySQL 表、线上插件文件和主站虚拟主机保持原样。

## 发布

1. 在 /www/wwwroot/squaredMediaOnline 下创建独立版本目录。将本目录的配置、分支的 `addons/pingfangapi/service/ContentService.php` 和 `scripts/data/refresh-pingfang-catalog.php` 放入该目录，后者在服务器上命名为 `refresh.php`。目录由 root 管理，仅 `index` 子目录归 www 写入。将 `catalog-react` 链接到此版本。
2. 在测试机安装本目录的 systemd 单元，重载单元配置，先运行 `squaredmedia-catalog-refresh.service`。检查退出状态和 SQLite 文件，再启动 `squaredmedia-catalog.service` 与 `squaredmedia-catalog-refresh.timer`。更新版本时重启专用 PHP 服务，使只读挂载指向新文件。PHP 8.2 需启用 pdo_sqlite。保留原 PHP 会话路径。
3. 在 Nginx 的 http 上下文引入 `catalog-map.conf` 一次。仅将测试站 `/index.php` 路由及 3102 回环接口的 `fastcgi_pass` 改为 `fastcgi_pass $pfv_test_catalog_backend;`。保留现有访问控制、真实来源、请求参数和爬虫限流规则。先备份，再执行 nginx -t，通过后平滑加载。
4. 检查公网与 SSR 的 Y、A、电影加年份、最热和评分，核对页码、影片 ID 顺序、总数和四种筛选项。用两个并发请求检查同一冷页，核实普通请求、登录和专题仍走原池。

## 数据边界和恢复

索引只包含上下架状态、分类、筛选字段、排序键和 ID。每 10 分钟低优先级分批读取，每批 1500 行，单次查询限时 2.5 秒。完成后原子替换，失败保留上次快照。不是跨批次的事务快照。统计和排序存在刷新延迟。组装新页面时，按权限和当前筛选条件从原库回查该页 ID，已下架的卡片会被排除，此时本页可能不足 24 条。整页缓存按权限、请求和索引代次隔离，沿用服务端配置的缓存时间。

通过 `systemctl status squaredmedia-catalog-refresh.service`、定时器和文件时间监控刷新。超过 30 分钟没有成功更新时回退原库，慢查询风险随之恢复。回滚先恢复测试站两处 Nginx 配置及原映射，校验并加载，确认流量恢复后停用独立 PHP 服务和刷新定时器。无需回滚数据库。
