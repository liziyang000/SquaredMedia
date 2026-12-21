# 首次片名搜索

此补丁适用于已安装三字段搜索优化的 MacCMS 核心。原始 `application/common/model/VodSearch.php` 的 SHA-256 为 `7dfca41b832ae6e75c4c495b558e8b6a0f7d7c6ea3428b73fc3a7b98f9a746d6`。代码有漂移时应在当前版本上重新核对匹配规则。

`<前缀>vod_title_lookup` 保存影片 ID、原始片名、拼音和别名。它使用与线上影片表相同的 MyISAM 引擎和 `utf8mb3_general_ci` 排序规则。未命中的普通关键词在这张窄表里分别匹配三个字段，再按 ID 回到主表检查上架、回收站状态，并按原顺序返回。短英文、显式通配符和自定义搜索字段沿用其原有分支；ID 缓存的键和更新逻辑沿用现网设置。

## 安装与核验

在站点根目录运行脚本，以便复用当前站点的数据库配置。安装只支持脚本已经核对的源表字段类型、排序规则与引擎。

1. 备份当前模型并记录文件摘要、权限和属主。在副本中应用 `title-lookup.patch` 并运行 `php -l`。
2. 运行 `php /path/to/lookup.php fixture` 检查触发器同步，再用 `php /path/to/verify-model.php /path/to/original.php /path/to/candidate.php application/database.php` 对照两个模型的有序匹配结果。
3. 在空闲窗口运行 `php /path/to/lookup.php install`。脚本先安装新增、修改和删除触发器，再按主键分批填充搜索表，双向核对影片 ID 与三个文本字段的字节值。源表读请求持续占用元数据锁时，等待其结束再试。
4. 全量检验和真实关键词对照通过后，按原权限和属主原子替换模型。从正常前台入口对同一个无缓存片名连续搜索两次，确认两次均返回正确影片。常规核对可运行 `php /path/to/lookup.php verify`。

## 数据恢复与回退

站点备份应一起保存影片主表、搜索表和三个触发器。单独替换主表或恢复不同时点的数据后，先恢复旧读路径，再重建并核对搜索表。MySQL 的 `TRUNCATE` 不逐行触发删除，旧 ID 会被查询的主表关联过滤；重用 ID 的新影片会覆盖该行。在重装片库后重新构建可移除多余的旧行。

回退时先原子恢复已备份的模型，并确认 PHP-FPM 已读取旧代码。随后可从站点根目录运行 `php /path/to/lookup.php remove-inactive`；该命令在新读路径仍然生效时拒绝删除。回退无需清空关键词、整页或会话缓存。
