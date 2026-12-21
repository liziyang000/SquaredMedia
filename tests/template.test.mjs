import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Script } from "node:vm";

const root = process.cwd();
const themeRoot = path.join(root, "template", "pingfangvideo");
const addonRoot = path.join(root, "addons", "pingfangdevice");
const apiAddonRoot = path.join(root, "addons", "pingfangapi");
const vodopsAddonRoot = path.join(root, "addons", "vodops");
const fullLetterFilter = "A,B,C,D,E,F,G,H,I,J,K,L,M,N,O,P,Q,R,S,T,U,V,W,X,Y,Z,0~9";
const nonAdultVodTypeScope = "42,47,48,57,111";
const baseStyleVersionPlaceholder = "__PINGFANG_BASE_STYLE_VERSION__";
const styleVersionPlaceholder = "__PINGFANG_STYLE_VERSION__";
const themeFoundationVersionPlaceholder = "__PINGFANG_THEME_FOUNDATION_VERSION__";
const themesVersionPlaceholder = "__PINGFANG_THEMES_VERSION__";
const gamesStyleVersionPlaceholder = "__PINGFANG_GAMES_STYLE_VERSION__";
const responsiveStyleVersionPlaceholder = "__PINGFANG_RESPONSIVE_STYLE_VERSION__";
const appVersionPlaceholder = "__PINGFANG_APP_VERSION__";
const promptVersionPlaceholder = "__PINGFANG_PROMPT_VERSION__";
const gameVersionPlaceholder = "__PINGFANG_GAME_VERSION__";
const blockrainVersionPlaceholder = "__PINGFANG_BLOCKRAIN_VERSION__";
const bambooCicadaVersionPlaceholder = "__PINGFANG_BAMBOO_CICADA_VERSION__";
const multiplayerVersionPlaceholder = "__PINGFANG_MULTIPLAYER_VERSION__";
const qixiVersionPlaceholder = "__PINGFANG_QIXI_VERSION__";
const qixiStyleVersionPlaceholder = "__PINGFANG_QIXI_STYLE_VERSION__";

const requiredFiles = [
  "info.ini",
  "css/base.css",
  "css/style.css",
  "css/ink-wash.css",
  "css/themes-foundation.css",
  "css/themes.css",
  "css/games.css",
  "css/responsive.css",
  "css/qixi-bouquet.css",
  "images/brand/favicon.ico",
  "images/brand/favicon.png",
  "images/brand/ios_fav.png",
  "images/dunhuang/caisson-frame.svg",
  "images/dunhuang/caisson-frame-mobile.svg",
  "images/dunhuang/channel-vault.svg",
  "images/dunhuang/emblem.svg",
  "images/dunhuang/pearl-band.svg",
  "images/dunhuang/rosette-divider.svg",
  "images/dunhuang/scrolling-vine-band.svg",
  "images/dunhuang/wave-cloud-corner.svg",
  "images/pixel/pixel-border.svg",
  "images/pixel/frog-emblem.svg",
  "images/pixel/icon-close.svg",
  "images/pixel/icon-enter.svg",
  "images/pixel/icon-eye.svg",
  "images/pixel/icon-lock.svg",
  "images/pixel/icon-play.svg",
  "images/pixel/icon-refresh.svg",
  "images/pixel/icon-search.svg",
  "images/pixel/icon-shield.svg",
  "images/pixel/icon-user.svg",
  "images/pixel/pixel-grid.svg",
  "images/site-logo.png",
  "css/fonts/FUSION-PIXEL-OFL-1.1.txt",
  "css/fonts/fusion-pixel-12px-proportional-zh-hans.woff2",
  "games/2048/LICENSE.txt",
  "games/2048/js/application.js",
  "games/2048/js/game_manager.js",
  "games/2048/js/grid.js",
  "games/2048/js/html_actuator.js",
  "games/2048/js/keyboard_input_manager.js",
  "games/2048/js/local_storage_manager.js",
  "games/2048/js/tile.js",
  "games/blockrain/Copyright",
  "games/blockrain/LICENSE.txt",
  "games/blockrain/blockrain.jquery.min.js",
  "games/blockrain/jquery-1.11.1.min.js",
  "games/bamboo-cicada.js",
  "games/README.md",
  "games/init.js",
  "js/gsap.min.js",
  "js/canvas-confetti.min.js",
  "js/CANVAS-CONFETTI-ISC.txt",
  "js/two.min.js",
  "js/TWO-MIT.txt",
  "js/app.js",
  "js/multiplayer-games.js",
  "js/qixi-particle-rose.js",
  "js/qixi-particle-bouquet.js",
  "js/third-party/three/three.module.min.js",
  "js/third-party/three/three.core.min.js",
  "js/third-party/three/GLTFLoader.js",
  "js/third-party/three/MeshSurfaceSampler.js",
  "js/third-party/three/BufferGeometryUtils.js",
  "js/third-party/three/LICENSE.txt",
  "images/qixi/qixi-bouquet.glb",
  "images/qixi/LICENSE.md",
  "player/preload.html",
  "player/buffering.html",
  "player/prompt.css",
  "html/public/include.html",
  "html/public/head.html",
  "html/public/foot.html",
  "html/public/paging.html",
  "html/public/jump.html",
  "html/public/msg.html",
  "html/public/verify.html",
  "html/public/digg.html",
  "html/public/score.html",
  "html/public/star.html",
  "html/public/vod_card.html",
  "html/public/vod_filter_common.html",
  "html/public/vod_grid_results.html",
  "html/comment/index.html",
  "html/comment/ajax.html",
  "html/gbook/index.html",
  "html/book/index.html",
  "html/book/report.html",
  "html/index/index.html",
  "html/label/categories.html",
  "html/label/comics.html",
  "html/label/game-2048.html",
  "html/label/game-blockrain.html",
  "html/label/game-bamboo-cicada.html",
  "html/label/game-drawguess.html",
  "html/label/game-gomoku.html",
  "html/label/games.html",
  "html/label/history.html",
  "html/label/hot.html",
  "html/label/qixi.html",
  "html/label/videos.html",
  "html/pingfangdevice/index.html",
  "html/topic/index.html",
  "html/topic/detail.html",
  "html/art/index.html",
  "html/art/confirm.html",
  "html/art/detail.html",
  "html/art/detail_pwd.html",
  "html/art/rss.html",
  "html/art/search.html",
  "html/art/type.html",
  "html/art/show.html",
  "html/map/rss.html",
  "html/map/baidu.html",
  "html/map/google.html",
  "html/rss/rss.html",
  "html/rss/baidu.html",
  "html/rss/google.html",
  "html/vod/type.html",
  "html/vod/show.html",
  "html/vod/search.html",
  "html/vod/detail.html",
  "html/vod/confirm.html",
  "html/vod/detail_pwd.html",
  "html/vod/play.html",
  "html/vod/player.html",
  "html/vod/player_pwd.html",
  "html/vod/down.html",
  "html/vod/downer_pwd.html",
  "html/vod/copyright.html",
  "html/vod/plot.html",
  "html/vod/rss.html",
  "html/plot/uindex.html",
  "html/plot/udetail.html",
  "html/actor/index.html",
  "html/actor/detail.html",
  "html/actor/search.html",
  "html/actor/show.html",
  "html/actor/type.html",
  "html/role/index.html",
  "html/role/detail.html",
  "html/role/show.html",
  "html/website/index.html",
  "html/website/detail.html",
  "html/website/search.html",
  "html/website/show.html",
  "html/website/type.html",
  "html/user/head.html",
  "html/user/foot.html",
  "html/user/include.html",
  "html/user/favs.html",
  "html/user/index.html",
  "html/user/login.html",
  "html/user/plays.html",
  "html/user/reg.html",
  "html/user/findpass.html"
];

const requiredRootFiles = [
  ".prettierignore",
  "docker-compose.yml",
  "eslint.config.js",
  "docker/php/Dockerfile",
  "docker/php/php.ini",
  "ops/security/gptbot-ip-rules.json",
  "README.md",
  "package-lock.json",
  "prettier.config.js",
  "stylelint.config.js",
  ".github/workflows/ci.yml",
  "addons/pingfangdevice/Pingfangdevice.php",
  "addons/pingfangdevice/application/index/controller/Pingfangdevice.php",
  "addons/pingfangdevice/config.php",
  "addons/pingfangdevice/controller/DeviceActions.php",
  "addons/pingfangdevice/controller/Index.php",
  "addons/pingfangdevice/info.ini",
  "addons/pingfangdevice/install.sql",
  "addons/pingfangdevice/service/DeviceSession.php",
  "addons/pingfangdevice/service/GameAccessTicket.php",
  "addons/pingfangdevice/service/VodFilterOptions.php",
  "addons/pingfangdevice/view/index/index.html",
  "addons/pingfangapi/Pingfangapi.php",
  "addons/pingfangapi/application/index/controller/Pingfangapi.php",
  "addons/pingfangapi/config.php",
  "addons/pingfangapi/info.ini",
  "addons/pingfangapi/service/AccountService.php",
  "addons/pingfangapi/service/ApiException.php",
  "addons/pingfangapi/service/ApiRequest.php",
  "addons/pingfangapi/service/ContentService.php",
  "apps/web/.env.example",
  "apps/web/next.config.ts",
  "apps/web/src/app/healthz/route.ts",
  "ops/nginx/www.ping2.my.conf",
  "ops/systemd/squaredmedia-next.service",
  "preview/data.json",
  "scripts/deploy-next-web.sh",
  "addons/vodops/Vodops.php",
  "addons/vodops/application/admin/controller/Douban.php",
  "addons/vodops/application/admin/controller/Vodops.php",
  "addons/vodops/application/admin/view_new/vodops/index.html",
  "addons/vodops/backend/DoubanController.php",
  "addons/vodops/bin/vodops-worker.php",
  "addons/vodops/config.php",
  "addons/vodops/info.ini",
  "addons/vodops/install.sql",
  "addons/vodops/service/DoubanAiReviewer.php",
  "addons/vodops/service/DoubanData.php",
  "addons/vodops/service/DoubanGateway.php",
  "addons/vodops/service/DoubanMatcher.php",
  "addons/vodops/service/VodLibrary.php",
  "addons/vodops/service/VodQualityAnalyzer.php",
  "addons/vodops/service/VodQualityRepair.php",
  "addons/vodops/service/VodQualityScanner.php",
  "addons/vodops/view/index/index.html",
  "addons/vodops/view/videos/index.html",
  "preview/data.json",
  "preview/qixi.html",
  "scripts/verify/lint-template.mjs",
  "scripts/deploy/deploy-ping2.env",
  "scripts/deploy-pingfangapi.sh",
  "scripts/deploy/deploy-theme.sh",
  "scripts/next-artifact-cache.mjs",
  "scripts/release-input-fingerprint.mjs",
  "scripts/deploy/rollback-theme.sh",
  "scripts/build/package-player.mjs",
  "scripts/build/package-game-server.mjs",
  "scripts/rollback-next-web.sh",
  "scripts/build/package-theme.mjs",
  "scripts/verify/verify-compat.mjs",
  "scripts/verify/verify-preview.mjs",
  "scripts/verify/verify-player-release.mjs",
  "scripts/verify/verify-game-server-release.mjs",
  "scripts/verify/verify-release.mjs",
  "server/index.php",
  "server/lib/data.php",
  "server/lib/render.php",
  "services/game-server/index.mjs",
  "services/game-server/package.json",
  "services/game-server/src/game-service.mjs",
  "services/game-server/src/server.mjs",
  "services/game-server/src/ticket.mjs"
];

for (const file of requiredRootFiles) {
  assert.ok(existsSync(path.join(root, file)), `${file} should exist`);
}
assert.ok(
  !existsSync(path.join(addonRoot, "bridge/Pingfangdevice.php")),
  "The frontend compatibility controller should use the standard addon application payload"
);
assert.ok(!existsSync(path.join(root, "addons", "douban")), "Douban should be absorbed into the single vodops addon");

for (const file of requiredFiles) {
  assert.ok(existsSync(path.join(themeRoot, file)), `${file} should exist`);
}

function readThemeFile(file) {
  return readFileSync(path.join(themeRoot, file), "utf8");
}

function readAddonFile(file) {
  return readFileSync(path.join(addonRoot, file), "utf8");
}

function readApiAddonFile(file) {
  return readFileSync(path.join(apiAddonRoot, file), "utf8");
}

for (const file of requiredFiles.filter((file) => file.startsWith("html/"))) {
  const content = readThemeFile(file);
  assert.doesNotMatch(content, /\bskip-link\b/, `${file} should not render a skip link`);
  assert.doesNotMatch(content, /\buser-compat-note\b/, `${file} should not render user compatibility notes`);
}

function extractAnchorTexts(markup) {
  return [...markup.matchAll(/<a\b(?:[^">]|"[^"]*")*>([^<]*)<\/a>/g)].map((match) => match[1]);
}

function extractCssRule(css, selector) {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return css.match(new RegExp(`${escapedSelector}\\s*\\{[^}]*\\}`))?.[0] || "";
}

const info = readThemeFile("info.ini");
assert.match(info, /name\s*=\s*PingFang Video/i);
assert.match(info, /adsdir\s*=\s*ads/i);

const dockerfile = readFileSync(path.join(root, "docker/php/Dockerfile"), "utf8");
assert.match(dockerfile, /FROM php:8\.4-apache/);
assert.match(dockerfile, /pdo_mysql/);
assert.match(dockerfile, /php\.ini/);

const phpIni = readFileSync(path.join(root, "docker/php/php.ini"), "utf8");
assert.match(phpIni, /expose_php\s*=\s*Off/);
assert.match(phpIni, /display_errors\s*=\s*Off/);
assert.match(phpIni, /opcache\.enable\s*=\s*1/);

const compose = readFileSync(path.join(root, "docker-compose.yml"), "utf8");
assert.match(compose, /php84/);
assert.match(compose, /template\/pingfangvideo/);
assert.match(compose, /PINGFANG_PREVIEW_DATA: \/var\/www\/html\/preview\/data\.json/);
assert.match(compose, /healthcheck:/);

const previewDataLoader = readFileSync(path.join(root, "server/lib/data.php"), "utf8");
assert.match(previewDataLoader, /getenv\('PINGFANG_PREVIEW_DATA'\)/);
assert.match(previewDataLoader, /dirname\(__DIR__, 2\) \. '\/preview\/data\.json'/);

const readme = readFileSync(path.join(root, "README.md"), "utf8");
assert.match(readme, /PHP 8\.4/);
assert.match(readme, /npm run lint/);
assert.match(readme, /npm run lint:template/);
assert.match(readme, /npm run package/);
assert.match(readme, /npm run verify:release/);
assert.match(readme, /npm run deploy/);
assert.match(readme, /npm run rollback/);
assert.match(readme, /DEPLOY_HOST/);
assert.match(readme, /DEPLOY_PATH/);
assert.match(readme, /DEPLOY_CLEAR_CACHE/);
assert.match(readme, /npm run deploy:api -- --check/);
assert.match(readme, /npm run deploy:api -- --backend/);
assert.match(readme, /scripts\/deploy\/deploy-ping2\.env/);
assert.match(readme, /ROLLBACK_BACKUP/);
assert.match(readme, /GitHub Actions/);
assert.match(readme, /登录设备管理/);
assert.match(readme, /pingfangdevice/);
assert.match(readme, /最多 3 台/);
assert.match(readme, /server\/index\.php/);
assert.match(readme, /MacCMS/);
assert.match(readme, /\/template\/pingfangvideo\/player\/preload\.html/);
assert.match(readme, /\/template\/pingfangvideo\/player\/buffering\.html/);

const include = readThemeFile("html/public/include.html");
assert.match(include, /<link rel="icon" href="\{\$maccms\.path_tpl\}images\/brand\/favicon\.ico">/);
assert.match(include, /<link rel="icon" type="image\/png" sizes="64x64" href="\{\$maccms\.path_tpl\}images\/brand\/favicon\.png">/);
assert.match(include, /<link rel="apple-touch-icon" sizes="512x512" href="\{\$maccms\.path_tpl\}images\/brand\/ios_fav\.png">/);
assert.match(include, /<meta name="theme-color" content="#070913">/);
assert.match(include, /\{\$maccms\.path\}static\/js\/jquery\.js/);
assert.match(include, /\{\$maccms\.path\}static\/js\/home\.js/);
assert.match(include, /css\/style\.css\?v=/);
assert.match(include, /"path":"\{:\s*rtrim\(\$maccms\['path'\], '\/'\)\}"/);
assert.match(include, /"aid":"\{\$maccms\.aid\}"/);
assert.match(include, new RegExp(`css/base\\.css\\?v=${baseStyleVersionPlaceholder}`));
assert.match(include, new RegExp(`css/style\\.css\\?v=${styleVersionPlaceholder}`));
assert.match(include, new RegExp(`css/themes-foundation\\.css\\?v=${themeFoundationVersionPlaceholder}`));
assert.match(include, new RegExp(`css/themes\\.css\\?v=${themesVersionPlaceholder}`));
assert.match(include, new RegExp(`css/games\\.css\\?v=${gamesStyleVersionPlaceholder}`));
assert.match(include, new RegExp(`css/responsive\\.css\\?v=${responsiveStyleVersionPlaceholder}`));
assert.match(include, /data-theme-foundation-stylesheet/);
assert.match(include, /data-theme-stylesheet/);
assert.match(include, /\{if condition="isset\(\$pingfang_page_style\) and \$pingfang_page_style eq 'games'"\}/);
assert.match(include, /foundationTheme = theme === "blue-pink-purple" \|\| theme === "poster-magazine"/);
assert.match(include, /stylesheet\.setAttribute\("rel", "stylesheet"\)/);
assert.ok(
  include.indexOf("base.css") < include.indexOf("themes-foundation.css") &&
    include.indexOf("themes-foundation.css") < include.indexOf("style.css") &&
    include.indexOf("style.css") < include.indexOf("themes.css") &&
    include.indexOf("themes.css") < include.indexOf("games.css") &&
    include.indexOf("games.css") < include.indexOf("responsive.css"),
  "Theme, base, game, and responsive stylesheets must keep their cascade order",
);
assert.match(include, /window\.localStorage\.getItem\("pingfang_theme"\)/);
assert.match(include, /theme === "poster-magazine"/);
assert.match(include, /theme === "dunhuang-caisson"/);
assert.match(include, /theme === "digital-particles"/);
assert.match(include, /theme === "pixel-frog"/);
assert.match(include, /document\.documentElement\.setAttribute\("data-theme", theme\)/);
assert.doesNotMatch(include, /css\/style\.css\?v=20260626"/);
assert.doesNotMatch(include, /css\/style\.css\?v=20260621/);
assert.doesNotMatch(include, /css\/style\.css\?v=20260615/);
assert.doesNotMatch(include, /css\/style\.css\?v=20260616/);
assert.doesNotMatch(include, /css\/style\.css\?v=20260617/);
assert.doesNotMatch(include, /css\/style\.css\?v=20260618/);
assert.doesNotMatch(include, /css\/style\.css\?v=20260619/);
assert.doesNotMatch(include, /css\/style\.css\?v=20260620/);
assert.doesNotMatch(include, /__ROOT__/);

const headTemplate = readThemeFile("html/public/head.html");
const head = headTemplate.replaceAll('{include file="public/theme_options" /}', readThemeFile("html/public/theme_options.html"));
for (const field of ["title", "keywords", "description"]) {
  assert.ok(head.includes(`{if condition="isset($pingfang_seo_${field})"}`));
  assert.ok(head.includes(`{$pingfang_seo_${field}|htmlspecialchars=ENT_QUOTES,'UTF-8',false}`));
}

function assertRuntimeSeo(page, values) {
  const include = '{include file="public/head" seo_title="" seo_keywords="" seo_description="" /}';
  const includeIndex = page.indexOf(include);
  assert.ok(includeIndex >= 0, "Dynamic pages must not pass request values to the compile-time include");
  for (const [index, field] of ["title", "keywords", "description"].entries()) {
    const assignment = `{assign name="pingfang_seo_${field}" value="${values[index]}" /}`;
    const assignmentIndex = page.indexOf(assignment);
    assert.ok(assignmentIndex >= 0 && assignmentIndex < includeIndex, `${field} must be assigned at runtime before rendering the head`);
  }
}

assert.match(head, /\[seo_title\]/);
assert.match(head, /\[seo_keywords\]/);
assert.match(head, /\[seo_description\]/);
assert.match(head, /class="brand-emblem" aria-hidden="true"/);
assert.match(head, /class="brand-wordmark"><strong>\{\$maccms\.site_name\}<\/strong><small>STREAMING EDITION<\/small>/);
assert.doesNotMatch(head, /class="brand-logo"|site-logo\.png/);
assert.doesNotMatch(head, /brand-mark">PF/);
assert.doesNotMatch(head, /brand-text/);
assert.match(head, /class="theme-switcher" data-theme-switcher/);
assert.match(
  head,
  /<button class="theme-switcher-trigger" type="button" data-theme-switcher-trigger aria-expanded="false" aria-controls="themeSwitcherMenu">主题<\/button>/
);
assert.match(head, /class="theme-switcher-menu" id="themeSwitcherMenu" data-theme-switcher-menu hidden/);
assert.doesNotMatch(head, /aria-haspopup=/);
assert.match(head, /data-theme-option="default" aria-pressed="true"[\s\S]*?<span>液态影院<\/span>/);
assert.match(head, /data-theme-option="blue-pink-purple" aria-pressed="false"[\s\S]*?<span>极光夜幕<\/span>/);
assert.match(head, /data-theme-option="poster-magazine" aria-pressed="false"[\s\S]*?<span>赛博朋克<\/span>/);
assert.match(head, /data-theme-option="dunhuang-caisson" aria-pressed="false"[\s\S]*?<span>敦煌流光<\/span>/);
assert.match(head, /data-theme-option="digital-particles" aria-pressed="false"[\s\S]*?<span>复古终端<\/span>/);
assert.match(head, /data-theme-option="pixel-frog" aria-pressed="false"[\s\S]*?<span>像素蛙<\/span>/);
assert.match(head, /class="mobile-drawer-section mobile-theme-section"/);
assert.match(head, /data-theme-switcher-mobile/);
const desktopNavLinks = head.match(/<nav class="site-nav"[\s\S]*?<\/nav>/)?.[0] || "";
const primaryNav = ["首页", "视频", "专题", "游戏"];
assert.deepEqual(extractAnchorTexts(desktopNavLinks), primaryNav);
assert.match(desktopNavLinks, /<a href="\{\$maccms\.path\}" data-nav-section="home">首页<\/a>/);
assert.match(desktopNavLinks, /<a href="\{:mac_url\('label\/categories'\)\}" data-nav-section="videos">视频<\/a>/);
assert.match(desktopNavLinks, /<a href="\{:mac_url\('label\/games'\)\}" data-nav-section="games">游戏<\/a>/);
assert.doesNotMatch(desktopNavLinks, /qixi|七夕花束/);
assert.doesNotMatch(desktopNavLinks, /nav-video-menu/);
assert.doesNotMatch(desktopNavLinks, /nav-video-panel/);
assert.doesNotMatch(desktopNavLinks, />漫画<\/a>|>文章<\/a>/);
assert.doesNotMatch(desktopNavLinks, />分类<\/a>/);
assert.doesNotMatch(desktopNavLinks, />收藏<\/a>/);
const mobileDrawerLinks = head.match(/<nav class="mobile-drawer-links"[\s\S]*?<\/nav>/)?.[0] || "";
assert.deepEqual(extractAnchorTexts(mobileDrawerLinks), primaryNav);
for (const links of [desktopNavLinks, mobileDrawerLinks]) {
  assert.match(links, /href="\{:mac_url_topic_index\(\['page'=>1\]\)\}" data-nav-section="topics"/);
}
assert.match(mobileDrawerLinks, /data-nav-section="home">首页<\/a>/);
assert.match(mobileDrawerLinks, /data-nav-section="videos">视频<\/a>/);
assert.match(mobileDrawerLinks, /data-nav-section="games">游戏<\/a>/);
assert.doesNotMatch(mobileDrawerLinks, /qixi|七夕花束/);
assert.doesNotMatch(mobileDrawerLinks, />漫画<\/a>|>文章<\/a>/);
assert.match(head, /aria-controls="mobileDrawer"/);
assert.match(head, /class="mobile-search-toggle"[^>]*data-mobile-search-open[^>]*aria-controls="mobileDrawer"/);
assert.match(head, /class="mobile-drawer-backdrop" data-mobile-nav-close hidden/);
assert.match(
  head,
  /<aside class="mobile-drawer" id="mobileDrawer" role="dialog" aria-modal="true" aria-labelledby="mobileDrawerTitle" aria-hidden="true" inert>/
);
assert.match(head, /<strong id="mobileDrawerTitle">分类导航<\/strong>/);
assert.match(head, /class="mobile-drawer-close"[^>]*data-mobile-nav-close/);
assert.match(head, /<form class="mobile-drawer-search" method="get" action="\{:mac_url\('vod\/search'\)\}" role="search">/);
assert.match(head, /<label class="sr-only" for="mobileDrawerSearch">站内搜索<\/label>/);
assert.match(head, /id="mobileDrawerSearch" type="search" name="wd"/);
assert.match(head, /<nav class="mobile-drawer-links" aria-label="移动端快捷导航">/);
assert.doesNotMatch(mobileDrawerLinks, /user\/favs/);
assert.doesNotMatch(mobileDrawerLinks, /user\/plays/);
assert.match(head, /class="mobile-drawer-section mobile-drawer-account"/);
assert.match(head, /<span>账号<\/span>/);
assert.match(head, /class="mobile-drawer-user"/);
assert.match(head, /class="mobile-drawer-login" href="\{:mac_url\('user\/login'\)\}">登录<\/a>/);
assert.match(head, /<a href="\{:mac_url\('user\/index'\)\}">用户中心<\/a>/);
assert.match(head, /<a href="\{:mac_url\('user\/favs'\)\}">我的收藏<\/a>/);
assert.match(head, /class="mobile-drawer-cats"/);
assert.match(head, /\{maccms:type ids="parent" mid="1" order="asc" by="sort" num="100" id="type"\}/);
assert.match(head, /href="\{:mac_url_type\(\$type\)\}">\{\$type\.type_name\}<\/a>/);
assert.match(head, /mac_url\('user\/plays'\)/);
assert.match(head, /mac_url\('user\/favs'\)/);
assert.match(head, /class="user-menu"/);
assert.doesNotMatch(head, /\$user\.user_id/);
assert.equal((head.match(/data-auth-member/g) || []).length, 3);
assert.equal((head.match(/data-auth-guest/g) || []).length, 2);
assert.match(head, /mac_url\('user\/login'\)/);
assert.match(head, /mac_url\('user\/index'\)/);
assert.match(head, /url\('pingfangdevice\/index'\)/);
assert.match(head, /url\('pingfangdevice\/logout'\)/);
assert.equal((head.match(/data-logout-link/g) || []).length, 2);
assert.equal((head.match(/data-logout-redirect="\{:mac_url\('user\/login'\)\}"/g) || []).length, 2);
assert.match(head, /data-avatar-random/);
assert.match(head, /data-avatar-name="用户"/);
assert.match(head, /class="user-avatar-letter"/);
assert.match(head, /class="user-avatar-letter">用<\/span>/);
assert.doesNotMatch(head, /user\.user_portrait/);
assert.match(head, /class="user-dropdown"/);
assert.match(head, />收藏</);
assert.match(head, />播放记录</);
assert.match(head, />登录设备</);
assert.match(head, />退出登录</);
assert.doesNotMatch(head, /class="hot-search-panel"/);
assert.doesNotMatch(head, /热搜榜/);
assert.doesNotMatch(head, /\$maccms\.search_hot/);
assert.doesNotMatch(head, /\{maccms:foreach name=":explode\(',',\$maccms\.search_hot\)" id="vo2"/);
assert.doesNotMatch(head, /mac_url\('vod\/search',\['wd'=>\$vo2\]\)/);
assert.doesNotMatch(head, /class="history-link mac_history" href="javascript:;"/);
assert.match(head, /<label class="sr-only" for="globalSearch">站内搜索<\/label>/);
assert.match(head, /id="globalSearch" type="search" name="wd"[^>]*placeholder="搜索影片、演员或导演…"[^>]*autocomplete="off"/);

const foot = readThemeFile("html/public/foot.html");
assert.doesNotMatch(foot, /class="site-footer"/);
assert.doesNotMatch(foot, /让每一次打开/);
assert.doesNotMatch(foot, /mac_url\('map\/google'\)/);
assert.doesNotMatch(foot, /mac_url\('gbook\/index'\)/);
assert.doesNotMatch(foot, /mac_url\('map\/rss'\)/);
assert.match(foot, /class="mac_timming"/);
assert.doesNotMatch(foot, /js\/gsap\.min\.js/);
assert.match(foot, /js\/app\.js\?v=__PINGFANG_APP_VERSION__" data-pixel-confetti-src="\{\$maccms\.path_tpl\}js\/canvas-confetti\.min\.js\?v=1\.9\.4"/);
assert.doesNotMatch(foot, /<script src="[^\"]*canvas-confetti\.min\.js/);
assert.doesNotMatch(foot, /https?:\/\/[^"']*canvas-confetti/);
assert.match(foot, /data-dunhuang-two-src="\{\$maccms\.path_tpl\}js\/two\.min\.js\?v=0\.8\.24"/);
assert.doesNotMatch(foot, /<script src="[^\"]*two\.min\.js/);
assert.match(readThemeFile("js/TWO-MIT.txt"), /MIT License/);
assert.match(readThemeFile("js/two.min.js"), /0\.8\.24/);
assert.doesNotMatch(foot, /js\/app\.js\?v=20260621/);
assert.match(foot, new RegExp(`js/app\\.js\\?v=${appVersionPlaceholder}`));
assert.doesNotMatch(foot, /js\/app\.js\?v=20260615/);
assert.doesNotMatch(foot, /js\/app\.js\?v=20260616/);
assert.doesNotMatch(foot, /js\/app\.js\?v=20260618/);
assert.doesNotMatch(foot, /js\/app\.js\?v=20260619/);
assert.doesNotMatch(foot, /mac_url\('map\/index'\)/);
assert.doesNotMatch(foot, /mac_url\('rss\/index'\)/);

const gbookPage = readThemeFile("html/gbook/index.html");
assert.match(gbookPage, /seo_title="留言反馈"/);
assert.match(gbookPage, /mac_url\('gbook\/save'\)/);
assert.match(gbookPage, /name="gbook_content"/);
assert.match(gbookPage, /\{include file="public\/foot" \/\}/);

const bookPage = readThemeFile("html/book/index.html");
assert.match(bookPage, /seo_title="留言反馈"/);
assert.match(bookPage, /mac_url\('gbook\/save'\)/);
assert.match(bookPage, /name="gbook_content"/);
assert.match(bookPage, /\{include file="public\/foot" \/\}/);

const bookReportPage = readThemeFile("html/book/report.html");
assert.match(bookReportPage, /seo_title="报错反馈"/);
assert.match(bookReportPage, /mac_url\('gbook\/save'\)/);
assert.match(bookReportPage, /name="gbook_content"/);
assert.match(bookReportPage, /报错反馈/);

const commentIndexPage = readThemeFile("html/comment/index.html");
assert.match(commentIndexPage, /seo_title="评论"/);
assert.match(commentIndexPage, /comment-list/);
assert.match(commentIndexPage, /mac_url\('comment\/save'\)/);
assert.match(commentIndexPage, /name="comment_content"/);

const commentAjaxPage = readThemeFile("html/comment/ajax.html");
assert.match(commentAjaxPage, /comment-list/);
assert.match(commentAjaxPage, /maccms:comment/);
assert.doesNotMatch(commentAjaxPage, /include file="public\/head"/);

const pagingPage = readThemeFile("html/public/paging.html");
assert.match(pagingPage, /data-page-jump/);
assert.match(pagingPage, /data-page-template="\{\$__PAGING__\.page_url\|mac_url_page='__PAGE__'\}"/);
assert.match(pagingPage, /class="page-jump"/);
assert.match(pagingPage, /class="page-jump-input"/);
assert.match(pagingPage, /class="page-jump-submit"/);
assert.match(pagingPage, /type="number"/);
assert.match(pagingPage, /min="1"/);
assert.match(pagingPage, /max="\{\$__PAGING__\.page_total\}"/);
assert.match(pagingPage, />跳转</);

const jumpPage = readThemeFile("html/public/jump.html");
assert.match(jumpPage, /页面将在 <strong>1<\/strong> 秒后自动跳转/);
assert.match(jumpPage, /setTimeout[\s\S]*1000/);
assert.doesNotMatch(jumpPage, /<strong>\{\$wait\}<\/strong>/);
assert.doesNotMatch(jumpPage, /Number\("\{\$wait\}"\) \* 1000/);

const categoriesPage = readThemeFile("html/label/categories.html");
assert.match(categoriesPage, /seo_title="视频分类"/);
assert.match(categoriesPage, /category-index/);
assert.match(categoriesPage, /class="category-tile" href="\{:mac_url_topic_index\(\['page'=>1\]\)\}"/);
assert.doesNotMatch(categoriesPage, /class="category-search"/);
assert.doesNotMatch(categoriesPage, /data-category-search/);
assert.doesNotMatch(categoriesPage, /data-category-search-input/);
assert.doesNotMatch(categoriesPage, /placeholder="搜索分类"/);
assert.doesNotMatch(categoriesPage, /data-category-search-empty/);
assert.doesNotMatch(categoriesPage, /data-category-name="\{\$type\.type_name\}"/);

const comicsPage = readThemeFile("html/label/comics.html");
assert.match(comicsPage, /seo_title="漫画"/);
assert.match(comicsPage, /module-fallback/);
assert.match(comicsPage, /漫画入口维护中/);
assert.match(comicsPage, /mac_url\('vod\/show'\)/);
assert.match(comicsPage, /\{include file="public\/foot" \/\}/);

const qixiPage = readThemeFile("html/label/qixi.html");
assert.match(qixiPage, /seo_title="七夕粒子玫瑰"/);
assert.match(qixiPage, /document\.documentElement\.classList\.add\("qixi-immersive"\)/);
assert.match(qixiPage, /viewport-fit=cover/);
assert.match(qixiPage, /meta\[name="theme-color"\]/);
assert.match(qixiPage, /themeColor\.content = "#100611"/);
assert.match(qixiPage, /class="qixi-rose-page" data-qixi-rose/);
assert.match(qixiPage, /data-qixi-canvas/);
assert.match(qixiPage, /data-qixi-bloom/);
assert.match(qixiPage, /data-qixi-share/);
assert.match(qixiPage, /折成一束玫瑰|不会凋谢/);
assert.match(qixiPage, /粉色与蓝色星光粒子从下向上聚成3D玫瑰花束/);
assert.doesNotMatch(qixiPage, /qixi-rose-gesture|拖动花束，让玫瑰随你转身/);
assert.doesNotMatch(qixiPage, /data-qixi-model|qixi-rose-model/);
assert.match(qixiPage, /3D Flower Bouquet by/);
assert.match(qixiPage, /sketchfab\.com\/3d-models\/flower-bouquet-48e92013548247a9ad486dc13110c9b4/);
assert.match(qixiPage, new RegExp(`type="module" src="\\{\\$maccms\\.path_tpl\\}js/qixi-particle-bouquet\\.js\\?v=${qixiVersionPlaceholder}"`));
assert.match(qixiPage, new RegExp(`href="\\{\\$maccms\\.path_tpl\\}css/qixi-bouquet\\.css\\?v=${qixiStyleVersionPlaceholder}"`));
assert.doesNotMatch(qixiPage, /src="[^"]*qixi-particle-rose\.js/);
assert.match(qixiPage, /\{include file="public\/foot" \/\}/);

const legacyQixiScript = readThemeFile("js/qixi-particle-rose.js");
assert.doesNotThrow(() => new Script(legacyQixiScript), "The Qixi script shared with Next must remain a classic script");
assert.match(legacyQixiScript, /getContext\("2d"\)/);
assert.match(legacyQixiScript, /createRoseDome/);
assert.match(legacyQixiScript, /ringCounts = \[1, 7, 13, 20\]/);
assert.match(legacyQixiScript, /createRoseBasis/);
assert.match(legacyQixiScript, /transformRosePoint/);
assert.match(legacyQixiScript, /addRoseCalyx/);
assert.match(legacyQixiScript, /roseSurfacePoint/);
assert.match(legacyQixiScript, /petalEnvelope/);
assert.match(legacyQixiScript, /petalSurfacePoint/);
assert.match(legacyQixiScript, /rosePetalBands/);
assert.match(legacyQixiScript, /roseRimShare/);
assert.match(legacyQixiScript, /openness:/);
assert.match(legacyQixiScript, /petalWidth:/);
assert.match(legacyQixiScript, /irregularity:/);
assert.match(legacyQixiScript, /petalShift:/);
assert.doesNotMatch(legacyQixiScript, /addPetalLayer|petalLayers = \[/);
assert.match(legacyQixiScript, /addWrappingParticles/);
assert.match(legacyQixiScript, /addWrappingCollar/);
assert.match(legacyQixiScript, /depthBuckets/);
assert.match(legacyQixiScript, /shadeColor/);
assert.match(legacyQixiScript, /entryDuration = 2800/);
assert.match(legacyQixiScript, /startEntrance/);
assert.match(legacyQixiScript, /completeEntrance/);
assert.match(legacyQixiScript, /entryDelay/);
assert.match(legacyQixiScript, /is-entering/);
assert.match(legacyQixiScript, /is-entered/);
assert.match(legacyQixiScript, /easeOutQuint/);
assert.doesNotMatch(legacyQixiScript, /createWrappingPanels|drawWrapping|drawRoseBases/);
assert.doesNotMatch(legacyQixiScript, /globalCompositeOperation = "lighter"/);
assert.match(legacyQixiScript, /requestAnimationFrame/);
assert.match(legacyQixiScript, /pointerdown/);
assert.match(legacyQixiScript, /IntersectionObserver/);
assert.match(legacyQixiScript, /prefers-reduced-motion/);
assert.match(legacyQixiScript, /navigator\.share/);
assert.doesNotMatch(legacyQixiScript, /\bTHREE\b|from "three"|unpkg|jsdelivr/);

const qixiScript = readThemeFile("js/qixi-particle-bouquet.js");
assert.match(qixiScript, /import \* as THREE from "\.\/third-party\/three\/three\.module\.min\.js"/);
assert.match(qixiScript, /import \{ GLTFLoader \} from "\.\/third-party\/three\/GLTFLoader\.js"/);
assert.match(qixiScript, /import \{ MeshSurfaceSampler \} from "\.\/third-party\/three\/MeshSurfaceSampler\.js"/);
assert.match(qixiScript, /import \{ mergeGeometries \} from "\.\/third-party\/three\/BufferGeometryUtils\.js"/);
assert.match(qixiScript, /new URL\("\.\.\/images\/qixi\/qixi-bouquet\.glb\?v=a931cafa7bfe", import\.meta\.url\)/);
assert.match(qixiScript, /const sourceBouquet = sourceScene/);
assert.match(qixiScript, /function toFloatAttribute/);
assert.match(qixiScript, /attribute\.getComponent/);
assert.match(qixiScript, /mergeGeometries/);
assert.match(qixiScript, /new MeshSurfaceSampler/);
assert.match(qixiScript, /function isPetalMaterial/);
assert.match(qixiScript, /function isLeafMaterial/);
assert.match(qixiScript, /function texturePixelsForMaterial/);
assert.match(qixiScript, /function textureShadeAt/);
assert.match(qixiScript, /getImageData/);
assert.match(qixiScript, /texture\.transformUv\(uv\)/);
assert.match(qixiScript, /const petalPalette = \["#ff76b3", "#ffacce", "#7295ff", "#a4c2ff"\]/);
assert.match(qixiScript, /function samplingWeightForMaterial/);
assert.match(qixiScript, /if \(isPetalMaterial\(material\)\) return 1\.4/);
assert.match(qixiScript, /weight: samplingWeightForMaterial\(entry\.sourceMaterial\)/);
assert.match(qixiScript, /isPetal: isPetalMaterial\(entry\.sourceMaterial\)/);
assert.match(qixiScript, /entry\.sourceMaterial\.name === "Leaves6"/);
assert.match(qixiScript, /particleCount = isLowPowerDevice \? 60000 : 112000/);
assert.match(qixiScript, /sizes\[particleIndex\] = \(1\.4 \+ Math\.pow\(Math\.random\(\), 1\.8\) \* 1\.25\) \* 1\.1/);
assert.match(qixiScript, /sampler\.sample\(target, normal, undefined, uv\)/);
assert.match(qixiScript, /textureShadeAt\(allocation\.surface\.texturePixels, uv, allocation\.surface\.isPetal\)/);
assert.match(qixiScript, /geometry\.setAttribute\("aNormal", new THREE\.Float32BufferAttribute\(normals, 3\)\)/);
assert.match(qixiScript, /geometry\.setAttribute\("aPetal", new THREE\.Float32BufferAttribute\(petals, 1\)\)/);
assert.match(qixiScript, /geometry\.setAttribute\("aSpin", new THREE\.Float32BufferAttribute\(spins, 1\)\)/);
assert.match(qixiScript, /surface\.area \* surface\.weight/);
assert.match(qixiScript, /attribute vec3 aNormal/);
assert.match(qixiScript, /attribute float aPetal/);
assert.match(qixiScript, /attribute float aSpin/);
assert.match(qixiScript, /normalMatrix \* aNormal/);
assert.match(qixiScript, /blending: THREE\.NormalBlending/);
assert.doesNotMatch(qixiScript, /THREE\.AdditiveBlending/);
assert.match(qixiScript, /delays\[particleIndex\] = 0\.05 \+ height \* 0\.43/);
assert.match(qixiScript, /particleSystem\.points\.visible = true/);
assert.doesNotMatch(qixiScript, /uSolidProgress|solidReveal|prepareMaterial|bouquetRoot\.add\(bouquet\.group\)/);
assert.match(qixiScript, /startBloom/);
assert.match(qixiScript, /finishBloom/);
assert.match(qixiScript, /is-entering/);
assert.match(qixiScript, /is-entered/);
assert.match(qixiScript, /requestAnimationFrame/);
assert.match(qixiScript, /webglcontextlost/);
assert.match(qixiScript, /ratioLimit = width < 700 \? 1\.35 : 1\.8/);
assert.match(qixiScript, /pointerdown/);
assert.match(qixiScript, /setPointerCapture/);
assert.match(qixiScript, /IntersectionObserver/);
assert.match(qixiScript, /prefers-reduced-motion/);
assert.match(qixiScript, /navigator\.share/);
assert.doesNotMatch(qixiScript, /getContext\("webgl"|unpkg|jsdelivr|createSolidBouquetRenderer|createRoseDome/);

const qixiModel = readFileSync(path.join(themeRoot, "images/qixi/qixi-bouquet.glb"));
assert.equal(qixiModel.subarray(0, 4).toString("ascii"), "glTF");
assert.ok(qixiModel.length < 4.5 * 1024 * 1024, "Qixi bouquet should stay below the mobile delivery budget");
const qixiLicense = readThemeFile("images/qixi/LICENSE.md");
assert.match(qixiLicense, /icecool/);
assert.match(qixiLicense, /flower-bouquet-48e92013548247a9ad486dc13110c9b4/);
assert.match(qixiLicense, /Creative Commons Attribution 4\.0/);
const qixiGltfLoader = readThemeFile("js/third-party/three/GLTFLoader.js");
assert.match(qixiGltfLoader, /from '\.\/three\.module\.min\.js'/);
assert.match(qixiGltfLoader, /from '\.\/BufferGeometryUtils\.js'/);
assert.doesNotMatch(qixiGltfLoader, /\.\.\/utils\/BufferGeometryUtils\.js/);

const gamesPage = readThemeFile("html/label/games.html");
assert.match(gamesPage, /seo_title="游戏大厅"/);
assert.doesNotMatch(gamesPage, /\$user\.user_id|\{else\/\}|\{\/if\}/);
assert.match(gamesPage, /class="[^"]*\bgame-hub\b[^>]*data-auth-member hidden/);
assert.match(gamesPage, /class="[^"]*\bgame-access-page\b[^>]*data-auth-guest hidden/);
assert.match(gamesPage, /class="[^"]*\bgame-hub\b/);
assert.match(gamesPage, /class="game-grid"/);
assert.match(gamesPage, /mac_url\('label\/game-2048'\)/);
assert.match(gamesPage, /mac_url\('label\/game-blockrain'\)/);
assert.match(gamesPage, /mac_url\('label\/game-bamboo-cicada'\)/);
assert.match(gamesPage, /mac_url\('label\/game-gomoku'\)/);
assert.match(gamesPage, /mac_url\('label\/game-drawguess'\)/);
assert.match(gamesPage, />2048</);
assert.match(gamesPage, />俄罗斯方块</);
assert.match(gamesPage, />竹知了</);
assert.match(gamesPage, />五子棋</);
assert.match(gamesPage, />你画我猜</);
assert.match(gamesPage, /class="game-login-gate"/);
assert.match(gamesPage, /登录后开启游戏大厅/);
assert.match(gamesPage, /mac_url\('user\/login'\)/);
assert.match(gamesPage, /\{include file="public\/foot" \/\}/);

for (const file of [
  "html/label/games.html",
  "html/label/game-2048.html",
  "html/label/game-blockrain.html",
  "html/label/game-bamboo-cicada.html",
  "html/label/game-gomoku.html",
  "html/label/game-drawguess.html",
]) {
  const page = readThemeFile(file);
  const styleAssignment = '{assign name="pingfang_page_style" value="games" /}';
  assert.ok(
    page.indexOf(styleAssignment) >= 0 && page.indexOf(styleAssignment) < page.indexOf('{include file="public/head"'),
    `${file} should request game styles before rendering the shared head`,
  );
}

const game2048Page = readThemeFile("html/label/game-2048.html");
assert.match(game2048Page, /seo_title="2048"/);
assert.doesNotMatch(game2048Page, /\$user\.user_id|\{else\/\}|\{\/if\}/);
assert.match(game2048Page, /data-game-authenticated[^>]*data-auth-member hidden/);
assert.match(game2048Page, /class="game-2048"/);
assert.match(game2048Page, /data-auth-script="\{\$maccms\.path_tpl\}games\/2048\/js\/game_manager\.js"/);
assert.match(game2048Page, /data-auth-script="\{\$maccms\.path_tpl\}games\/2048\/js\/application\.js"/);
assert.doesNotMatch(game2048Page, /<script[^>]+games\/2048/);
assert.match(game2048Page, /data-auth-guest hidden[\s\S]*登录后才能开始游戏/);
assert.match(game2048Page, /mac_url\('user\/login'\)/);
assert.match(game2048Page, /\{include file="public\/foot" \/\}/);

const gameBlockrainPage = readThemeFile("html/label/game-blockrain.html");
assert.match(gameBlockrainPage, /seo_title="俄罗斯方块"/);
assert.doesNotMatch(gameBlockrainPage, /\$user\.user_id|\{else\/\}|\{\/if\}/);
assert.match(gameBlockrainPage, /data-game-authenticated[^>]*data-auth-member hidden/);
assert.match(gameBlockrainPage, /data-blockrain-game/);
assert.match(gameBlockrainPage, /class="blockrain-shell"/);
assert.match(gameBlockrainPage, /data-blockrain-next/);
assert.equal((gameBlockrainPage.match(/data-blockrain-action=/g) || []).length, 5);
assert.match(gameBlockrainPage, /data-blockrain-action="drop"/);
assert.match(gameBlockrainPage, new RegExp(`data-auth-script="\\{\\$maccms\\.path_tpl\\}games/blockrain/blockrain\\.jquery\\.min\\.js\\?v=${blockrainVersionPlaceholder}"`));
assert.match(gameBlockrainPage, new RegExp(`data-auth-script="\\{\\$maccms\\.path_tpl\\}games/init\\.js\\?v=${gameVersionPlaceholder}"`));
assert.doesNotMatch(gameBlockrainPage, /jquery-1\.11\.1\.min\.js/);
assert.doesNotMatch(gameBlockrainPage, /<script[^>]+games\/(?:blockrain|init)/);
assert.match(gameBlockrainPage, /data-auth-guest hidden[\s\S]*登录后才能开始游戏/);
assert.match(gameBlockrainPage, /mac_url\('user\/login'\)/);
assert.match(gameBlockrainPage, /\{include file="public\/foot" \/\}/);

const bambooCicadaPage = readThemeFile("html/label/game-bamboo-cicada.html");
assert.match(bambooCicadaPage, /seo_title="竹知了"/);
assert.doesNotMatch(bambooCicadaPage, /\$user\.user_id|\{else\/\}|\{\/if\}/);
assert.match(bambooCicadaPage, /data-bamboo-cicada-game[^>]*data-auth-member hidden/);
assert.match(bambooCicadaPage, /data-cicada-arena/);
assert.match(bambooCicadaPage, /data-cicada-score/);
assert.match(bambooCicadaPage, /data-cicada-sound/);
assert.equal((bambooCicadaPage.match(/data-cicada-phase=/g) || []).length, 3);
assert.match(bambooCicadaPage, /data-cicada-target/);
assert.match(bambooCicadaPage, /data-cicada-energy/);
assert.match(bambooCicadaPage, /data-cicada-event/);
assert.match(bambooCicadaPage, /data-cicada-result-rhythm/);
assert.match(
  bambooCicadaPage,
  new RegExp(`data-auth-script="\\{\\$maccms\\.path_tpl\\}games/bamboo-cicada\\.js\\?v=${bambooCicadaVersionPlaceholder}"`),
);
assert.doesNotMatch(bambooCicadaPage, /<script[^>]+games\/bamboo-cicada\.js/);
assert.match(bambooCicadaPage, /data-auth-guest hidden[\s\S]*登录后才能摇响竹知了/);
assert.match(bambooCicadaPage, /mac_url\('user\/login'\)/);
assert.match(bambooCicadaPage, /\{include file="public\/foot" \/\}/);

const bambooCicadaJs = readThemeFile("games/bamboo-cicada.js");
assert.match(bambooCicadaJs, /PointerEvent|pointerdown/);
assert.match(bambooCicadaJs, /requestAnimationFrame/);
assert.match(bambooCicadaJs, /AudioContext|webkitAudioContext/);
assert.match(bambooCicadaJs, /localStorage/);
assert.match(bambooCicadaJs, /prefers-reduced-motion/);
assert.match(bambooCicadaJs, /reverse-warning/);
assert.match(bambooCicadaJs, /judgeRevolution/);
assert.match(bambooCicadaJs, /IntersectionObserver/);
assert.doesNotMatch(bambooCicadaJs, /https?:\/\//);

for (const [file, game, marker, loginText] of [
  ["html/label/game-gomoku.html", "gomoku", "data-gomoku-board", "登录后才能联机对弈"],
  ["html/label/game-drawguess.html", "drawguess", "data-draw-canvas", "登录后才能加入画室"]
]) {
  const page = readThemeFile(file);
  assert.doesNotMatch(page, /\$user\.user_id|\{else\/\}|\{\/if\}/);
  assert.match(page, /data-multiplayer-game[^>]*data-auth-member hidden/);
  assert.match(page, new RegExp(`data-game-type="${game}"`));
  assert.match(page, new RegExp(marker));
  assert.match(page, /data-game-ticket-endpoint="\{:url\('pingfangdevice\/gameTicket'\)\}"/);
  assert.match(page, new RegExp(`data-auth-script="\\{\\$maccms\\.path_tpl\\}js/multiplayer-games\\.js\\?v=${multiplayerVersionPlaceholder}"`));
  assert.doesNotMatch(page, /<script[^>]+js\/multiplayer-games\.js/);
  assert.match(page, new RegExp(`data-auth-guest hidden[\\s\\S]*${loginText}`));
  assert.match(page, /mac_url\('user\/login'\)/);
  assert.match(page, /\{include file="public\/foot" \/\}/);
}

const multiplayerGameJs = readThemeFile("js/multiplayer-games.js");
assert.match(multiplayerGameJs, /new WebSocket/);
assert.match(multiplayerGameJs, /pfv-ticket\./);
assert.match(multiplayerGameJs, /client_id/);
assert.match(multiplayerGameJs, /sessionStorage/);
assert.match(multiplayerGameJs, /BroadcastChannel/);
assert.match(multiplayerGameJs, /searchParams\.get\("room"\)/);
assert.match(multiplayerGameJs, /searchParams\.set\("room"/);
assert.match(multiplayerGameJs, /复制邀请链接/);
assert.match(multiplayerGameJs, /data-gomoku-board/);
assert.match(multiplayerGameJs, /draw\.stroke/);
assert.match(multiplayerGameJs, /clearDrawFeed/);
assert.match(multiplayerGameJs, /textContent/);
assert.doesNotMatch(multiplayerGameJs, /localhost|127\.0\.0\.1/);

assert.ok(!existsSync(path.join(themeRoot, "games/2048/index.html")), "2048 should not expose an anonymous static HTML entry");
assert.ok(!existsSync(path.join(themeRoot, "games/blockrain/index.html")), "Blockrain should not expose an anonymous static HTML entry");
assert.match(readThemeFile("games/2048/LICENSE.txt"), /MIT License/);
assert.match(readThemeFile("games/blockrain/LICENSE.txt"), /MIT License/);
const gameInit = readThemeFile("games/init.js");
assert.match(gameInit, /data-blockrain-game/);
assert.match(gameInit, /getComputedStyle/);
assert.match(gameInit, /--accent/);
assert.match(gameInit, /backgroundGrid: color\("--bg"/);
assert.match(gameInit, /touchControls", false/);
assert.doesNotMatch(gameInit, /touchControls", true/);
assert.match(gameInit, /data-blockrain-action/);
assert.match(gameInit, /_board\.next/);
assert.match(gameInit, /blockType/);
assert.doesNotMatch(gameInit, /https?:\/\//);
assert.match(categoriesPage, /\{maccms:type ids="parent" mid="1" order="asc" by="sort"/);
assert.match(categoriesPage, /num="100"/);
assert.doesNotMatch(categoriesPage, /paging="yes"/);
assert.match(categoriesPage, /category-tile/);
assert.match(categoriesPage, /<a class="category-hit" href="\{:mac_url_type\(\$type\)\}"/);
assert.match(categoriesPage, /aria-label="进入\{\$type\.type_name\}"/);
assert.match(categoriesPage, /class="category-sort sort-latest"/);
assert.match(categoriesPage, /class="category-sort sort-hot"/);
assert.match(categoriesPage, /class="category-sort sort-score"/);
assert.match(categoriesPage, /by'=>'time'/);
assert.match(categoriesPage, /by'=>'hits'/);
assert.match(categoriesPage, /by'=>'score'/);
assert.doesNotMatch(categoriesPage, /\{include file="public\/paging" \/\}/);

const historyPage = readThemeFile("html/label/history.html");
assert.match(historyPage, /seo_title="观看记录"/);
assert.match(historyPage, /history-timeline/);
assert.match(historyPage, /timeline-item/);
assert.match(historyPage, /data-history-source/);

const hotLabelPage = readThemeFile("html/label/hot.html");
const currentYearVodAttr = String.raw`year="'\.date\('Y'\)\.'"`;
assert.match(hotLabelPage, /seo_title="年度热播榜"/);
assert.match(hotLabelPage, /本年最多播放/);
assert.match(
  hotLabelPage,
  new RegExp(`\\{maccms:vod num="24" paging="yes" pageurl="label/hot" type="${nonAdultVodTypeScope}" ${currentYearVodAttr} order="desc" by="hits" id="vo"\\}`)
);
assert.doesNotMatch(hotLabelPage, /\{maccms:vod[^}]*type="all"[^}]*by="hits"/);
assert.match(hotLabelPage, /include file="public\/vod_card"/);
assert.match(hotLabelPage, /include file="public\/paging"/);
assert.match(hotLabelPage, /\{include file="public\/foot" \/\}/);

const videosLabelPage = readThemeFile("html/label/videos.html");
assert.match(videosLabelPage, /class="wrap page-title page-heading-compact"/);
assert.match(videosLabelPage, /seo_title="影片库"/);
assert.match(
  videosLabelPage,
  new RegExp(`\\{maccms:vod num="24" paging="yes" pageurl="label/videos" type="${nonAdultVodTypeScope}" order="desc" by="time" id="vo"\\}`)
);
assert.doesNotMatch(videosLabelPage, /\{maccms:vod[^}]*type="all"[^}]*by="time"/);
assert.match(videosLabelPage, /include file="public\/vod_card"/);
assert.match(videosLabelPage, /include file="public\/paging"/);
assert.match(videosLabelPage, /\{include file="public\/foot" \/\}/);

const userIndexPage = readThemeFile("html/user/index.html");
assert.match(userIndexPage, /mac_url\('user\/plays'\)/);
assert.match(userIndexPage, /mac_url\('user\/favs'\)/);
assert.match(userIndexPage, /url\('pingfangdevice\/index'\)/);
assert.match(userIndexPage, /登录设备管理/);
assert.doesNotMatch(userIndexPage, /mac_url\('user\/downs'\)/);

const userLoginPage = readThemeFile("html/user/login.html");
assert.match(userLoginPage, /action="\{:\s*url\('pingfangdevice\/login'\)\}"/);
assert.match(userLoginPage, /data-login-form/);
assert.match(userLoginPage, /data-success-redirect="\{\$maccms\.path\}"/);
assert.match(userLoginPage, /class="login-page"/);
assert.match(userLoginPage, /class="login-panel verify-form"/);
assert.match(userLoginPage, /data-login-glass/);
assert.match(userLoginPage, /class="login-glass-highlight" aria-hidden="true"/);
assert.match(userLoginPage, /class="login-edge-glow" aria-hidden="true"/);
assert.match(userLoginPage, /class="login-pixel-pass" aria-hidden="true"/);
assert.match(userLoginPage, /PFV ACCESS/);
assert.match(userLoginPage, /login-field-icon login-icon-user/);
assert.match(userLoginPage, /login-field-icon login-icon-lock/);
assert.match(userLoginPage, /login-field-icon login-icon-shield/);
assert.match(userLoginPage, /login-icon-eye/);
assert.match(userLoginPage, /login-icon-refresh/);
assert.match(userLoginPage, /id="loginTitle">欢迎回来</);
assert.match(userLoginPage, /data-password-toggle/);
assert.match(userLoginPage, /data-verify-refresh/);
assert.match(userLoginPage, /mac_url\('user\/findpass'\)/);
assert.match(userLoginPage, /mac_url\('user\/reg'\)/);
assert.match(userLoginPage, /login_verify/);
assert.match(userLoginPage, /name="verify"/);
assert.match(userLoginPage, /class="mac_verify_img"[^>]*src="\{:url\('verify\/index'\)\}"[^>]*width="126"[^>]*height="54"[^>]*decoding="async"/);
assert.match(userLoginPage, /type="hidden" name="openid"/);
assert.match(userLoginPage, /type="hidden" name="col"/);

const devicePage = readThemeFile("html/pingfangdevice/index.html");
assert.match(devicePage, /\{include file="public\/head" seo_title="登录设备管理"/);
assert.match(devicePage, /登录设备管理/);
assert.match(devicePage, /最多 \{\$max_devices\} 台设备/);
assert.match(devicePage, /\{volist name="device_list" id="vo"\}/);
assert.match(devicePage, /当前设备/);
assert.match(devicePage, /最近登录时间/);
assert.match(devicePage, /device_label_display/);
assert.match(devicePage, /ip_address_display/);
assert.match(devicePage, /user_agent_display/);
assert.match(devicePage, /data-device-revoke/);
assert.match(devicePage, /url\('pingfangdevice\/revoke'\)/);
assert.match(devicePage, /"X-Requested-With": "XMLHttpRequest"/);
assert.match(devicePage, /window\.confirm\(/);
assert.match(devicePage, /确定要将/);
assert.ok(
  devicePage.indexOf("window.confirm") < devicePage.indexOf("button.disabled = true"),
  "device revoke confirmation should happen before the request starts"
);
assert.match(devicePage, /\{include file="public\/foot" \/\}/);

const userPlaysPage = readThemeFile("html/user/plays.html");
assert.match(userPlaysPage, /\{include file="user\/head" \/\}/);
assert.match(userPlaysPage, /seo_title="播放记录"|我的播放|播放记录/);
assert.match(userPlaysPage, /\{volist name="list" id="vo"\}/);
assert.match(userPlaysPage, /\{\$vo\.ulog_id\}/);
assert.match(userPlaysPage, /\{\$vo\.data\.link\}/);
assert.match(userPlaysPage, /\{\$vo\.data\.name\}/);
assert.match(userPlaysPage, /record-poster/);
assert.match(userPlaysPage, /\{\$vo\.data\.pic\|mac_url_img\}/);
assert.match(userPlaysPage, /alt="\{\$vo\.data\.name\}"/);
assert.match(userPlaysPage, /loading="lazy" decoding="async" width="160" height="240" sizes="76px"/);
assert.match(userPlaysPage, /data-record-video-id="\{\$vo\.ulog_rid\}"/);
assert.match(userPlaysPage, /data-record-id="\{\$vo\.ulog_id\}"/);
assert.match(userPlaysPage, /collapsePlaybackRecords/);
assert.match(userPlaysPage, /recordDeleteIds/);
assert.match(userPlaysPage, /seenByVideo/);
assert.match(userPlaysPage, /\{\$vo\.ulog_sid\}/);
assert.match(userPlaysPage, /\{\$vo\.ulog_nid\}/);
assert.match(userPlaysPage, /user\/ulog_del/);
assert.match(userPlaysPage, /type:\s*4/);
assert.doesNotMatch(userPlaysPage, /user\/downs|user\/buy|user\/pay/);

const userFavsPage = readThemeFile("html/user/favs.html");
assert.match(userFavsPage, /\{include file="user\/head" \/\}/);
assert.match(userFavsPage, /seo_title="收藏记录"|我的收藏|收藏记录/);
assert.match(userFavsPage, /favorite-page/);
assert.match(userFavsPage, /favorite-toolbar/);
assert.match(userFavsPage, /favorite-list/);
assert.match(userFavsPage, /favorite-card/);
assert.match(userFavsPage, /favorite-status/);
assert.match(userFavsPage, />已收藏</);
assert.match(userFavsPage, /favorite-empty/);
assert.match(userFavsPage, /\{volist name="list" id="vo"\}/);
assert.match(userFavsPage, /\{\$vo\.ulog_id\}/);
assert.match(userFavsPage, /\{\$vo\.data\.link\}/);
assert.match(userFavsPage, /\{\$vo\.data\.name\}/);
assert.match(userFavsPage, /record-poster/);
assert.match(userFavsPage, /\{\$vo\.data\.pic\|mac_url_img\}/);
assert.match(userFavsPage, /alt="\{\$vo\.data\.name\}"/);
assert.match(userFavsPage, /loading="lazy" decoding="async" width="160" height="240" sizes="104px"/);
assert.match(userFavsPage, /user\/ulog_del/);
assert.match(userFavsPage, /type:\s*2/);
assert.match(userFavsPage, /PingFangVideo\.clearFavoriteCache/);
assert.doesNotMatch(userFavsPage, /user\/downs|user\/buy|user\/pay/);

const topicIndex = readThemeFile("html/topic/index.html");
const topicDetail = readThemeFile("html/topic/detail.html");
assert.match(topicIndex, /foreach name="series_topics" item="topic"/);
assert.match(topicIndex, /mac_url_topic_detail\(\$topic\)/);
assert.match(topicIndex, /topic_pic\|mac_url_img/);
assert.match(topicIndex, /count\(\$topic\['videos'\]\)/);
assertRuntimeSeo(topicDetail, ["$obj.topic_name", "$obj.topic_key|default=''", "$obj.topic_blurb|default=''"]);
assert.match(topicDetail, /mac_url_topic_index/);
assert.match(topicDetail, /foreach name="series_topic\.videos" item="vo"[^}]*\}\s*\{include file="public\/vod_card"/);
assert.doesNotMatch(topicIndex + topicDetail, /module-fallback|topic_rel_vod|obj\.vod_list|maccms:vod\b/, "use only the membership-filtered series supplied by the site");

const fallbackPages = [
  ["html/art/index.html", "文章"],
  ["html/art/confirm.html", "文章"],
  ["html/art/detail.html", "文章"],
  ["html/art/detail_pwd.html", "文章"],
  ["html/art/search.html", "文章"],
  ["html/art/type.html", "文章"],
  ["html/art/show.html", "文章"],
  ["html/plot/uindex.html", "剧情"],
  ["html/plot/udetail.html", "剧情"],
  ["html/actor/index.html", "演员"],
  ["html/actor/detail.html", "演员"],
  ["html/actor/search.html", "演员"],
  ["html/actor/show.html", "演员"],
  ["html/actor/type.html", "演员"],
  ["html/role/index.html", "角色"],
  ["html/role/detail.html", "角色"],
  ["html/role/show.html", "角色"],
  ["html/website/index.html", "游戏"],
  ["html/website/detail.html", "游戏"],
  ["html/website/search.html", "游戏"],
  ["html/website/show.html", "游戏"],
  ["html/website/type.html", "游戏"]
];

for (const [file, label] of fallbackPages) {
  const page = readThemeFile(file);
  assert.match(page, new RegExp(`seo_title="${label}`));
  assert.match(page, /module-fallback/);
  assert.match(page, /mac_url\('vod\/show'\)/);
}

const artRssPage = readThemeFile("html/art/rss.html");
assert.match(artRssPage, /maccms:art/);
assert.match(artRssPage, /mac_url_art_detail/);

for (const userPage of ["head", "index", "login", "reg", "findpass"]) {
  const page = readThemeFile(`html/user/${userPage}.html`);
  assert.match(page, /用户中心|会员|登录|注册|找回密码/);
}
assert.equal(readThemeFile("html/user/foot.html").trim(), '{include file="public/foot" /}');
assert.equal(readThemeFile("html/user/include.html").trim(), '{include file="public/include" /}');

const msgPage = readThemeFile("html/public/msg.html");
assert.doesNotMatch(msgPage, /href="javascript:/);
assert.match(msgPage, /mac_url\('vod\/show'\)/);

const index = readThemeFile("html/index/index.html");
assert.match(index, /<h1 class="sr-only">\{\$maccms\.site_name\}首页<\/h1>/);
assert.match(index, /\{include file="public\/head" seo_title=/);
assert.match(index, new RegExp(`\\{maccms:vod type="${nonAdultVodTypeScope}" num="6" ${currentYearVodAttr} order="desc" by="time" cachetime="300" id="vo"\\}`));
assert.doesNotMatch(index, /\{maccms:vod type="all" num="6" order="desc" by="time" id="vo"\}/);
for (const typeId of nonAdultVodTypeScope.split(",")) {
  assert.match(index, new RegExp(`\\{maccms:type ids="${typeId}" order="asc" by="sort" num="1" id="type"\\}`));
}
assert.match(index, /mac_data_count\(0,'today','vod'\)/);
assert.doesNotMatch(index, /mac_data_count\(0,'all','vod'\)/);
assert.doesNotMatch(index, /全站片库/);
assert.match(index, /hero-carousel/);
assert.match(index, /data-home-gsap-src="\{\$maccms\.path_tpl\}js\/gsap\.min\.js\?v=3\.15\.0"/);
assert.doesNotMatch(index, /hero-gradient-strips/);
assert.doesNotMatch(index, /data-gradient-strips?/);
assert.match(index, /hero-slide/);
assert.match(index, /banner-content/);
assert.match(index, /data-banner-bg="\{if condition="\$vo\.vod_pic_slide neq ''"\}\{\$vo\.vod_pic_slide\|mac_url_img\}\{else\/\}\{\$vo\.vod_pic\|mac_url_img\}\{\/if\}"/);
assert.match(index, /data-banner-layout="\{if condition="\$vo\.vod_pic_slide neq ''"\}backdrop\{else\/\}poster\{\/if\}"/);
assert.match(index, /\{if condition="\$key eq 1"\}\s*\{if condition="\$vo\.vod_pic_slide neq ''"\}\s*<img class="banner-priority-image" src="\{\$vo\.vod_pic_slide\|mac_url_img\}"[^>]*loading="eager"[^>]*fetchpriority="high"[^>]*data-banner-priority-image>\s*\{else\/\}\s*<img class="banner-priority-image" src="\{\$vo\.vod_pic\|mac_url_img\}"[^>]*loading="eager"[^>]*fetchpriority="high"[^>]*data-banner-priority-image>\s*\{\/if\}\s*\{\/if\}/);
assert.doesNotMatch(index, /style="--banner-bg:/);
assert.match(index, /class="primary-btn" href="\{:mac_url_vod_play\(\$vo\)\}">立即播放<\/a>/);
assert.match(index, /class="ghost-btn" href="\{:mac_url_vod_detail\(\$vo\)\}">详情介绍<\/a>/);
assert.match(index, /vod_duration\|mac_default='时长待定'/);
assert.match(index, /\{if condition="trim\(\(string\) \$vo\['vod_version'\]\) neq ''"\}<i>\{\$vo\.vod_version\}<\/i>\{elseif condition="trim\(\(string\) \$vo\['vod_remarks'\]\) neq ''"\}<i>\{\$vo\.vod_remarks\}<\/i>\{\/if\}/);
assert.match(index, /banner-dots/);
assert.match(index, /class="banner-autoplay-toggle" type="button" data-carousel-autoplay-toggle aria-pressed="false" aria-label="暂停自动轮播"/);
assert.doesNotMatch(index, /liquid-lens/);
assert.doesNotMatch(index, /hero-stats/);
assert.doesNotMatch(index, /banner-art/);
assert.doesNotMatch(index, /banner-poster/);
assert.doesNotMatch(index, /data-carousel-prev/);
assert.doesNotMatch(index, /data-carousel-next/);
assert.match(index, /rank-index/);
assert.match(index, /rank-thumb/);
assert.match(index, /data-rank-react-root/);
assert.doesNotMatch(index, /data-rank-visible-count/);
assert.match(index, /data-rank-react-list/);
assert.match(index, /data-rank-item/);
assert.match(
  index,
  new RegExp(`\\{maccms:vod type="${nonAdultVodTypeScope}" num="5" ${currentYearVodAttr} order="desc" by="hits" cachetime="300" id="vo" key="key"\\}`)
);
assert.doesNotMatch(index, /is-rank-extra/);
assert.match(index, /data-rank-title="\{\$vo\.vod_name\}"/);
assert.match(index, /data-rank-meta="\{if condition="\$vo\.vod_year neq '' and \$vo\.vod_year neq '0'"\}[\s\S]*?\{\$vo\.type\.type_name\}"/);
assert.match(index, /data-rank-score="\{if condition="[^"]*is_numeric\(\$vo\['vod_score'\]\)[^"]*"\}\{\$vo\.vod_score\|number_format=1\}\{\/if\}"/);
assert.match(index, /data-rank-pic="\{\$vo\.vod_pic\|mac_url_img\}"/);
assert.match(
  index,
  /class="rank-thumb"[\s\S]*<img src="\{\$vo\.vod_pic\|mac_url_img\}" alt="\{\$vo\.vod_name\}" width="112" height="84" loading="lazy" decoding="async" sizes="72px">/
);
assert.match(index, /rank-body/);
assert.match(index, /rank-meta/);
assert.match(index, /rank-score/);
assert.match(index, /class="rank-heading"><small>TOP 05<\/small><h2>年度热度榜<\/h2>/);
assert.doesNotMatch(index, /js\/react\.production\.min\.js/);
assert.doesNotMatch(index, /js\/react-dom\.production\.min\.js/);
assert.doesNotMatch(index, /js\/rank-react\.js/);
assert.doesNotMatch(index, /<script src="\{\$maccms\.path_tpl\}js\/gsap\.min\.js/);
assert.doesNotMatch(index, /unpkg|jsdelivr|localhost|127\.0\.0\.1/);
assert.match(index, /class="wrap genre-dock" aria-label="频道快捷入口"/);
assert.match(index, /data-channel="TOP"/);
assert.match(index, /data-channel="FILM"/);
assert.match(index, /data-channel="NEW"/);
assert.match(index, /home-shelf home-shelf-latest/);
assert.match(index, /data-home-empty-container data-empty-item="\.rank-item"/);
assert.match(index, /data-home-empty-container data-empty-item="\.home-shelf-card"/);
assert.match(index, /本年度暂无上榜内容/);
assert.match(index, /本年度暂无新上线内容/);
assert.match(index, /class="wrap home-shelf home-continue" data-home-continue hidden/);
assert.match(index, /data-home-continue-list/);
assert.match(index, /home-shelf-tabs/);
assert.match(index, /home-shelf-card" href="\{:\s*mac_url_vod_detail\(\$vo\)\}" title="\{\$vo\.vod_name\}" aria-label="查看\{\$vo\.vod_name\}详情">/);
assert.match(index, /home-shelf-poster/);
assert.match(index, /home-shelf-score/);
assert.match(index, /<h2>本年最新上线<\/h2>/);
assert.match(index, /class="shelf-title"><small>NEW THIS YEAR<\/small>/);
assert.match(index, /aria-label="最新分类"/);
assert.match(index, /data-home-tab="all"/);
assert.match(index, /data-home-tab="category-1"/);
assert.match(index, /data-home-tab="category-5"/);
assert.match(
  index,
  /<button class="is-active" type="button" data-home-tab="all" role="tab" aria-selected="true" aria-controls="latest-panel-all" tabindex="0">推荐<\/button>/
);
assert.match(index, /<button type="button" data-home-tab="category-1" role="tab" aria-selected="false" aria-controls="latest-panel-category-1" tabindex="-1">/);
assert.match(index, /<button type="button" data-home-tab="category-5" role="tab" aria-selected="false" aria-controls="latest-panel-category-5" tabindex="-1">/);
assert.doesNotMatch(index, /href="#home-latest-/);
assert.doesNotMatch(index, /id="home-latest-/);
assert.match(index, /id="latest-panel-all"/);
const latestShelfMarkup = index.match(/<section class="wrap home-shelf home-shelf-latest"[\s\S]*?<\/section>/)?.[0] || "";
assert.ok((latestShelfMarkup.match(/loading="lazy"/g) || []).length >= 6);
assert.doesNotMatch(latestShelfMarkup, /loading="eager"|fetchpriority="high"/);
for (const [tabIndex, typeId] of [
  ["1", "42"],
  ["2", "47"],
  ["3", "48"],
  ["4", "57"],
  ["5", "111"]
]) {
  assert.match(
    index,
    new RegExp(
      `id="latest-panel-category-${tabIndex}"[\\s\\S]*?\\{maccms:vod type="${typeId}" num="6" ${currentYearVodAttr} order="desc" by="time" cachetime="300" id="vo"\\}`
    )
  );
}
for (const vodTag of index.match(/\{maccms:vod[^}]+\}/g) || []) {
  assert.doesNotMatch(vodTag, /\stype="[^"]*\{/, `${vodTag} should not use dynamic template syntax in type attribute`);
}
assert.doesNotMatch(index, /include file="public\/vod_card"/);
assert.match(index, /<span class="rank-heading"><small>TOP 05<\/small><h2>年度热度榜<\/h2><\/span>/);
assert.match(index, /class="rank-refresh" href="\{:mac_url\('label\/hot'\)\}">查看更多<\/a>/);
assert.doesNotMatch(index, /换一换/);
assert.match(index, /mac_url\('label\/hot'\)/);
assert.match(index, /mac_url\('label\/videos'\)/);
assert.doesNotMatch(index, /class="wrap quick-types"/);
assert.doesNotMatch(index, /\{maccms:type ids="parent" order="asc" by="sort" num="10" id="type"\}/);
assert.doesNotMatch(index, /\{maccms:type ids="parent" order="asc" by="sort" num="4" id="type"\}/);
assert.equal((index.match(new RegExp(`\\{maccms:vod type="${nonAdultVodTypeScope}" num="5" order="desc" by="hits"`, "g")) || []).length, 1);
assert.equal(
  (index.match(new RegExp(`\\{maccms:vod type="${nonAdultVodTypeScope}" num="5" ${currentYearVodAttr} order="desc" by="hits"`, "g")) || []).length,
  1
);
assert.equal((index.match(/data-carousel-dot/g) || []).length, 0);
assert.equal((index.match(new RegExp(`\\{maccms:vod type="${nonAdultVodTypeScope}" num="12" order="desc" by="rnd"`, "g")) || []).length, 0);
assert.equal((index.match(new RegExp(`\\{maccms:vod type="${nonAdultVodTypeScope}" num="6" order="desc" by="hits"`, "g")) || []).length, 0);
assert.doesNotMatch(index, /\{maccms:vod type="all"[^}]*by="hits"/);
assert.doesNotMatch(index, /mac_url\('vod\/show',\['by'=>'hits'\]\)/);
assert.doesNotMatch(index, /<a href="\{:mac_url\('vod\/show'\)\}">全部影片<\/a>/);

const detail = readThemeFile("html/vod/detail.html");
assertRuntimeSeo(detail, ["$obj.vod_name", "$obj.vod_tag|default=''", "$obj.vod_blurb|default=''"]);
assert.match(detail, /foreach name="series_topics" item="topic"[\s\S]*同系列影片[\s\S]*mac_url_topic_detail\(\$topic\)[\s\S]*foreach name="topic.videos" item="vo"[\s\S]*public\/vod_card[\s\S]*猜你喜欢/);
assert.match(detail, /\{\$obj\.vod_pic\|mac_url_img\}/);
assert.match(detail, /class="detail-backdrop" aria-hidden="true"><img src="\{\$obj\.vod_pic\|mac_url_img\}" alt="" width="380" height="570" decoding="async">/);
assert.match(detail, /class="detail-poster"[\s\S]*<img src="\{\$obj\.vod_pic\|mac_url_img\}" alt="\{\$obj\.vod_name\}" width="380" height="570" loading="eager" decoding="async" fetchpriority="high" sizes="\(max-width: 760px\) 116px, 250px">/);
assert.match(detail, /mac_url_vod_play/);
assert.match(detail, /mac_history_set/);
assert.match(detail, /obj\.vod_play_list/);
assert.match(detail, /detail-panel/);
assert.match(detail, /class="detail-primary"[\s\S]*<h1>[\s\S]*class="detail-actions"/);
assert.ok(detail.indexOf('class="detail-primary"') < detail.indexOf('class="summary"'), "detail primary actions should precede secondary copy on mobile");
assert.doesNotMatch(detail, /detail-title-row/);
assert.match(detail, /include file="public\/score"/);
assert.doesNotMatch(detail, /include file="public\/star"/);
assert.match(detail, /include file="public\/digg"/);
assert.match(detail, /\{\$obj\.vod_lang\|mac_default='语言未知'\}/);
assert.match(detail, /<summary aria-label="展开或收起主演名单">/);
assert.match(detail, /data-favorite-action/);
assert.match(detail, /data-favorite-label/);
assert.match(detail, /data-favorite-saved-label="已收藏"/);
assert.match(detail, /aria-pressed="false"/);
assert.match(detail, /<dt>热度<\/dt><dd>\{\$obj\.vod_hits\|mac_default='0'\} 次<\/dd>/);
assert.match(detail, /\{maccms:vod type="current"[^}]+\}\s*\{include file="public\/vod_card" \/\}/);
assert.match(detail, /data-source-quality-panel/);
assert.match(detail, /data-source-quality-endpoint="\{:url\('pingfangdevice\/sourceQuality'\)\}"/);
assert.match(detail, /data-source-quality-vod-id="\{\$obj\.vod_id\}"/);
assert.match(detail, /data-source-quality-episode/);
assert.match(detail, /<option value="\{\$vo2\.nid\}">\{\$vo2\.name\}<\/option>/);
assert.match(detail, /data-source-quality-sid="\{\$vo\.sid\}"/);
assert.match(detail, /data-source-quality-primary/);
assert.match(detail, /data-source-quality-nid="\{\$vo2\.nid\}"/);
assert.match(detail, /data-source-quality-result/);
assert.doesNotMatch(detail, /\{\$vo2\.url\}/);

const vodCard = readThemeFile("html/public/vod_card.html");
assert.match(
  vodCard,
  /<img src="\{\$vo\.vod_pic\|mac_url_img\}" alt="\{\$vo\.vod_name\}" loading="lazy" decoding="async" width="300" height="450" sizes="\(max-width: 560px\) 46vw, \(max-width: 920px\) 30vw, 180px">/
);

const searchImagePage = readThemeFile("html/vod/search.html");
assert.equal((searchImagePage.match(/sizes="96px"/g) || []).length, 2);

const play = readThemeFile("html/vod/play.html");
assertRuntimeSeo(play, ["$obj.vod_name", "$obj.vod_tag|default=''", "$obj.vod_blurb|default=''"]);
assert.match(play, /\{\$player_data\}/);
assert.match(play, /\{\$player_js\}/);
assert.doesNotMatch(play, /\{\$maccms\.path_tpl\}js\/hls\.min\.js/);
assert.doesNotMatch(play, /\{\$maccms\.path_tpl\}js\/pingfang-player\.js/);
assert.match(play, /mac_ulog_set/);
assert.match(play, /data-next-play-url="\{\$obj\.player_info\.link_next\}"/);
assert.match(play, /data-source-quality-vod-id="\{\$obj\.vod_id\}"/);
assert.match(play, /data-source-quality-sid="\{\$param\.sid\}"/);
assert.match(play, /data-source-quality-nid="\{\$param\.nid\}"/);
assert.match(play, /data-source-quality-sid="\{\$vo\.sid\}"/);
assert.match(play, /player-toolbar/);
assert.match(play, /class="player-shell" role="region" aria-label="视频播放器"[\s\S]*class="player-toolbar" role="group" aria-label="播放控制"/);
assert.match(play, /\{if condition="\$param\.nid gt 1"\}[\s\S]*\{\$obj\.player_info\.link_pre\}[\s\S]*上一集/);
assert.match(play, /href="#episodeList" data-episode-drawer-toggle aria-controls="episodeList" aria-expanded="false">选集<\/a>/);
assert.match(play, /\$obj\.player_info\.link_next[\s\S]*下一集/);
assert.match(play, /id="episodeList" aria-label="选集列表" data-episode-drawer/);
assert.match(play, /class="episode-drawer-head"[\s\S]*id="episodeDrawerTitle"[\s\S]*data-episode-drawer-close/);
assert.match(play, /\$vo\.sid eq \$param\.sid and \$vo2\.nid eq \$param\.nid/);
assert.match(play, /aria-current="page"/);
assert.doesNotMatch(play, /data-player-fullscreen/);
assert.doesNotMatch(play, /横屏全屏/);
assert.match(play, /\$obj\['vod_play_list'\]\[\$param\['sid'\]\]\['urls'\]\[\$param\['nid'\]\]\['name'\]/);
assert.match(play, /<h1>\{\$obj\.vod_name\|htmlspecialchars\} <span class="player-episode-name">\{\$obj\['vod_play_list'\]\[\$param\['sid'\]\]\['urls'\]\[\$param\['nid'\]\]\['name'\]\|htmlspecialchars\}<\/span><\/h1>/);
assert.match(play, /<span>\{\$obj\.vod_name\} \/ \{\$obj\['vod_play_list'\]\[\$param\['sid'\]\]\['urls'\]\[\$param\['nid'\]\]\['name'\]\}<\/span>/);
assert.doesNotMatch(play, /<h1>\{\$obj\.vod_name\}<\/h1>/);

const vodConfirmPage = readThemeFile("html/vod/confirm.html");
assert.match(vodConfirmPage, /seo_title="确认点播"/);
assert.match(vodConfirmPage, /mac_url_vod_detail/);
assert.match(vodConfirmPage, /确认继续/);

const vodDetailPwdPage = readThemeFile("html/vod/detail_pwd.html");
assert.match(vodDetailPwdPage, /seo_title="访问验证"/);
assert.match(vodDetailPwdPage, /name="pwd"/);
assert.match(vodDetailPwdPage, /onclick="MAC\.Pwd\.Check\(this\)"/);
assert.match(vodDetailPwdPage, /type="button"/);
assert.match(vodDetailPwdPage, /data-mid="1"/);
assert.match(vodDetailPwdPage, /data-id="\{\$obj\.vod_id\}"/);
assert.match(vodDetailPwdPage, /data-type="1"/);
assert.doesNotMatch(vodDetailPwdPage, /method="post"|name="verify"|\{\$verify\}|验证码/);

const playerPage = readThemeFile("html/vod/player.html");
assertRuntimeSeo(playerPage, ["$obj.vod_name", "$obj.vod_tag|default=''", "$obj.vod_blurb|default=''"]);
assert.match(playerPage, /\{\$player_data\}/);
assert.match(playerPage, /\{\$player_js\}/);
assert.doesNotMatch(playerPage, /\{\$maccms\.path_tpl\}js\/hls\.min\.js/);
assert.doesNotMatch(playerPage, /\{\$maccms\.path_tpl\}js\/pingfang-player\.js/);
assert.match(playerPage, /试看播放/);
assert.match(playerPage, /class="player-shell" role="region" aria-label="试看播放器"[\s\S]*class="player-toolbar" role="group" aria-label="播放控制"/);
assert.doesNotMatch(playerPage, /data-player-fullscreen/);
assert.doesNotMatch(playerPage, /横屏全屏/);
assert.match(playerPage, /\$obj\['vod_play_list'\]\[\$param\['sid'\]\]\['urls'\]\[\$param\['nid'\]\]\['name'\]/);
assert.doesNotMatch(playerPage, /<h1>\{\$obj\.vod_name\}<\/h1>/);
assert.match(playerPage, /\{if condition="\$popedom\.code gt 1 and \$popedom\.trysee gt 0"\}/);
assert.match(playerPage, /data-player-trial-ended/);
assert.match(playerPage, /var tryseeSeconds = \{\$popedom\.trysee\} \* 60/);
assert.match(playerPage, /addEventListener\("timeupdate"/);
assert.match(playerPage, /addEventListener\("seeking"/);
assert.match(playerPage, /currentTime >= tryseeSeconds/);
assert.match(playerPage, /Math\.max\(tryseeSeconds - 1, 0\)/);
assert.match(playerPage, /window\.setTimeout\(endTrysee, tryseeSeconds \* 1000\)/);
assert.match(playerPage, /\{include file="public\/foot" \/\}/);

const preloadPrompt = readThemeFile("player/preload.html");
const bufferingPrompt = readThemeFile("player/buffering.html");
const playerPromptStyle = readThemeFile("player/prompt.css");

assert.match(preloadPrompt, /class="player-prompt player-prompt--preload"/);
assert.match(preloadPrompt, /role="status"/);
assert.match(preloadPrompt, /aria-live="polite"/);
assert.match(preloadPrompt, /正在准备播放/);
assert.match(preloadPrompt, new RegExp(`href="\\.\\/prompt\\.css\\?v=${promptVersionPlaceholder}"`));

assert.match(bufferingPrompt, /class="player-prompt player-prompt--buffering"/);
assert.match(bufferingPrompt, /role="status"/);
assert.match(bufferingPrompt, /aria-live="polite"/);
assert.match(bufferingPrompt, /正在续接画面/);
assert.match(bufferingPrompt, new RegExp(`href="\\.\\/prompt\\.css\\?v=${promptVersionPlaceholder}"`));

for (const prompt of [preloadPrompt, bufferingPrompt]) {
  assert.match(prompt, /<meta name="viewport"/);
  assert.doesNotMatch(prompt, /<script\b/);
  assert.doesNotMatch(prompt, /https?:\/\//);
}

assert.match(playerPromptStyle, /@media \(prefers-reduced-motion: reduce\)/);
assert.match(playerPromptStyle, /@media \(max-width: 560px\)/);
assert.match(playerPromptStyle, /@keyframes preload-signal/);
assert.match(playerPromptStyle, /@keyframes buffer-orbit/);
assert.doesNotMatch(playerPromptStyle, /transition:\s*all/);

const playerPwdPage = readThemeFile("html/vod/player_pwd.html");
assert.match(playerPwdPage, /seo_title="播放验证"/);
assert.match(playerPwdPage, /name="pwd"/);
assert.match(playerPwdPage, /onclick="MAC\.Pwd\.Check\(this\)"/);
assert.match(playerPwdPage, /type="button"/);
assert.match(playerPwdPage, /data-mid="1"/);
assert.match(playerPwdPage, /data-id="\{\$obj\.vod_id\}"/);
assert.match(playerPwdPage, /data-type="4"/);
assert.doesNotMatch(playerPwdPage, /method="post"|name="verify"|\{\$verify\}|验证码/);

const downPage = readThemeFile("html/vod/down.html");
assertRuntimeSeo(downPage, ["$obj.vod_name", "$obj.vod_tag|default=''", "$obj.vod_blurb|default=''"]);
assert.match(downPage, /obj\.vod_down_list/);
assert.match(downPage, /download-list/);
assert.match(downPage, /mac_url_vod_down/);

const downerPwdPage = readThemeFile("html/vod/downer_pwd.html");
assert.match(downerPwdPage, /seo_title="下载验证"/);
assert.match(downerPwdPage, /name="pwd"/);
assert.match(downerPwdPage, /onclick="MAC\.Pwd\.Check\(this\)"/);
assert.match(downerPwdPage, /type="button"/);
assert.match(downerPwdPage, /data-mid="1"/);
assert.match(downerPwdPage, /data-id="\{\$obj\.vod_id\}"/);
assert.match(downerPwdPage, /data-type="5"/);
assert.doesNotMatch(downerPwdPage, /method="post"|name="verify"|\{\$verify\}|验证码/);

const copyrightPage = readThemeFile("html/vod/copyright.html");
assert.match(copyrightPage, /seo_title="版权提示"/);
assert.match(copyrightPage, /版权限制/);
assert.match(copyrightPage, /mac_url_vod_detail/);

const plotPage = readThemeFile("html/vod/plot.html");
assertRuntimeSeo(plotPage, ["$obj.vod_name", "$obj.vod_tag|default=''", "$obj.vod_blurb|default=''"]);
assert.match(plotPage, /plot-list/);
assert.match(plotPage, /obj\.vod_plot_list/);

for (const rssAlias of ["rss/rss.html", "rss/baidu.html", "rss/google.html"]) {
  const rssAliasPage = readThemeFile(`html/${rssAlias}`);
  assert.match(rssAliasPage, /maccms:vod/);
  assert.match(rssAliasPage, /mac_url_vod_detail/);
}

const vodFilterCommonPartial = readThemeFile("html/public/vod_filter_common.html");
assert.match(vodFilterCommonPartial, /<details class="filter-advanced"\{if condition="\$param\['lang'\] neq '' \|\| \$param\['letter'\] neq ''"\} open\{\/if\}>\s*<summary>更多筛选<\/summary>/);
const advancedVodFilters = vodFilterCommonPartial.match(/<details class="filter-advanced"[\s\S]*?<\/details>/)?.[0] || "";
assert.match(advancedVodFilters, /<strong>语言<\/strong>/);
assert.match(advancedVodFilters, /<strong>字母<\/strong>/);
assert.doesNotMatch(advancedVodFilters, /<strong>(?:地区|年份|排序)<\/strong>/);
const vodGridResultsPartial = readThemeFile("html/public/vod_grid_results.html");
function expandVodGridResults(pageurl, vodType) {
  return vodGridResultsPartial.replaceAll("[pageurl]", pageurl).replaceAll("[vod_type]", vodType);
}

const typePageSource = readThemeFile("html/vod/type.html");
assertRuntimeSeo(typePageSource, ["$obj.type_name", "$obj.type_key|default=''", "$obj.type_des|default=''"]);
const typePage = [typePageSource, vodFilterCommonPartial, expandVodGridResults("vod/type", "current")].join("\n");
assert.match(typePage, /\{include file="public\/head" seo_title=/);
assert.match(typePageSource, /\{include file="public\/vod_filter_common" \/\}/);
assert.match(typePageSource, /\{include file="public\/vod_grid_results" pageurl="vod\/type" vod_type="current" \/\}/);
assert.match(typePage, /\{maccms:vod num="24" paging="yes"/);
assert.match(typePage, /pageurl="vod\/type"/);
assert.doesNotMatch(typePage, /\$param\['by'\]/);
assert.match(typePage, /filter-panel category-filter/);
assert.match(typePageSource, /class="wrap page-title filter-page-title page-heading-compact"/);
assert.match(typePageSource, /data-filter-drawer/);
assert.match(typePage, /data-dynamic-vod-filters/);
assert.match(typePage, /data-filter-endpoint="\{:url\('pingfangdevice\/filters'\)\}"/);
assert.match(typePage, /data-filter-type-id="\{\$obj\.type_id\}"/);
assert.match(typePage, /data-current-area="\{\$param\.area\}"/);
assert.match(typePage, /data-current-year="\{\$param\.year\}"/);
assert.match(typePage, /data-current-lang="\{\$param\.lang\}"/);
assert.match(typePage, /data-filter-kind="area" data-filter-href-template="\{:mac_url_type\(\$obj,/);
assert.match(typePage, /data-filter-kind="year" data-filter-href-template="\{:mac_url_type\(\$obj,/);
assert.match(typePage, /data-filter-kind="lang" data-filter-href-template="\{:mac_url_type\(\$obj,/);
assert.match(typePage, /__PINGFANG_FILTER_VALUE__/);
assert.match(typePage, /class="channel-search"/);
assert.match(typePage, /class="filter-row filter-search-row"/);
assert.match(typePage, /action="\{:mac_url\('vod\/search'\)\}"/);
assert.match(typePage, /name="type" value="\{\$obj\.type_id\}"/);
assert.match(typePage, /placeholder="在\{\$obj\.type_name\}中搜索"/);
assert.match(typePage, /filter-row/);
assert.match(typePage, /filter-options/);
assert.match(typePage, /filter-actions/);
assert.match(typePage, /filter-reset/);
assert.match(typePage, />重置筛选</);
assert.match(typePage, /mac_url_type\(\$obj,\[\],'show'\)/);
assert.match(typePage, /\{maccms:type parent="'\.\$obj\['type_id'\]\.'" order="asc" by="sort" num="100" id="type"\}/);
assert.match(typePage, /mac_url_type\(\$type,\['area'=>\$param\['area'\][\s\S]*\],'show'\)/);
assert.match(typePage, /mac_url_type\(\$obj,\['area'=>\$param\['area'\][\s\S]*'by'=>'hits'\],'show'\)/);
assert.doesNotMatch(typePage, /<strong>子类<\/strong>/);
assert.equal((typePage.match(/<strong>类型<\/strong>/g) || []).length, 1);
assert.match(typePage, /<div class="filter-row">\s*<strong>类型<\/strong>/);
assert.doesNotMatch(typePage, /<div class="filter-row" data-filter-kind="area"[^\n]*>\s*<strong>类型<\/strong>/);
assert.match(typePage, /<strong>地区<\/strong>/);
assert.match(typePage, /<div class="filter-row" data-filter-kind="area"[^\n]*>\s*<strong>地区<\/strong>/);
assert.match(typePage, /data-filter-kind="area"/);
assert.match(typePage, /<strong>年份<\/strong>/);
assert.match(typePage, /data-filter-kind="year"/);
assert.match(typePage, /<strong>语言<\/strong>/);
assert.match(typePage, /data-filter-kind="lang"/);
assert.match(typePage, /<strong>字母<\/strong>/);
assert.match(typePage, /<strong>排序<\/strong>/);
assert.match(typePage, /\$obj\.type_extend\.area/);
assert.match(typePage, /\$obj\.parent\.type_extend\.area/);
assert.match(typePage, /\$maccms\.vod_extend_area/);
assert.match(typePage, /\$obj\.type_extend\.year/);
assert.match(typePage, /\$maccms\.vod_extend_year/);
assert.doesNotMatch(typePage, /\$obj\.type_extend\.class/);
assert.doesNotMatch(typePage, /\$obj\.parent\.type_extend\.class/);
assert.match(typePage, /\$obj\.type_extend\.lang/);
assert.match(typePage, /\$maccms\.vod_extend_lang/);
assert.match(typePage, /'area'=>\$vo2/);
assert.match(typePage, /data-filter-value="\{\$vo2\}"/);
assert.match(typePage, /'year'=>\$vo2/);
assert.doesNotMatch(typePage, /'class'=>\$vo2/);
assert.match(typePage, /'lang'=>\$vo2/);
assert.match(typePage, /\{if condition="\$param\['area'\] eq \$vo2"\} class="is-active" \{\/if\}/);
assert.match(typePage, /\{if condition="\$param\['lang'\] eq \$vo2"\} class="is-active" \{\/if\}/);
assert.ok(typePage.includes(`{maccms:foreach name=":explode(',','${fullLetterFilter}')" id="vo2"}`), "vod/type should render a complete letter filter");
assert.match(typePage, /\{if condition="\$param\['letter'\] eq \$vo2"\} class="is-active" \{\/if\}/);
assert.match(typePage, /'letter'=>\$vo2/);
assert.doesNotMatch(typePage, /\$param\['letter'\] eq 'Y'/);
assert.doesNotMatch(typePage, /'area'=>'中国大陆'/);
assert.doesNotMatch(typePage, /'lang'=>'国语'/);
assert.doesNotMatch(typePage, /'class'=>'剧情'/);
assert.doesNotMatch(typePage, /'year'=>'2026'/);
assert.match(typePage, /area="'\.\$param\['area'\]\.'"/);
assert.match(typePage, /lang="'\.\$param\['lang'\]\.'"/);
assert.match(typePage, /year="'\.\$param\['year'\]\.'"/);
assert.match(typePage, /letter="'\.\$param\['letter'\]\.'"/);
assert.match(typePage, /class="'\.\$param\['class'\]\.'"/);
assert.match(typePage, /\$param\.by eq 'hits'/);
assert.match(typePage, /\$param\.by eq 'score'/);
assert.match(typePage, /by="hits"/);
assert.match(typePage, /by="score"/);
assert.match(typePage, /by="time"/);
assert.match(typePageSource, /<span>按当前条件更新<\/span>/);
assert.doesNotMatch(typePageSource, /mac_data_count\(/);
assert.match(typePageSource, /class="vod-grid" data-empty-container data-empty-item="\.vod-card"/);
assert.match(typePage, /\{include file="public\/paging" \/\}/);

const showPageSource = readThemeFile("html/vod/show.html");
assertRuntimeSeo(showPageSource, ["$obj.type_name|default='影片库'", "$obj.type_key|default=''", "$obj.type_des|default=''"]);
assert.match(showPageSource, /<h1>\{\$pingfang_seo_title\|htmlspecialchars=ENT_QUOTES,'UTF-8',false\}<\/h1>/);
const showPage = [showPageSource, vodFilterCommonPartial, expandVodGridResults("vod/show", nonAdultVodTypeScope)].join("\n");
assert.match(showPageSource, /\{include file="public\/vod_filter_common" \/\}/);
assert.match(showPageSource, new RegExp(`\\{include file="public/vod_grid_results" pageurl="vod/show" vod_type="${nonAdultVodTypeScope}" \\/\\}`));
assert.match(vodGridResultsPartial, /pageurl="\[pageurl\]"/);
assert.match(vodGridResultsPartial, /type="\[vod_type\]"/);
assert.match(showPage, /data-dynamic-vod-filters/);
assert.match(showPageSource, /class="wrap page-title filter-page-title page-heading-compact"/);
assert.match(showPageSource, /data-filter-drawer/);
assert.match(showPage, /data-filter-endpoint="\{:url\('pingfangdevice\/filters'\)\}"/);
assert.match(showPage, /data-filter-type-id="\{\$obj\.type_id\}"/);
assert.match(showPage, /data-current-area="\{\$param\.area\}"/);
assert.match(showPage, /data-current-year="\{\$param\.year\}"/);
assert.match(showPage, /data-current-lang="\{\$param\.lang\}"/);
assert.match(showPage, /data-filter-kind="area" data-filter-href-template="\{:mac_url_type\(\$obj,/);
assert.match(showPage, /data-filter-kind="year" data-filter-href-template="\{:mac_url_type\(\$obj,/);
assert.match(showPage, /data-filter-kind="lang" data-filter-href-template="\{:mac_url_type\(\$obj,/);
assert.match(showPage, /__PINGFANG_FILTER_VALUE__/);
assert.match(showPage, /class="channel-search"/);
assert.match(showPage, /class="filter-row filter-search-row"/);
assert.match(showPage, /action="\{:mac_url\('vod\/search'\)\}"/);
assert.match(showPage, /name="type" value="\{\$obj\.type_id\}"/);
assert.match(showPage, /placeholder="在影片库中搜索"/);
assert.match(showPage, /filter-actions/);
assert.match(showPage, /filter-reset/);
assert.match(showPage, />重置筛选</);
assert.match(showPage, /\$obj\.type_pid gt 0/);
assert.match(showPage, /mac_url_type\(\$obj\.parent,\[\],'show'\)/);
assert.match(showPage, /mac_url_type\(\$obj,\[\],'show'\)/);
assert.match(showPage, /\{maccms:type parent="'\.\$obj\['type_pid'\]\.'" order="asc" by="sort" num="100" id="type"\}/);
assert.match(showPage, /\{maccms:type parent="'\.\$obj\['type_id'\]\.'" order="asc" by="sort" num="100" id="type"\}/);
assert.match(showPage, /mac_url_type\(\$type,\['area'=>\$param\['area'\][\s\S]*\],'show'\)/);
assert.match(showPage, /mac_url_type\(\$obj,\['area'=>\$param\['area'\][\s\S]*'by'=>'hits'\],'show'\)/);
assert.doesNotMatch(showPage, /<strong>子类<\/strong>/);
assert.equal((showPage.match(/<strong>类型<\/strong>/g) || []).length, 1);
assert.match(showPage, /<div class="filter-row">\s*<strong>类型<\/strong>/);
assert.doesNotMatch(showPage, /<div class="filter-row" data-filter-kind="area"[^\n]*>\s*<strong>类型<\/strong>/);
assert.match(showPage, /<strong>地区<\/strong>/);
assert.match(showPage, /<div class="filter-row" data-filter-kind="area"[^\n]*>\s*<strong>地区<\/strong>/);
assert.match(showPage, /data-filter-kind="area"/);
assert.match(showPage, /<strong>年份<\/strong>/);
assert.match(showPage, /data-filter-kind="year"/);
assert.match(showPage, /<strong>语言<\/strong>/);
assert.match(showPage, /data-filter-kind="lang"/);
assert.match(showPage, /<strong>字母<\/strong>/);
assert.match(showPage, /\$obj\.type_extend\.area/);
assert.match(showPage, /\$obj\.parent\.type_extend\.area/);
assert.match(showPage, /\$maccms\.vod_extend_area/);
assert.match(showPage, /\$obj\.type_extend\.year/);
assert.match(showPage, /\$maccms\.vod_extend_year/);
assert.doesNotMatch(showPage, /\$obj\.type_extend\.class/);
assert.doesNotMatch(showPage, /\$obj\.parent\.type_extend\.class/);
assert.match(showPage, /\$obj\.type_extend\.lang/);
assert.match(showPage, /\$maccms\.vod_extend_lang/);
assert.match(showPage, /'area'=>\$vo2/);
assert.match(showPage, /data-filter-value="\{\$vo2\}"/);
assert.match(showPage, /'year'=>\$vo2/);
assert.doesNotMatch(showPage, /'class'=>\$vo2/);
assert.match(showPage, /'lang'=>\$vo2/);
assert.doesNotMatch(showPage, /'area'=>'中国大陆'/);
assert.doesNotMatch(showPage, /'lang'=>'国语'/);
assert.doesNotMatch(showPage, /'class'=>'剧情'/);
assert.doesNotMatch(showPage, /'year'=>'2026'/);
assert.match(showPage, /'area'=>\$param\['area'\]/);
assert.match(showPage, /'lang'=>\$param\['lang'\]/);
assert.match(showPage, /'year'=>\$param\['year'\]/);
assert.match(showPage, /'letter'=>\$param\['letter'\]/);
assert.match(showPage, /'class'=>\$param\['class'\]/);
assert.ok(showPage.includes(`{maccms:foreach name=":explode(',','${fullLetterFilter}')" id="vo2"}`), "vod/show should render a complete letter filter");
assert.match(showPage, /\{if condition="\$param\['letter'\] eq \$vo2"\} class="is-active" \{\/if\}/);
assert.match(showPage, /'letter'=>\$vo2/);
assert.doesNotMatch(showPage, /\$param\['letter'\] eq 'Y'/);
assert.doesNotMatch(showPage, /\$param\['by'\]/);
assert.match(showPage, /'by'=>'time'/);
assert.match(showPage, /'by'=>'hits'/);
assert.match(showPage, /'by'=>'score'/);
assert.match(showPage, /\$param\.by eq 'hits'/);
assert.match(showPage, /\$param\.by eq 'score'/);
assert.match(showPage, /area="'\.\$param\['area'\]\.'"/);
assert.match(showPage, /lang="'\.\$param\['lang'\]\.'"/);
assert.match(showPage, /year="'\.\$param\['year'\]\.'"/);
assert.match(showPage, /letter="'\.\$param\['letter'\]\.'"/);
assert.match(showPage, /class="'\.\$param\['class'\]\.'"/);
assert.match(showPage, /by="hits"/);
assert.match(showPage, /by="score"/);
assert.match(showPage, /by="time"/);
assert.match(showPage, /pageurl="vod\/show"/);
assert.match(showPageSource, /class="vod-grid" data-empty-container data-empty-item="\.vod-card"/);
assert.match(vodGridResultsPartial, /class="content-empty-state" data-empty-state hidden role="status"/);
assert.match(vodGridResultsPartial, /暂无符合条件的影片/);
for (const sortField of ["hits", "score", "time"]) {
  assert.match(
    showPage,
    new RegExp(`\\{maccms:vod num="24" paging="yes" pageurl="vod/show" type="${nonAdultVodTypeScope}"[\\s\\S]*order="desc" by="${sortField}" id="vo"\\}`)
  );
}
assert.doesNotMatch(showPage, /\{maccms:vod[^}]*pageurl="vod\/show"[^}]*type="all"/);

const searchPage = readThemeFile("html/vod/search.html");
assertRuntimeSeo(searchPage, ["$param.wd|default='搜索结果'", "$param.wd|default=''", "$param.wd|default=''"]);
assert.match(searchPage, /<h1>\{\$pingfang_seo_title\|htmlspecialchars=ENT_QUOTES,'UTF-8',false\}<\/h1>/);
assert.match(searchPage, /\{maccms:vod num="20" paging="yes" pageurl="vod\/search"/);
assert.match(searchPage, /loading="lazy" decoding="async" width="160" height="240"/);
assert.equal((searchPage.match(/data-empty-container data-empty-item="\.list-item"/g) || []).length, 2);
assert.equal((searchPage.match(/data-empty-state hidden role="status"/g) || []).length, 2);
assert.match(searchPage, /没有找到相关影片/);
assert.doesNotMatch(searchPage, /class="hot-search-panel search-hot-panel"/);
assert.doesNotMatch(searchPage, /\$maccms\.search_hot/);
assert.doesNotMatch(searchPage, /mac_url\('vod\/search',\['wd'=>\$vo2\]\)/);

const baseFoundationStyle = readThemeFile("css/base.css");
const coreStyle = readThemeFile("css/style.css");
const baseStyle = `${baseFoundationStyle}\n${coreStyle}`;
const themeFoundationStyle = readThemeFile("css/themes-foundation.css");
const optionalThemeStyle = readThemeFile("css/themes.css");
const gamesStyle = readThemeFile("css/games.css");
const responsiveStyle = readThemeFile("css/responsive.css");
const performanceStyle = `${baseStyle}\n${responsiveStyle}`;
assert.match(performanceStyle, /@supports \(content-visibility: auto\)/);
assert.match(performanceStyle, /content-visibility: auto;/);
assert.match(performanceStyle, /contain-intrinsic-size: auto 520px;/);
assert.match(performanceStyle, /\.banner-priority-image\s*\{/);
assert.match(performanceStyle, /min-height: clamp\(360px, 48svh, 400px\)/);
assert.match(performanceStyle, /\.filter-drawer-sheet/);
assert.match(performanceStyle, /\.episode-drawer-head/);
assert.match(performanceStyle, /body\.filter-drawer-open/);
assert.match(performanceStyle, /body\.episode-drawer-open/);
assert.match(performanceStyle, /grid-template-columns: 116px minmax\(0, 1fr\)/);
assert.doesNotMatch(performanceStyle, /transition:\s*all/);
assert.doesNotMatch(baseStyle, /\/\* Member game hub \*\//);
assert.doesNotMatch(baseStyle, /\/\* Theme-specific login treatments \*\//);
assert.doesNotMatch(baseStyle, /:where\(html\[data-theme="blue-pink-purple"\]/);
assert.doesNotMatch(baseStyle, /\/\* Core mobile experience: compact first screens and progressive drawers\. \*\//);
assert.match(themeFoundationStyle, /html\[data-theme="poster-magazine"\]/);
assert.match(themeFoundationStyle, /html\[data-theme="blue-pink-purple"\]/);
assert.match(optionalThemeStyle, /html\[data-theme="dunhuang-caisson"\]/);
assert.match(optionalThemeStyle, /html\[data-theme="digital-particles"\]/);
assert.match(optionalThemeStyle, /html\[data-theme="pixel-frog"\]/);
assert.match(optionalThemeStyle, /Fusion Pixel PFV/);
assert.match(gamesStyle, /\/\* Member game hub \*\//);
assert.match(gamesStyle, /\.game-2048/);
assert.match(gamesStyle, /\.blockrain-shell/);
assert.match(gamesStyle, /\.bamboo-cicada-arena/);
assert.match(responsiveStyle, /\/\* Core mobile experience: compact first screens and progressive drawers\. \*\//);
assert.match(searchPage, /class="wrap filter-panel category-filter search-filter-panel"/);
assert.match(searchPage, /class="wrap page-title filter-page-title"/);
assert.match(searchPage, /data-filter-drawer/);
assert.match(searchPage, /<strong>频道<\/strong>/);
assert.match(searchPage, /mac_url\('vod\/search',\['wd'=>\$param\['wd'\]\]\)/);
assert.match(searchPage, /\{maccms:type ids="parent" order="asc" by="sort" mid="1" num="20" id="type"\}/);
assert.match(searchPage, /mac_url\('vod\/search',\['wd'=>\$param\['wd'\],'type'=>\$type\['type_id'\]\]\)/);
assert.match(searchPage, /\{maccms:type ids="'\.\$param\['type'\]\.'" id="current"\}/);
assert.match(searchPage, /\$current\.type_id eq \$type\.type_id or \$current\.type_pid eq \$type\.type_id/);
assert.match(searchPage, /<strong>类型<\/strong>/);
assert.match(searchPage, /\{if condition="\$current\.type_pid gt 0"\}/);
assert.match(searchPage, /\{maccms:type parent="'\.\$current\['type_pid'\]\.'" order="asc" by="sort" id="child"\}/);
assert.match(searchPage, /\{maccms:type parent="'\.\$current\['type_id'\]\.'" order="asc" by="sort" id="child"\}/);
assert.match(searchPage, /mac_url\('vod\/search',\['wd'=>\$param\['wd'\],'type'=>\$child\['type_id'\]\]\)/);
assert.doesNotMatch(searchPage, /'parent'=>/);
assert.match(searchPage, /\{if condition="\$current\.type_id eq \$child\.type_id"\} class="is-active" \{\/if\}/);
assert.match(searchPage, /type="'\.\$current\['type_id'\]\.'"/);
assert.doesNotMatch(searchPage, /type="'\.\$param\['type/);

const vodCardPartial = readThemeFile("html/public/vod_card.html");
assert.match(vodCardPartial, /class="vod-card"/);
assert.match(vodCardPartial, /mac_url_vod_detail/);
assert.match(vodCardPartial, /score-badge/);
assert.match(vodCardPartial, /card-meta/);
assert.doesNotMatch(vodCardPartial, /vod_actor/);
assert.doesNotMatch(vodCardPartial, /主演待更新/);

const diggPartial = readThemeFile("html/public/digg.html");
assert.match(diggPartial, /digg-panel/);
assert.match(diggPartial, /vod_up/);
assert.match(diggPartial, /vod_down/);
assert.equal((diggPartial.match(/aria-live="polite"/g) || []).length, 2);

const scorePartial = readThemeFile("html/public/score.html");
assert.match(scorePartial, /score-panel/);
assert.match(scorePartial, /vod_score/);
assert.match(scorePartial, /<span class="interaction-label">评分<\/span>/);
assert.match(scorePartial, /暂无评分/);
assert.doesNotMatch(scorePartial, /豆瓣/);
assert.doesNotMatch(scorePartial, /vod_score_num/);

const starPartial = readThemeFile("html/public/star.html");
assert.match(starPartial, /star-panel/);
assert.match(starPartial, /vod_score/);
assert.match(starPartial, /暂无评分/);
assert.doesNotMatch(starPartial, /豆瓣/);

for (const ratingTemplate of [index, vodCardPartial, scorePartial, starPartial]) {
  assert.match(ratingTemplate, /is_numeric\(\$(?:vo|obj)\['vod_score'\]\)/);
  assert.match(ratingTemplate, /round\(\$(?:vo|obj)\['vod_score'\], 1\) gt 0/);
  assert.match(ratingTemplate, /\['vod_score'\] elt 10/);
  assert.match(ratingTemplate, /vod_score\|number_format=1/);
  assert.doesNotMatch(ratingTemplate, /vod_score\|mac_default='0\.0'/);
}
assert.doesNotMatch(vodCardPartial, /vod_remarks\|mac_default/);
assert.match(vodCardPartial, /title="\{\$vo\.vod_name\}" aria-label="查看\{\$vo\.vod_name\}详情"/);
for (const statusTemplate of [index, vodCardPartial, detail]) {
  assert.match(statusTemplate, /\{if condition="trim\(\(string\) \$(?:vo|obj)\['vod_remarks'\]\) neq ''"\}<(?:em class="quality-badge"|span)>/);
  assert.doesNotMatch(statusTemplate, /vod_remarks\|mac_default='高清'/);
}

const style = [baseFoundationStyle, themeFoundationStyle, coreStyle, optionalThemeStyle, gamesStyle, responsiveStyle].join("\n");
assert.match(style, /\.multiplayer-page \[hidden\]\s*\{\s*display: none !important;/);
const appScript = readThemeFile("js/app.js");
const dunhuangAssets = [
  readThemeFile("images/dunhuang/caisson-frame.svg"),
  readThemeFile("images/dunhuang/caisson-frame-mobile.svg"),
  readThemeFile("images/dunhuang/channel-vault.svg"),
  readThemeFile("images/dunhuang/emblem.svg"),
  readThemeFile("images/dunhuang/pearl-band.svg"),
  readThemeFile("images/dunhuang/rosette-divider.svg"),
  readThemeFile("images/dunhuang/scrolling-vine-band.svg"),
  readThemeFile("images/dunhuang/wave-cloud-corner.svg")
];
const pixelAssets = [
  readThemeFile("images/pixel/pixel-border.svg"),
  readThemeFile("images/pixel/frog-emblem.svg"),
  readThemeFile("images/pixel/icon-close.svg"),
  readThemeFile("images/pixel/icon-enter.svg"),
  readThemeFile("images/pixel/icon-eye.svg"),
  readThemeFile("images/pixel/icon-lock.svg"),
  readThemeFile("images/pixel/icon-play.svg"),
  readThemeFile("images/pixel/icon-refresh.svg"),
  readThemeFile("images/pixel/icon-search.svg"),
  readThemeFile("images/pixel/icon-shield.svg"),
  readThemeFile("images/pixel/icon-user.svg"),
  readThemeFile("images/pixel/pixel-grid.svg")
];
const pixelFontLicense = readThemeFile("css/fonts/FUSION-PIXEL-OFL-1.1.txt");
const canvasConfettiLicense = readThemeFile("js/CANVAS-CONFETTI-ISC.txt");
const canvasConfettiScript = readThemeFile("js/canvas-confetti.min.js");
const visualRootRule = [...style.matchAll(/(?:^|\n):root\s*\{[\s\S]*?\}/g)].map((match) => match[0]).find((rule) => /--cinema-canvas/.test(rule)) || "";
const pageStarsRule = extractCssRule(style, "body::before");
const headerSearchInputFocusRule = extractCssRule(style, ".header-search input:focus-visible");
const filterOptionsRule = extractCssRule(style, ".filter-options");
const dynamicFilterOptionsRule = extractCssRule(style, '.filter-row[data-filter-kind] .filter-options');
const sharedGlassSurfaceRule = style.match(/\.filter-panel,\n\.episode-box,\n\.detail-panel,\n\.system-box,\n\.device-panel,\n\.favorite-toolbar,\n\.record-toolbar,\n\.comment-layout \.system-box\s*\{[^}]*\}/)?.[0] || "";
const auroraCinemaRule = optionalThemeStyle.match(/html\[data-theme="blue-pink-purple"\],\nhtml\[data-theme="aurora-glass"\]\s*\{[^}]*\}/)?.[0] || "";
const posterRootRule = extractCssRule(themeFoundationStyle, 'html[data-theme="poster-magazine"]');
const posterHeroGridRule = extractCssRule(themeFoundationStyle, 'html[data-theme="poster-magazine"] .hero-grid');
const posterHeroCarouselRule = extractCssRule(themeFoundationStyle, 'html[data-theme="poster-magazine"] .hero-carousel');
const posterHeroRankRule = extractCssRule(themeFoundationStyle, 'html[data-theme="poster-magazine"] .hero-rank');
const posterRankListRule = extractCssRule(themeFoundationStyle, 'html[data-theme="poster-magazine"] .rank-list');
const posterShelfRailRule = extractCssRule(themeFoundationStyle, 'html[data-theme="poster-magazine"] .home-shelf-rail');
const posterShelfCardRule = extractCssRule(themeFoundationStyle, 'html[data-theme="poster-magazine"] .home-shelf-card');
const posterShelfFirstCardRule = extractCssRule(themeFoundationStyle, 'html[data-theme="poster-magazine"] .home-shelf-card:first-child');
const posterShelfPosterRule = extractCssRule(themeFoundationStyle, 'html[data-theme="poster-magazine"] .home-shelf-poster');
const auroraLoginPanelRule = extractCssRule(optionalThemeStyle, 'html[data-theme="blue-pink-purple"] .login-panel');
const terminalRootRule = extractCssRule(optionalThemeStyle, 'html[data-theme="digital-particles"]');
const screenTextureRule = extractCssRule(optionalThemeStyle, 'html:is([data-theme="poster-magazine"], [data-theme="digital-particles"]) body::before');
const playerShellRule = [...style.matchAll(/(?:^|\n)\.player-shell\s*\{[^}]*\}/g)].map((match) => match[0]).find((rule) => /aspect-ratio/.test(rule)) || "";
const playerMediaRule = style.match(/\.player-shell #MacPlayer,[\s\S]*?\.player-shell object\s*\{[^}]*\}/)?.[0] || "";
const playerMacRule = extractCssRule(style, ".player-shell #MacPlayer");
const playerMacChildrenRule = extractCssRule(style, ".player-shell #MacPlayer > *");
const rootRule = style.match(/:root\s*\{[\s\S]*?\}/)?.[0] || "";
const siteHeaderRule = style.match(/\.site-header\s*\{[\s\S]*?\}/)?.[0] || "";
const userDropdownRule = style.match(/\.user-dropdown\s*\{[\s\S]*?\}/)?.[0] || "";
const navigationBorderRule = style.match(/\.site-nav a,\n\.history-link,[\s\S]*?\.filter-panel a\s*\{[\s\S]*?\}/)?.[0] || "";
const interactiveHoverRule = style.match(/\.site-nav a:hover,[\s\S]*?\.filter-panel a:hover\s*\{[\s\S]*?\}/)?.[0] || "";
const selectedBorderRule = style.match(/\.site-nav a\[aria-current="page"\],[\s\S]*?\.page-state\s*\{[\s\S]*?\}/)?.[0] || "";
const focusBorderRule = style.match(/a:focus-visible,[\s\S]*?\.user-dropdown a:focus-visible\s*\{[\s\S]*?\}/)?.[0] || "";
const fieldFocusRule = style.match(/\.header-search:focus-within,[\s\S]*?\.page-jump-input:focus-visible\s*\{[\s\S]*?\}/)?.[0] || "";
const heroGridRule = style.match(/\.hero-grid\s*\{[\s\S]*?\}/)?.[0] || "";
const heroCarouselRule = style.match(/\.hero-carousel\s*\{[\s\S]*?\}/)?.[0] || "";
const heroCarouselAfterRule = style.match(/\.hero-carousel::after\s*\{[\s\S]*?\}/)?.[0] || "";
const bannerTrackRule = style.match(/\.banner-track\s*\{[\s\S]*?\}/)?.[0] || "";
const bannerBgBeforeRule = style.match(/\.hero-carousel\[data-banner-iridescence="true"\] \.banner-bg::before\s*\{[\s\S]*?\}/)?.[0] || "";
const bannerBgAfterRule = style.match(/\.banner-bg::after\s*\{[\s\S]*?\}/)?.[0] || "";
const heroRankRule = style.match(/\.hero-rank\s*\{[\s\S]*?\}/)?.[0] || "";
const heroRankBeforeRule = style.match(/\.hero-rank::before\s*\{[\s\S]*?\}/)?.[0] || "";
const heroRankHeadRule = style.match(/\.hero-rank \.section-head\s*\{[\s\S]*?\}/)?.[0] || "";
const rankRefreshRule = style.match(/\.rank-refresh\s*\{[\s\S]*?\}/)?.[0] || "";
const rankItemRule = style.match(/\.rank-item\s*\{[\s\S]*?\}/)?.[0] || "";
const rankFirstItemRule = style.match(/\.hero-rank \.rank-item:first-of-type\s*\{[\s\S]*?\}/)?.[0] || "";
const rankFirstIndexRule = style.match(/\.hero-rank \.rank-item:first-of-type \.rank-index\s*\{[\s\S]*?\}/)?.[0] || "";
const rankIndexRule = style.match(/(?:^|\n)\.rank-index\s*\{[\s\S]*?\}/)?.[0] || "";
const rankThumbRule = style.match(/\.rank-thumb\s*\{[\s\S]*?\}/)?.[0] || "";
const rankThumbImgRule = style.match(/\.rank-thumb img\s*\{[\s\S]*?\}/)?.[0] || "";
const rankBodyRule = style.match(/(?:^|\n)\.rank-body\s*\{[\s\S]*?\}/)?.[0] || "";
const rankMetaRule = style.match(/\.rank-meta\s*\{[\s\S]*?\}/)?.[0] || "";
const rankScoreRule = style.match(/\.rank-score\s*\{[\s\S]*?\}/)?.[0] || "";
const heroSlideRule = style.match(/\.hero-slide\s*\{[\s\S]*?\}/)?.[0] || "";
const activeHeroSlideRule = style.match(/\.hero-slide\.is-active\s*\{[\s\S]*?\}/)?.[0] || "";
const bannerContentRule = style.match(/\.banner-content\s*\{[\s\S]*?\}/)?.[0] || "";
const bannerCopyRule = style.match(/\.banner-copy\s*\{[\s\S]*?\}/)?.[0] || "";
const bannerTitleRule = style.match(/\.banner-copy strong\s*\{[\s\S]*?\}/)?.[0] || "";
const bannerExcerptRule = style.match(/\.banner-copy small\s*\{[\s\S]*?\}/)?.[0] || "";
const bannerControlsRule = style.match(/\.banner-controls\s*\{[\s\S]*?\}/)?.[0] || "";
const bannerControlsBeforeRule = style.match(/\.banner-controls::before\s*\{[\s\S]*?\}/)?.[0] || "";
const bannerDotRule = style.match(/\.banner-dot\s*\{[\s\S]*?\}/)?.[0] || "";
const bannerDotAfterRule = style.match(/\.banner-dot::after\s*\{[\s\S]*?\}/)?.[0] || "";
const bannerDotActiveRule = style.match(/\.banner-dot\.is-active\s*\{[\s\S]*?\}/)?.[0] || "";
const bannerDotActiveAfterRule = style.match(/\.banner-dot\.is-active::after\s*\{[\s\S]*?\}/)?.[0] || "";
const pageHeadingRule = style.match(/\.hero-copy h1,[\s\S]*?\.player-head h1\s*\{[\s\S]*?\}/)?.[0] || "";
const rankListTitleRule = style.match(/\.rank-item strong,[\s\S]*?\.list-item strong\s*\{[\s\S]*?\}/)?.[0] || "";
const vodCardTitleRule = style.match(/\.vod-card strong\s*\{[\s\S]*?\}/)?.[0] || "";
const vodCardRule = style.match(/\.vod-card\s*\{[\s\S]*?\}/)?.[0] || "";
const vodCardMetaRule = style.match(/\.card-meta\s*\{[\s\S]*?\}/)?.[0] || "";
const vodCardMetaChipRule = style.match(/\.card-meta span\s*\{[\s\S]*?\}/)?.[0] || "";
const posterRemarkRule = style.match(/\.poster em,\n\.poster \.quality-badge,[\s\S]*?\.detail-poster span\s*\{[\s\S]*?\}/)?.[0] || "";
const categoryMainTitleRule = style.match(/\.category-main span\s*\{[\s\S]*?\}/)?.[0] || "";
const categoryChildLinkRule = style.match(/\.category-children a\s*\{[\s\S]*?\}/)?.[0] || "";
const loginTouchLinkRule = style.match(/\.login-options a,\n\.login-register a\s*\{[\s\S]*?\}/)?.[0] || "";
const gameSourceLinkRule = extractCssRule(style, ".game-source-link");
const timelineTitleRule = style.match(/\.timeline-card strong\s*\{[\s\S]*?\}/)?.[0] || "";
const episodeLinkRule = style.match(/\.episode-grid a\s*\{[\s\S]*?\}/)?.[0] || "";
const episodeActiveRule = style.match(/\.episode-grid a:hover,[\s\S]*?\.episode-grid a\.is-active\s*\{[\s\S]*?\}/)?.[0] || "";
const playerToolbarTextRule = style.match(/\.player-toolbar span\s*\{[\s\S]*?\}/)?.[0] || "";
const downloadTitleRule = style.match(/\.download-list strong\s*\{[\s\S]*?\}/)?.[0] || "";
const recordTitleRule = [...style.matchAll(/(?:^|\n)\.record-title\s*\{[\s\S]*?\}/g)].map((match) => match[0]).find((rule) => /overflow/.test(rule)) || "";
const systemBoxTitleRule = style.match(/\.system-box h1\s*\{[\s\S]*?\}/)?.[0] || "";
const contentBodyWrapRule = style.match(/\.hero-copy p,[\s\S]*?\.summary\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfRule = style.match(/(?:^|\n)\.home-shelf\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfHeadRule = style.match(/\.home-shelf-head\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfTabsRule = style.match(/\.home-shelf-tabs\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfTabsActiveRule = style.match(/\.home-shelf-tabs button\.is-active\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfRailRule = style.match(/\.home-shelf-rail\s*\{[\s\S]*?\}/)?.[0] || "";
const hiddenHomeShelfRailRule = style.match(/\.home-shelf-rail\[hidden\]\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfCardRule = style.match(/(?:^|\n)\.home-shelf-card\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfCardBeforeRule = style.match(/\.home-shelf-card::before\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfCardHoverRule = style.match(/\.home-shelf-card:hover\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfPosterRule = style.match(/\.home-shelf-poster\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfPosterImgRule = style.match(/\.home-shelf-poster img\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfPosterHoverRule = style.match(/\.home-shelf-card:hover \.home-shelf-poster\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfPosterImgHoverRule = style.match(/\.home-shelf-card:hover \.home-shelf-poster img\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfBadgeRule = style.match(/\.home-shelf-poster em\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfBodyRule = style.match(/\.home-shelf-body\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfTitleRule = style.match(/\.home-shelf-body strong\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfMetaRule = style.match(/\.home-shelf-body small\s*\{[\s\S]*?\}/)?.[0] || "";
const posterScoreRule = [...style.matchAll(/\.poster \.score-badge,\n\.home-shelf-poster \.score-badge\s*\{[\s\S]*?\}/g)].map((match) => match[0]).find((rule) => /top:/.test(rule)) || "";
const homeShelfFeaturedBodyRule = style.match(/\.home-shelf-card\.is-featured \.home-shelf-body\s*\{[\s\S]*?\}/)?.[0] || "";
const homeShelfFeaturedTextRule =
  style.match(/\.home-shelf-card\.is-featured \.home-shelf-body strong,\n\.home-shelf-card\.is-featured \.home-shelf-body small\s*\{[\s\S]*?\}/)?.[0] || "";
const mobilePlayerToolbarButtonRule =
  [...style.matchAll(/\.player-toolbar-actions \.ghost-btn\s*\{[^}]*\}/g)].map((match) => match[0]).find((rule) => /text-align: center/.test(rule)) || "";
assert.match(appScript, /themeStorageKey = "pingfang_theme"/);
assert.match(appScript, /function ensureThemeStyles\(theme\)/);
assert.match(appScript, /data-theme-foundation-stylesheet/);
assert.match(appScript, /data-theme-stylesheet/);
assert.match(appScript, /ensureThemeStyles\(theme\)\.then\(function \(\) \{[\s\S]*applyTheme\(theme, true\)/);
assert.match(appScript, /validThemes = \{[\s\S]*"blue-pink-purple": true/);
assert.match(appScript, /"poster-magazine": true/);
assert.match(appScript, /"dunhuang-caisson": true/);
assert.match(appScript, /"digital-particles": true/);
assert.match(appScript, /"pixel-frog": true/);
assert.match(appScript, /theme-transitioning/);
assert.match(appScript, /document\.documentElement\.setAttribute\("data-theme", theme\)/);
assert.match(appScript, /document\.documentElement\.removeAttribute\("data-theme"\)/);
assert.match(appScript, /window\.localStorage\.setItem\(themeStorageKey, theme\)/);
assert.match(appScript, /window\.localStorage\.removeItem\(themeStorageKey\)/);
assert.match(appScript, /window\.confetti/);
assert.match(appScript, /data-pixel-confetti-src/);
assert.match(appScript, /function loadPixelThemeConfetti\(\)/);
assert.match(appScript, /document\.createElement\("script"\)/);
assert.match(appScript, /loadPixelThemeConfetti\(\)\.then/);
assert.match(appScript, /shapes: \["square"\]/);
assert.match(appScript, /disableForReducedMotion: true/);
assert.match(appScript, /gravity: 0/);
assert.match(appScript, /prefersReducedMotion\(\)/);
assert.match(appScript, /initThemeSwitchers\(document\)/);
assert.match(style, /\.theme-switcher/);
assert.match(style, /\.theme-switcher-menu/);
assert.match(style, /\.theme-switcher-menu\[hidden\]\s*\{[\s\S]*display: none/);
assert.match(style, /\.theme-option/);
assert.match(style, /\.theme-option-swatch/);
assert.match(style, /\.theme-option-swatch-cyberpunk/);
assert.match(style, /\.theme-option-swatch-dunhuang/);
assert.match(style, /\.theme-option-swatch-terminal/);
assert.match(style, /\.theme-option-swatch-pixel/);
assert.match(style, /\.theme-option\.is-active/);
assert.match(style, /html\[data-theme="poster-magazine"\]/);
assert.match(style, /html\[data-theme="dunhuang-caisson"\]/);
assert.match(style, /html\[data-theme="digital-particles"\]/);
assert.match(style, /html\[data-theme="pixel-frog"\]/);
assert.match(auroraLoginPanelRule, /border-radius: 28px/);
assert.match(auroraLoginPanelRule, /--login-edge-paint:/);
assert.match(posterRootRule, /--bg: #0a0a12;[\s\S]*--accent: #ff2bd6;[\s\S]*--accent-2: #00f0ff;[\s\S]*--gold: #fcee09;/);
assert.match(themeFoundationStyle, /clip-path: polygon\(var\(--cyber-cut\)/);
assert.match(themeFoundationStyle, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*html\[data-theme="poster-magazine"\][^{]+\{\s*animation: cyberpunk-glitch/);
assert.match(terminalRootRule, /--bg: #0c0f0a;[\s\S]*--text: #33ff66;[\s\S]*--accent: #ffb000;/);
assert.match(terminalRootRule, /--radius: 0;[\s\S]*--theme-mono: "IBM Plex Mono"/);
assert.match(optionalThemeStyle, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*html\[data-theme="digital-particles"\][^{]+\{\s*animation: terminal-cursor/);
assert.match(screenTextureRule, /background: var\(--theme-screen\);[\s\S]*animation: none;/);
assert.match(style, /html\[data-theme="blue-pink-purple"\] \.login-submit\s*\{/);
assert.match(style, /images\/dunhuang\/emblem\.svg/);
assert.match(style, /images\/dunhuang\/caisson-frame\.svg/);
assert.match(style, /images\/dunhuang\/caisson-frame-mobile\.svg/);
assert.match(style, /images\/dunhuang\/channel-vault\.svg/);
assert.match(style, /images\/dunhuang\/pearl-band\.svg/);
assert.match(style, /images\/dunhuang\/rosette-divider\.svg/);
assert.match(style, /images\/dunhuang\/scrolling-vine-band\.svg/);
assert.match(style, /images\/dunhuang\/wave-cloud-corner\.svg/);
dunhuangAssets.forEach((asset) => {
  assert.match(asset, /<svg[^>]+viewBox=/);
  assert.doesNotMatch(asset, /<script|javascript:|(?:href|src)=["']https?:\/\//i);
});
assert.match(style, /images\/pixel\/frog-emblem\.svg/);
assert.match(style, /images\/pixel\/pixel-grid\.svg/);
assert.match(style, /images\/pixel\/pixel-border\.svg/);
assert.match(style, /images\/pixel\/icon-close\.svg/);
assert.match(style, /images\/pixel\/icon-enter\.svg/);
assert.match(style, /images\/pixel\/icon-eye\.svg/);
assert.match(style, /images\/pixel\/icon-lock\.svg/);
assert.match(style, /images\/pixel\/icon-play\.svg/);
assert.match(style, /images\/pixel\/icon-refresh\.svg/);
assert.match(style, /images\/pixel\/icon-search\.svg/);
assert.match(style, /images\/pixel\/icon-shield\.svg/);
assert.match(style, /images\/pixel\/icon-user\.svg/);
assert.match(style, /@font-face\s*\{[\s\S]*font-family: "Fusion Pixel PFV"/);
assert.match(style, /url\("fonts\/fusion-pixel-12px-proportional-zh-hans\.woff2"\) format\("woff2"\)/);
assert.match(style, /font-display: swap/);
assert.match(style, /border-image: url\("\.\.\/images\/pixel\/pixel-border\.svg"\) 4 \/ 4px \/ 0 round/);
assert.match(style, /html\[data-theme="pixel-frog"\] \.login-panel\s*\{[^}]*min-height: 0/);
assert.match(style, /html\[data-theme="pixel-frog"\] \.login-pixel-pass\s*\{/);
assert.match(style, /html\[data-theme="pixel-frog"\] \.login-edge-glow,[\s\S]*\.login-glass-highlight\s*\{[^}]*display: none/);
assert.match(style, /html\[data-theme="pixel-frog"\] \.login-icon-user\s*\{[^}]*icon-user\.svg/);
assert.match(style, /html\[data-theme="pixel-frog"\] \.login-icon-lock\s*\{[^}]*icon-lock\.svg/);
assert.match(style, /html\[data-theme="pixel-frog"\] \.login-icon-shield\s*\{[^}]*icon-shield\.svg/);
assert.match(style, /html\[data-theme="pixel-frog"\] \.login-icon-eye\s*\{[^}]*icon-eye\.svg/);
assert.match(style, /html\[data-theme="pixel-frog"\] \.login-icon-refresh\s*\{[^}]*icon-refresh\.svg/);
assert.match(style, /html\[data-theme="pixel-frog"\] \.login-submit::before\s*\{[^}]*icon-enter\.svg/);
assert.match(style, /html\[data-theme="pixel-frog"\]\.theme-transitioning::before\s*\{[\s\S]*animation: none/);
assert.match(style, /@media \(prefers-reduced-motion: reduce\)[\s\S]*pixel-frog/);
pixelAssets.forEach((asset) => {
  assert.match(asset, /<svg[^>]+viewBox=/);
  assert.doesNotMatch(asset, /<script|javascript:|(?:href|src)=["']https?:\/\//i);
});
assert.match(pixelFontLicense, /SIL OPEN FONT LICENSE Version 1\.1/);
assert.match(canvasConfettiLicense, /ISC License/);
assert.match(canvasConfettiScript, /confetti/);
assert.ok(statSync(path.join(themeRoot, "css/fonts/fusion-pixel-12px-proportional-zh-hans.woff2")).size > 100_000);
assert.ok(statSync(path.join(themeRoot, "js/canvas-confetti.min.js")).size < 50_000);
assert.doesNotMatch(posterRootRule, /--wrap:/);
assert.match(visualRootRule, /--wrap: min\(1480px, calc\(100vw - 56px\)\)/);
assert.match(visualRootRule, /--cinema-header-wash:/);
assert.match(visualRootRule, /--login-canvas:/);
assert.match(auroraCinemaRule, /--cinema-canvas:/);
assert.match(auroraCinemaRule, /--cinema-glass:/);
assert.match(auroraCinemaRule, /--login-canvas:/);
assert.match(posterRootRule, /--cinema-canvas:/);
assert.match(posterRootRule, /--cinema-glass:/);
assert.match(posterRootRule, /--login-canvas:/);
assert.match(posterHeroGridRule, /grid-template-columns: minmax\(0, 1fr\) minmax\(300px, 340px\)/);
assert.match(posterHeroCarouselRule, /min-height: clamp\(480px, 56vh, 610px\)/);
assert.doesNotMatch(posterHeroRankRule, /position: absolute/);
assert.match(posterRankListRule, /grid-template-columns: minmax\(0, 1fr\)/);
assert.match(posterShelfRailRule, /grid-auto-flow: row/);
assert.match(posterShelfRailRule, /grid-auto-columns: auto/);
assert.match(posterShelfCardRule, /grid-template-rows: clamp\(178px, 14vw, 230px\) minmax\(54px, auto\) minmax\(0, 1fr\) auto/);
assert.match(posterShelfCardRule, /min-height: 360px/);
assert.doesNotMatch(posterShelfFirstCardRule, /grid-row: span 2/);
assert.match(posterShelfPosterRule, /height: 100%/);
assert.match(posterShelfPosterRule, /aspect-ratio: auto/);
assert.match(style, /@media \(max-width: 1020px\)[\s\S]*html\[data-theme="poster-magazine"\]\s+\.hero-grid\s*\{[\s\S]*grid-template-columns: 1fr/);
assert.match(style, /@media \(max-width: 1020px\)[\s\S]*html\[data-theme="poster-magazine"\] \.rank-list\s*\{[\s\S]*grid-template-columns: initial/);
assert.match(style, /html\.theme-transitioning::before/);
assert.match(style, /@media \(prefers-reduced-motion: reduce\)[\s\S]*theme-transitioning/);
assert.match(rootRule, /--line-soft: rgba\(255, 255, 255, 0\.08\)/);
assert.match(rootRule, /--line-strong: rgba\(255, 255, 255, 0\.22\)/);
assert.match(rootRule, /--line-accent: rgba\(38, 212, 175, 0\.34\)/);
assert.match(rootRule, /--line-accent-strong: rgba\(38, 212, 175, 0\.5\)/);
assert.match(rootRule, /--line-warm: rgba\(255, 90, 61, 0\.42\)/);
assert.match(rootRule, /--selected-bg: rgba\(38, 212, 175, 0\.12\)/);
assert.match(rootRule, /--selected-compact-shadow: inset 0 0 0 1px rgba\(38, 212, 175, 0\.16\)/);
assert.match(rootRule, /--selected-shadow: 0 0 0 1px rgba\(38, 212, 175, 0\.2\), 0 10px 24px rgba\(38, 212, 175, 0\.08\)/);
assert.match(rootRule, /--focus-field-shadow: 0 0 0 1px rgba\(38, 212, 175, 0\.2\)/);
assert.match(navigationBorderRule, /border: 1px solid transparent/);
assert.match(
  navigationBorderRule,
  /transition: border-color 0\.18s ease, background 0\.18s ease, color 0\.18s ease, box-shadow 0\.18s ease, transform 0\.18s ease/
);
assert.match(interactiveHoverRule, /border-color: var\(--line-strong\)/);
assert.match(selectedBorderRule, /\.filter-panel a\.is-active/);
assert.match(selectedBorderRule, /\.episode-grid a\.is-active/);
assert.match(selectedBorderRule, /\.favorite-btn\.is-favorited/);
assert.match(selectedBorderRule, /\.page-state/);
assert.match(selectedBorderRule, /border-color: var\(--line-accent-strong\)/);
assert.match(selectedBorderRule, /background: var\(--selected-bg\)/);
assert.match(selectedBorderRule, /box-shadow: var\(--selected-compact-shadow\)/);
assert.match(focusBorderRule, /border-color: var\(--line-accent-strong\)/);
assert.match(fieldFocusRule, /box-shadow: var\(--focus-field-shadow\)/);
assert.doesNotMatch(fieldFocusRule, /var\(--focus-ring\)/);
assert.match(headerSearchInputFocusRule, /border-color: transparent/);
assert.match(headerSearchInputFocusRule, /box-shadow: none/);
assert.match(style, /@media \(max-width: 760px\)/);
assert.match(style, /@media \(max-width: 1180px\)[\s\S]*\.rank-list\s*\{[\s\S]*scrollbar-width: thin/);
assert.match(style, /@media \(max-width: 1180px\)[\s\S]*\.rank-list::-webkit-scrollbar\s*\{[\s\S]*height: 4px/);
assert.match(style, /@media \(max-width: 360px\)\s*\{\s*\.banner-dots\s*\{\s*gap: 0;/);
assert.match(style, /\.home-shelf-tabs\s*\{[^}]*scrollbar-width: thin/);
assert.match(style, /\.home-shelf-tabs::-webkit-scrollbar\s*\{[^}]*display: block;[^}]*height: 4px/);
assert.match(style, /@media \(max-width: 1020px\)[\s\S]*\.header-inner\s*\{[\s\S]*grid-template-columns: auto auto minmax\(0, 1fr\) auto/);
assert.doesNotMatch(style, /@media \(max-width: 1020px\)[\s\S]*\.header-inner\s*\{[\s\S]*grid-template-columns: auto auto 1fr/);
assert.match(style, /\.vod-grid/);
assert.match(style, /\.system-page/);
assert.match(style, /\.site-notice/);
assert.match(style, /\.site-notice\.is-visible/);
assert.match(style, /\.site-notice\.is-error/);
assert.match(style, /\.site-notice[\s\S]*z-index: 1200/);
assert.match(style, /\.verify-form textarea/);
assert.match(style, /\.filter-panel div[\s\S]*flex-wrap: wrap/);
assert.match(style, /\.filter-bar[\s\S]*flex-wrap: wrap/);
assert.match(style, /\.category-filter/);
assert.match(style, /\.filter-row/);
assert.match(style, /\.filter-options/);
assert.match(style, /\.filter-actions/);
assert.match(style, /\.filter-reset/);
assert.match(style, /\.page-jump/);
assert.match(style, /\.page-jump-input/);
assert.match(style, /\.page-jump-submit/);
assert.match(style, /\.page-link,[\s\S]*?\.page-jump-submit\s*\{[\s\S]*?min-height: 44px/);
assert.match(style, /\.filter-panel a\.is-active/);
assert.match(filterOptionsRule, /flex-wrap: wrap/);
assert.match(filterOptionsRule, /overflow-x: visible/);
assert.doesNotMatch(filterOptionsRule, /overflow-x: auto|scrollbar-width|scroll-snap|overscroll-behavior|-webkit-overflow-scrolling/);
assert.match(dynamicFilterOptionsRule, /max-height:/);
assert.match(dynamicFilterOptionsRule, /overflow-y: auto/);
assert.doesNotMatch(style, /\.filter-options::-webkit-scrollbar/);
assert.doesNotMatch(style, /\.filter-options\s*\{[^}]*margin-right:\s*-\d+px/);
assert.doesNotMatch(style, /\.filter-panel a\s*\{[^}]*scroll-snap-align/);
assert.doesNotMatch(style, /\.filter-panel[\s\S]{0,80}overflow-x: auto/);
assert.match(style, /\.filter-panel div:not\(\.filter-options\)/);
assert.match(style, /\.letter-options a\s*\{[\s\S]*?min-width: 44px/);
assert.doesNotMatch(style, /\.hero-stats|\.stat-card/);
assert.match(style, /\.hero-carousel/);
assert.match(style, /\.hero \.wrap\s*\{[\s\S]*width: var\(--wrap\)/);
assert.doesNotMatch(style, /width: min\(1500px, calc\(100vw - 48px\)\)/);
assert.doesNotMatch(style, /\.quick-types/);
assert.match(heroGridRule, /grid-template-columns: minmax\(0, 1fr\) minmax\(300px, 360px\)/);
assert.match(heroGridRule, /align-items: stretch/);
assert.match(heroGridRule, /perspective: 1200px/);
assert.match(heroCarouselRule, /min-height: 0/);
assert.match(heroCarouselRule, /display: grid/);
assert.match(heroCarouselRule, /background: linear-gradient\(145deg, rgba\(24, 27, 34, 0\.88\), rgba\(8, 10, 14, 0\.94\)\)/);
assert.match(heroCarouselRule, /transform-style: preserve-3d/);
assert.match(
  heroCarouselRule,
  /box-shadow: 0 34px 110px rgba\(0, 0, 0, 0\.48\), 0 0 48px rgba\(38, 212, 175, 0\.14\), inset 0 1px 0 rgba\(255, 255, 255, 0\.08\)/
);
assert.match(heroCarouselAfterRule, /pointer-events: none/);
assert.match(heroCarouselAfterRule, /linear-gradient\(90deg, transparent, rgba\(255, 255, 255, 0\.18\), transparent\)/);
assert.match(heroCarouselAfterRule, /mix-blend-mode: screen/);
assert.doesNotMatch(style, /hero-gradient-strips/);
assert.doesNotMatch(style, /hero-gradient-strip/);
assert.doesNotMatch(style, /gradient-strip-drift/);
assert.doesNotMatch(appScript, /initHeroGradientStrips/);
assert.doesNotMatch(appScript, /data-gradient-strips/);
assert.match(bannerTrackRule, /position: relative/);
assert.match(bannerTrackRule, /display: grid/);
assert.match(bannerTrackRule, /grid-area: 1 \/ 1/);
assert.match(bannerTrackRule, /min-height: 100%/);
assert.match(heroRankRule, /position: relative/);
assert.match(heroRankRule, /display: grid/);
assert.match(heroRankRule, /grid-auto-rows: max-content/);
assert.match(heroRankRule, /min-height: 0/);
assert.match(heroRankRule, /gap: 8px/);
assert.match(heroRankRule, /padding: 20px 18px/);
assert.match(heroRankRule, /border-color: var\(--line-accent-soft\)/);
assert.match(heroRankRule, /background: linear-gradient\(155deg, rgba\(25, 27, 31, 0\.9\), rgba\(13, 24, 25, 0\.94\)\)/);
assert.doesNotMatch(heroRankRule, /translateZ/);
assert.match(heroRankRule, /box-shadow: 0 30px 90px rgba\(0, 0, 0, 0\.38\), 0 0 42px rgba\(38, 212, 175, 0\.13\), inset 0 1px 0 rgba\(255, 255, 255, 0\.06\)/);
assert.match(heroRankBeforeRule, /background: linear-gradient\(180deg, rgba\(38, 212, 175, 0\.18\), transparent\)/);
assert.match(heroRankHeadRule, /position: relative/);
assert.match(heroRankHeadRule, /padding-bottom: 10px/);
assert.match(rankRefreshRule, /color: rgba\(244, 240, 232, 0\.62\)/);
assert.match(rankItemRule, /grid-template-columns: 72px minmax\(0, 1fr\) auto/);
assert.match(rankItemRule, /align-items: center/);
assert.match(rankItemRule, /min-height: 0/);
assert.match(rankItemRule, /border-bottom: 1px solid var\(--line-hairline\)/);
assert.match(rankItemRule, /padding: 9px 0/);
assert.match(rankFirstItemRule, /padding-top: 4px/);
assert.match(rankFirstIndexRule, /background: linear-gradient\(135deg, var\(--accent\), var\(--gold\)\)/);
assert.match(rankIndexRule, /position: absolute/);
assert.match(rankIndexRule, /width: 22px/);
assert.match(rankThumbRule, /position: relative/);
assert.match(rankThumbRule, /aspect-ratio: 4 \/ 3/);
assert.match(rankThumbRule, /overflow: hidden/);
assert.match(rankThumbImgRule, /object-fit: cover/);
assert.match(rankBodyRule, /display: grid/);
assert.match(rankBodyRule, /min-width: 0/);
assert.match(rankMetaRule, /color: rgba\(244, 240, 232, 0\.48\)/);
assert.match(rankScoreRule, /color: var\(--accent-2\)/);
assert.match(style, /\.home-shelf/);
assert.match(homeShelfRule, /padding: 34px 0 18px/);
assert.match(homeShelfHeadRule, /grid-template-columns: auto minmax\(0, 1fr\) auto/);
assert.match(homeShelfHeadRule, /align-items: center/);
assert.match(homeShelfTabsRule, /display: flex/);
assert.match(homeShelfTabsRule, /justify-content: center/);
assert.match(homeShelfTabsRule, /overflow-x: auto/);
assert.match(homeShelfTabsActiveRule, /border-color: var\(--accent-2\)/);
assert.match(homeShelfTabsActiveRule, /color: var\(--text\)/);
assert.match(style, /\.home-shelf-tabs button\s*\{[\s\S]*appearance: none/);
assert.match(style, /\.home-shelf-tabs button\s*\{[\s\S]*font-family: inherit/);
assert.doesNotMatch(style, /\.home-shelf-tabs button\s*\{[^}]*min-height:\s*36px/);
assert.match(visualRootRule, /--cinema-canvas:/);
assert.match(visualRootRule, /--cinema-glass:/);
assert.match(visualRootRule, /--cinema-glass-soft:/);
assert.match(pageStarsRule, /rgba\(204, 220, 255, 0\.72\)/);
assert.match(pageStarsRule, /background-size: 173px 181px, 239px 223px, 307px 277px/);
assert.match(sharedGlassSurfaceRule, /background: var\(--cinema-glass\)/);
assert.match(sharedGlassSurfaceRule, /backdrop-filter: blur\(30px\) saturate\(1\.22\)/);
assert.match(homeShelfRailRule, /grid-template-columns: repeat\(6, minmax\(0, 1fr\)\)/);
assert.match(homeShelfRailRule, /grid-auto-flow: column/);
assert.match(homeShelfRailRule, /overflow: visible/, "home shelf cards must keep their hover lift outside the rail");
assert.match(homeShelfRailRule, /scroll-snap-type: x proximity/);
assert.match(homeShelfRailRule, /perspective: 900px/);
assert.match(hiddenHomeShelfRailRule, /display: none/);
assert.match(homeShelfCardRule, /display: grid/);
assert.match(homeShelfCardRule, /grid-template-columns: minmax\(0, 1fr\) auto/);
assert.match(homeShelfCardRule, /grid-template-rows: auto minmax\(44px, auto\) auto/);
assert.match(homeShelfCardRule, /row-gap: 8px/);
assert.match(homeShelfCardRule, /padding: 10px/);
assert.match(homeShelfCardRule, /min-height: 0/);
assert.match(homeShelfCardRule, /border: 1px solid var\(--line-soft\)/);
assert.match(homeShelfCardRule, /background: linear-gradient/);
assert.match(homeShelfCardRule, /box-shadow: 0 18px 44px rgba\(0, 0, 0, 0\.22\), inset 0 1px 0 rgba\(255, 255, 255, 0\.055\)/);
assert.match(homeShelfCardRule, /transform: translateZ\(0\)/);
assert.match(homeShelfCardRule, /transform-style: preserve-3d/);
assert.match(homeShelfCardBeforeRule, /pointer-events: none/);
assert.match(homeShelfCardBeforeRule, /linear-gradient\(135deg, rgba\(255, 255, 255, 0\.14\), transparent 42%\)/);
assert.match(style, /\.home-shelf-card:hover\s*\{[\s\S]*border-color: var\(--line-accent\)/);
assert.match(homeShelfCardHoverRule, /transform: translateY\(-4px\) translateZ\(16px\)/);
assert.match(homeShelfCardHoverRule, /box-shadow: 0 28px 72px rgba\(0, 0, 0, 0\.32\), 0 0 26px rgba\(38, 212, 175, 0\.12\)/);
assert.match(homeShelfPosterRule, /height: auto/);
assert.match(homeShelfPosterRule, /aspect-ratio: 2 \/ 3/);
assert.match(homeShelfPosterRule, /border: 1px solid var\(--line-soft\)/);
assert.match(homeShelfPosterImgRule, /object-fit: cover/);
assert.match(homeShelfPosterImgRule, /transform: scale\(1\.012\)/);
assert.match(homeShelfPosterHoverRule, /box-shadow: 0 18px 40px rgba\(0, 0, 0, 0\.3\)/);
assert.match(homeShelfPosterImgHoverRule, /transform: scale\(1\.035\)/);
assert.match(homeShelfBadgeRule, /white-space: normal/);
assert.match(homeShelfBadgeRule, /overflow-wrap: anywhere/);
assert.match(homeShelfBodyRule, /display: contents/);
assert.match(homeShelfTitleRule, /overflow-wrap: anywhere/);
assert.match(homeShelfTitleRule, /display: -webkit-box/);
assert.match(homeShelfTitleRule, /grid-column: 1 \/ -1/);
assert.match(homeShelfTitleRule, /grid-row: 2/);
assert.match(homeShelfTitleRule, /align-self: start/);
assert.match(homeShelfTitleRule, /overflow: hidden/);
assert.match(homeShelfTitleRule, /-webkit-line-clamp: 2/);
assert.match(homeShelfMetaRule, /display: block/);
assert.match(homeShelfMetaRule, /grid-column: 1 \/ -1/);
assert.match(homeShelfMetaRule, /grid-row: 3/);
assert.match(posterScoreRule, /top: 10px/);
assert.match(posterScoreRule, /left: 10px/);
assert.match(posterScoreRule, /font-variant-numeric: tabular-nums/);
assert.match(rankListTitleRule, /-webkit-line-clamp: 2/);
assert.match(homeShelfMetaRule, /overflow: visible/);
assert.doesNotMatch(homeShelfMetaRule, /-webkit-line-clamp/);
assert.doesNotMatch(homeShelfPosterRule, /transform 0\.2s ease/);
assert.doesNotMatch(homeShelfPosterHoverRule, /transform: translateY\(-2px\)/);
assert.doesNotMatch(homeShelfPosterImgHoverRule, /transform: scale\(1\.04\)/);
assert.match(homeShelfFeaturedBodyRule, /display: grid/);
assert.match(homeShelfFeaturedTextRule, /grid-column: auto/);
assert.match(homeShelfFeaturedTextRule, /grid-row: auto/);
assert.match(style, /\.banner-track/);
assert.match(style, /\.hero-slide\.is-active/);
assert.match(style, /\.hero-carousel\[data-gsap-carousel="true"\] \.hero-slide\s*\{[\s\S]*transition: none/);
assert.match(heroSlideRule, /grid-template-columns: minmax\(0, 680px\)/);
assert.match(heroSlideRule, /grid-template-areas: "content"/);
assert.match(heroSlideRule, /position: absolute/);
assert.match(heroSlideRule, /min-height: clamp\(420px, 34vw, 520px\)/);
assert.match(heroSlideRule, /padding: clamp\(34px, 4vw, 58px\) clamp\(28px, 4vw, 52px\) 74px/);
assert.match(activeHeroSlideRule, /position: relative/);
assert.match(heroCarouselRule, /--banner-shine-x: 50%/);
assert.match(heroCarouselRule, /--banner-shine-y: 44%/);
assert.match(heroCarouselRule, /--banner-shine-rotate: 0deg/);
assert.match(heroCarouselRule, /--banner-shine-opacity: 0/);
assert.match(bannerBgBeforeRule, /pointer-events: none/);
assert.match(bannerBgBeforeRule, /mix-blend-mode: screen/);
assert.match(bannerBgBeforeRule, /var\(--banner-shine-x\) var\(--banner-shine-y\)/);
assert.match(bannerBgBeforeRule, /opacity: var\(--banner-shine-opacity\)/);
assert.match(bannerBgAfterRule, /rgba\(7, 9, 13, 0\.76\) 100%/);
assert.match(bannerContentRule, /grid-area: content/);
assert.match(bannerContentRule, /align-content: center/);
assert.doesNotMatch(style, /\.banner-art/);
assert.doesNotMatch(style, /\.banner-poster/);
assert.match(bannerCopyRule, /max-width: 640px/);
assert.match(bannerCopyRule, /min-width: 0/);
assert.match(bannerTitleRule, /overflow: visible/);
assert.match(bannerTitleRule, /line-height: 1\.08/);
assert.match(bannerTitleRule, /overflow-wrap: anywhere/);
assert.match(bannerExcerptRule, /white-space: normal/);
assert.match(bannerExcerptRule, /overflow-wrap: anywhere/);
assert.doesNotMatch(bannerExcerptRule, /-webkit-line-clamp/);
assert.doesNotMatch(bannerExcerptRule, /display: -webkit-box/);
assert.doesNotMatch(bannerExcerptRule, /overflow: hidden/);
assert.match(pageHeadingRule, /overflow-wrap: anywhere/);
assert.match(bannerControlsRule, /position: absolute/);
assert.match(bannerControlsRule, /left: 50%/);
assert.match(bannerControlsRule, /bottom: 22px/);
assert.match(bannerControlsRule, /border-radius: 999px/);
assert.match(bannerControlsRule, /min-height: 44px/);
assert.match(bannerControlsRule, /background: transparent/);
assert.match(bannerControlsRule, /padding: 0 10px/);
assert.match(bannerControlsBeforeRule, /inset: 0/);
assert.match(bannerControlsBeforeRule, /backdrop-filter: blur\(12px\)/);
assert.doesNotMatch(style, /\[data-gsap-reveal-ready="true"\]/);
assert.doesNotMatch(style, /\[data-gsap-revealed="true"\]/);
assert.match(style, /@media \(prefers-reduced-motion: reduce\)/);
assert.match(style, /\[data-gsap-carousel="true"\] \.hero-slide/);
assert.match(style, /\.banner-dot/);
assert.match(bannerDotRule, /min-width: 44px/);
assert.match(bannerDotRule, /min-height: 44px/);
assert.match(bannerDotRule, /width: 44px/);
assert.match(bannerDotRule, /height: 44px/);
assert.match(bannerDotRule, /max-height: 44px/);
assert.match(bannerDotAfterRule, /width: 28px/);
assert.match(bannerDotAfterRule, /height: 5px/);
assert.match(bannerDotActiveAfterRule, /width: 36px/);
assert.match(bannerDotActiveRule, /background: transparent/);
assert.doesNotMatch(style, /#d83cff|#2d74ff|#ff38d0|#8a5cff|#ff4edb/);
assert.doesNotMatch(style, /214, 72, 255|43, 19, 76|11, 18, 45|58, 93, 255|128, 155, 255|62, 91, 255/);
for (const chipRule of [
  vodCardMetaChipRule,
  categoryChildLinkRule,
  homeShelfBadgeRule,
]) {
  assert.match(chipRule, /white-space: normal/);
  assert.match(chipRule, /overflow-wrap: anywhere/);
  assert.doesNotMatch(chipRule, /text-overflow: ellipsis/);
  assert.doesNotMatch(chipRule, /overflow: hidden/);
}
assert.match(posterRemarkRule, /-webkit-line-clamp: 2/);
assert.match(posterRemarkRule, /overflow-wrap: anywhere/);
for (const titleRule of [
  categoryMainTitleRule,
  timelineTitleRule,
  episodeLinkRule,
  playerToolbarTextRule,
  downloadTitleRule,
  recordTitleRule
]) {
  assert.match(titleRule, /white-space: normal/);
  assert.match(titleRule, /overflow-wrap: anywhere/);
  assert.doesNotMatch(titleRule, /overflow: hidden/);
}
assert.match(rankListTitleRule, /-webkit-line-clamp: 2/);
assert.match(rankListTitleRule, /overflow-wrap: anywhere/);
assert.match(systemBoxTitleRule, /overflow-wrap: anywhere/);
assert.match(contentBodyWrapRule, /white-space: normal/);
assert.match(contentBodyWrapRule, /overflow-wrap: anywhere/);
assert.match(style, /\.score-badge/);
assert.match(style, /\.card-meta/);
assert.match(style, /--surface-elevated/);
assert.match(style, /--shadow-soft/);
assert.match(style, /\.page-title::after/);
assert.match(style, /\.page-title h1[\s\S]*text-wrap: balance/);
assert.match(style, /\.category-filter[\s\S]*background: linear-gradient/);
assert.match(style, /\.filter-row \+ \.filter-row[\s\S]*border-top/);
assert.match(style, /\.detail-panel/);
assert.match(style, /\.detail-panel[\s\S]*min-width: 0/);
assert.match(style, /\.detail-actions[\s\S]*flex-wrap: wrap/);
assert.match(style, /\.detail-hero,\n\.player-page\s*\{[\s\S]*radial-gradient/);
assert.match(style, /\.detail-poster[\s\S]*box-shadow/);
assert.match(style, /\.detail-poster\s*\{[\s\S]*?align-self: start[\s\S]*?aspect-ratio: 2 \/ 3/);
assert.match(style, /\.detail-poster img\s*\{[\s\S]*?height: 100%/);
assert.match(style, /\.player-toolbar/);
assert.match(style, /\.player-toolbar-actions/);
assert.match(style, /\.player-shell #MacPlayer/);
assert.match(style, /\.player-shell embed/);
assert.match(style, /\.player-shell object/);
assert.match(playerShellRule, /min-height: clamp\(220px, 52vw, 500px\)/);
assert.match(playerMediaRule, /min-height: clamp\(220px, 52vw, 500px\)/);
assert.match(playerMacRule, /height: clamp\(220px, 52vw, 500px\)/);
assert.match(playerMacChildrenRule, /min-height: clamp\(220px, 52vw, 500px\)/);
assert.doesNotMatch(playerShellRule, /min-height: 500px/);
assert.doesNotMatch(playerMacChildrenRule, /min-height: 500px/);
assert.match(mobilePlayerToolbarButtonRule, /flex: 1 1 0/);
assert.match(mobilePlayerToolbarButtonRule, /min-width: 0/);
assert.match(categoryChildLinkRule, /display: inline-flex/);
assert.match(categoryChildLinkRule, /min-height: 40px/);
assert.match(loginTouchLinkRule, /display: inline-flex/);
assert.match(loginTouchLinkRule, /min-height: 40px/);
assert.match(gameSourceLinkRule, /display: inline-flex/);
assert.match(gameSourceLinkRule, /min-height: 40px/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.player-head > \.ghost-btn\s*\{[\s\S]*min-height: 44px/);
assert.doesNotMatch(style, /\.pf-player/);
assert.match(style, /\.download-list/);
assert.match(style, /\.download-list a[\s\S]*transition: border-color/);
assert.match(style, /\.copyright-box/);
assert.match(style, /\.comment-list/);
assert.match(style, /\.comment-layout \.system-box[\s\S]*position: sticky/);
assert.match(style, /\.plot-list/);
assert.match(style, /\.module-fallback/);
assert.match(style, /\.system-box[\s\S]*background: linear-gradient/);
assert.match(style, /\.verify-code img[\s\S]*max-width: 100%/);
assert.match(style, /\.primary-btn:hover,\n\.ghost-btn:hover/);
assert.match(style, /\.episode-grid a:focus-visible/);
assert.match(episodeLinkRule, /border: 1px solid var\(--line-soft\)/);
assert.match(episodeLinkRule, /transition: border-color 0\.18s ease, background 0\.18s ease, color 0\.18s ease, box-shadow 0\.18s ease, transform 0\.18s ease/);
assert.match(episodeActiveRule, /border-color: var\(--line-accent-strong\)/);
assert.match(episodeActiveRule, /box-shadow: var\(--selected-shadow\)/);
assert.match(style, /\.list-item:hover/);
assert.match(style, /\.poster::after/);
assert.match(style, /\.vod-card[\s\S]*background: var\(--surface\)/);
assert.match(style, /\.vod-card[\s\S]*box-shadow/);
assert.match(style, /\.vod-card[\s\S]*display: flex/);
assert.match(vodCardRule, /min-height: 0/);
assert.match(vodCardRule, /transition: border-color 0\.2s ease, background 0\.2s ease, box-shadow 0\.2s ease, color 0\.2s ease/);
assert.doesNotMatch(vodCardRule, /transform 0\.2s ease/);
assert.doesNotMatch(appScript, /revealSelectors = \[[\s\S]*"\.vod-card"/);
assert.doesNotMatch(appScript, /cards = scopedElements\(scope, "\.vod-card, \.home-shelf-card"\)/);
assert.doesNotMatch(appScript, /bindGsapHover\(scope, "\.vod-card"/);
assert.doesNotMatch(appScript, /var cards = scopedElements\(scope, "\.home-shelf-card"\)/);
assert.doesNotMatch(appScript, /initRevealMotion|data-gsap-reveal/);
assert.match(appScript, /function initSectionMotion/);
assert.match(appScript, /IntersectionObserver/);
assert.match(appScript, /var animatedSections = sections\.filter/);
assert.match(appScript, /gsap\.set\(animatedSections, \{ y: 16 \}\)/);
assert.match(appScript, /gsap\.set\(entry\.target, \{ willChange: "transform" \}\)/);
assert.match(appScript, /duration: 0\.36/);
assert.doesNotMatch(appScript, /gsap\.set\(sections, \{ autoAlpha: 0/);
assert.match(appScript, /ArrowRight/);
assert.match(appScript, /ArrowLeft/);
assert.match(appScript, /tabIndex = isActive \? 0 : -1/);
assert.doesNotMatch(style, /\.vod-card small/);
assert.match(vodCardTitleRule, /overflow: hidden/);
assert.match(vodCardTitleRule, /overflow-wrap: anywhere/);
assert.match(vodCardTitleRule, /-webkit-line-clamp: 2/);
assert.match(vodCardMetaRule, /margin: 12px 2px 0/);
assert.match(vodCardMetaRule, /flex-wrap: wrap/);
assert.match(vodCardMetaChipRule, /white-space: normal/);
assert.match(vodCardMetaChipRule, /overflow-wrap: anywhere/);
assert.doesNotMatch(vodCardMetaChipRule, /text-overflow: ellipsis/);
assert.match(style, /\.poster[\s\S]*isolation: isolate/);
assert.match(style, /\.brand-logo/);
assert.match(style, /object-fit: contain/);
assert.match(style, /\.brand-logo[\s\S]*filter: drop-shadow/);
assert.match(style, /\.site-header \.brand img[\s\S]*width: 58px/);
assert.match(style, /\.site-header \.brand img[\s\S]*height: 58px/);
assert.match(style, /\.site-header \.brand img[\s\S]*max-width: 58px/);
assert.match(siteHeaderRule, /z-index: 1000/);
assert.match(siteHeaderRule, /overflow: visible/);
assert.doesNotMatch(siteHeaderRule, /overflow: clip/);
assert.doesNotMatch(style, /\.brand-logo[\s\S]{0,160}box-shadow/);
assert.match(style, /\.user-menu/);
assert.match(style, /\.user-avatar/);
assert.match(style, /\[data-auth-member\]\[hidden\],\n\[data-auth-guest\]\[hidden\][\s\S]*display: none !important/);
assert.match(style, /\.user-avatar[\s\S]*color: #fff/);
assert.match(style, /--avatar-bg/);
assert.match(style, /\.user-avatar-letter/);
assert.match(style, /\.user-dropdown/);
assert.match(style, /\.device-panel/);
assert.match(style, /\.device-card/);
assert.match(style, /\.device-card:hover/);
assert.match(style, /\.device-current/);
assert.match(style, /\.device-meta/);
assert.match(style, /\.device-status/);
assert.match(style, /\.user-menu::after[\s\S]*height: 12px/);
assert.match(userDropdownRule, /z-index: 1001/);
assert.match(style, /\.user-menu:hover \.user-dropdown/);
assert.match(style, /\.record-poster/);
assert.match(style, /\.record-poster-img/);
assert.match(style, /\.record-poster[\s\S]*aspect-ratio: 2 \/ 3/);
assert.match(style, /\.record-item:hover/);
assert.match(style, /\.favorite-page/);
assert.match(style, /\.favorite-toolbar/);
assert.match(style, /\.favorite-list/);
assert.match(style, /\.favorite-card/);
assert.match(style, /\.favorite-card:hover/);
assert.match(style, /\.favorite-status/);
assert.match(style, /\.favorite-cover/);
assert.match(style, /\.favorite-empty/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.favorite-card/);
assert.match(style, /\.record-empty/);
assert.match(style, /\.record-item-actions[\s\S]*flex-wrap: wrap/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.record-toolbar/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.record-item/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.header-inner\s*\{[\s\S]*grid-template-columns: minmax\(0, 1fr\) auto auto/);
assert.match(style, /@media \(max-width: 1020px\)[\s\S]*?\.header-search-wrap\s*\{[^}]*display: none/);
assert.match(style, /@media \(max-width: 1020px\)[\s\S]*?\.site-header \.nav-toggle\s*\{[\s\S]*?grid-column: 3/);
assert.match(appScript, /desktopNavQuery = window\.matchMedia \? window\.matchMedia\("\(min-width: 1181px\)"\)/);
assert.match(style, /@media \(max-width: 1180px\)[\s\S]*?\.header-search-wrap\s*\{[^}]*display: none/);
assert.match(style, /@media \(max-width: 1180px\)[\s\S]*?\.site-header \.nav-toggle\s*\{[\s\S]*?display: block[\s\S]*?grid-column: 3/);
assert.match(style, /@media \(max-width: 1180px\)[\s\S]*?\.mobile-drawer\s*\{[\s\S]*?display: block/);
assert.match(appScript, /function syncCompactMobileHeader\(\)/);
assert.match(appScript, /compactHeaderEnterY = 132/);
assert.match(appScript, /compactHeaderExitY = 48/);
assert.match(appScript, /siteHeader\.classList\.contains\("is-compact"\)[\s\S]*?window\.scrollY < compactHeaderExitY/);
assert.match(appScript, /window\.scrollY > compactHeaderEnterY/);
assert.doesNotMatch(appScript, /classList\.toggle\("is-compact", mobileHeaderQuery\.matches && window\.scrollY > 72\)/);
assert.doesNotMatch(style, /\.site-header\.is-compact:not\(:focus-within\) \.header-search-wrap\s*\{/);
assert.match(style, /@media \(max-width: 520px\)[\s\S]*?\.hero-carousel,[\s\S]*?\.hero-slide\s*\{[\s\S]*?min-height: min\(520px, 68dvh\)/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*?\.rank-list::-webkit-scrollbar\s*\{[\s\S]*?display: block[\s\S]*?height: 4px/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*?\.genre-dock\s*\{[^}]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*?\.rank-meta\s*\{[\s\S]*?font-size: 12px/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*?\.genre-chip small\s*\{[\s\S]*?font-size: 12px/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*?\.home-shelf-body small\s*\{[\s\S]*?font-size: 12px/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.header-search\s*\{[\s\S]*grid-column: 1/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*?\.header-search input\s*\{[\s\S]*?font-size: 16px/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.header-search button\s*\{[\s\S]*min-width: 76px/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.site-header \.brand img\s*\{[\s\S]*width: 56px/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.hero-rank\s*\{[\s\S]*margin-top: 4px/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.hero-rank \.rank-item:first-of-type\s*\{[\s\S]*padding-top: 4px/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.hero-rank \.rank-item:first-of-type \.rank-index\s*\{[\s\S]*width: 22px/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.rank-item\s*\{[\s\S]*grid-template-columns: 62px minmax\(0, 1fr\) auto/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.rank-index\s*\{[\s\S]*width: 20px/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.header-search\s*\{[\s\S]*display: grid/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.player-shell\s*\{[\s\S]*aspect-ratio: 16 \/ 9/);
assert.match(style, /@media \(max-width: 1020px\)[\s\S]*\.home-shelf-rail\s*\{[\s\S]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
assert.match(style, /@media \(max-width: 1020px\)[\s\S]*\.home-shelf-rail\s*\{[\s\S]*grid-auto-flow: row/);
assert.match(style, /@media \(max-width: 1020px\)[\s\S]*\.home-shelf-rail\s*\{[\s\S]*overflow: visible/);
assert.doesNotMatch(style, /@media \(max-width: 1020px\)[\s\S]*\.home-shelf-rail\s*\{[^}]*grid-template-columns: none/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.system-page\s*\{[\s\S]*min-height: auto/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.system-box\s*\{[\s\S]*padding: 20px/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.device-card\s*\{[\s\S]*grid-template-columns: 1fr/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.comment-layout \.system-box\s*\{[\s\S]*position: static/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.detail-actions \.primary-btn,\n  \.detail-actions \.ghost-btn\s*\{[\s\S]*flex: 1 1 132px/);
assert.match(style, /@media \(orientation: landscape\) and \(max-height: 520px\)/);
assert.match(style, /@media \(orientation: landscape\) and \(max-height: 520px\)[\s\S]*?\.site-header\s*\{[\s\S]*?padding: 4px 0/);
assert.match(style, /@media \(orientation: landscape\) and \(max-height: 520px\)[\s\S]*?\.site-header \.brand\s*\{[\s\S]*?height: 44px/);
assert.match(style, /@media \(orientation: landscape\) and \(max-height: 520px\)[\s\S]*?\.header-search\s*\{[\s\S]*?height: 44px/);
assert.match(style, /@media \(orientation: landscape\) and \(max-height: 520px\)[\s\S]*?\.player-page\s*\{[\s\S]*?padding: 0 0 16px/);
assert.match(style, /@media \(orientation: landscape\) and \(max-height: 520px\)[\s\S]*?\.player-shell\s*\{[\s\S]*?height: calc\(100dvh - 60px\)/);
assert.doesNotMatch(style, /height: calc\(100vh - 64px\)/);
assert.match(style, /\.mobile-category-entry\s*\{[\s\S]*display: none/);
assert.match(style, /\.mobile-shortcuts\s*\{[\s\S]*display: none/);
assert.match(style, /\.mobile-game-entry/);
assert.match(style, /\.mobile-drawer\s*\{[\s\S]*transform: translateX\(100%\)/);
assert.match(style, /\.mobile-drawer\.is-open\s*\{[\s\S]*transform: translateX\(0\)/);
assert.match(style, /\.mobile-drawer-backdrop\.is-visible\s*\{[\s\S]*opacity: 1/);
assert.match(style, /body\.mobile-nav-open\s*\{[\s\S]*overflow: hidden/);
assert.match(style, /\.mobile-drawer-user\s*\{[\s\S]*display: grid/);
assert.match(style, /\.mobile-drawer-search\s*\{[\s\S]*grid-template-columns: minmax\(0, 1fr\) auto/);
assert.match(style, /\.mobile-drawer-search input\s*\{[\s\S]*min-height: 44px/);
assert.match(style, /\.mobile-drawer-search button\s*\{[\s\S]*min-height: 44px/);
assert.match(style, /\.mobile-drawer-user\s*\{[\s\S]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
assert.match(style, /\.mobile-drawer-login\s*\{[\s\S]*border-color: var\(--line-accent-strong\)/);
assert.match(style, /\.mobile-drawer-login\s*\{[\s\S]*grid-column: 1 \/ -1/);
assert.doesNotMatch(style, /\.nav-video-menu/);
assert.doesNotMatch(style, /\.nav-video-panel/);
assert.match(extractCssRule(style, ".mobile-drawer-links"), /grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
assert.match(style, /\.mobile-drawer-links a\s*\{[\s\S]*justify-content: center/);
assert.match(style, /\.mobile-drawer-cats a\s*\{[\s\S]*font-size: 15px/);
assert.match(style, /\.mobile-drawer-links a,\n\.mobile-drawer-user a,\n\.mobile-drawer-cats a/);
assert.match(style, /\.mobile-drawer-cats\s*\{[\s\S]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
assert.match(style, /\.content-empty-state\s*\{/);
assert.match(style, /\.content-empty-state\[hidden\]\s*\{/);
assert.match(style, /\.vod-card \.card-meta span\s*\{[\s\S]*color: rgba\(203, 210, 232, 0\.72\)/);
assert.doesNotMatch(style, /\.site-footer|\.footer-grid|\.footer-links/);
assert.match(style, /\.login-page\s*\{[\s\S]*isolation: isolate/);
assert.match(style, /\.login-panel\s*\{[\s\S]*conic-gradient/);
const loginPageRule = extractCssRule(style, ".login-page");
const loginPanelRule = extractCssRule(style, ".login-panel");
const loginPanelEdgeRule = extractCssRule(style, ".login-panel::before");
const loginEdgePropertyRule = style.match(/@property --login-edge-angle\s*\{[^}]*\}/)?.[0] || "";
const loginEdgeLengthProperties = ["start", "core-start", "core-end", "end"].map(
  (name) => style.match(new RegExp(`@property --login-edge-${name}\\s*\\{[^}]*\\}`))?.[0] || ""
);
const loginEdgeGlowRule = extractCssRule(style, ".login-edge-glow");
const loginEdgeGlowSourceRule = extractCssRule(style, ".login-edge-glow::before");
const loginEdgeGlowPlacementRule = extractCssRule(style, ".login-panel > .login-edge-glow");
const loginPanelMaterialRule = extractCssRule(style, ".login-panel::after");
const loginGlassHighlightRule = extractCssRule(style, ".login-glass-highlight");
const loginGlassHighlightActiveRule = extractCssRule(style, '.login-panel[data-login-pointer="active"] .login-glass-highlight');
const loginHorizonRule = extractCssRule(style, ".login-page::after");
const loginControlRule = extractCssRule(style, ".login-control");
const loginSubmitRule = extractCssRule(style, ".login-submit");
const loginBodyRule = extractCssRule(style, "body:has(.login-page)");
assert.match(loginPanelRule, /min-height: 780px/);
assert.match(loginPageRule, /background: transparent/);
assert.match(loginBodyRule, /background: var\(--login-canvas\)/);
assert.doesNotMatch(loginBodyRule, /--wrap:/);
assert.match(loginPanelRule, /rgba\(37, 52, 92, 0\.72\)/);
assert.match(loginPanelRule, /brightness\(0\.92\)/);
assert.match(loginPanelRule, /--login-edge-paint:\s*conic-gradient/);
assert.equal((loginPanelRule.match(/conic-gradient/g) || []).length, 1);
assert.match(loginPanelRule, /rgba\(255, 255, 255, 1\) var\(--login-edge-core-start\) var\(--login-edge-core-end\)/);
assert.match(loginPanelRule, /rgba\(200, 143, 255, 0\.52\)/);
assert.doesNotMatch(loginPanelRule, /rgba\(215, 242, 255/);
assert.match(loginPanelRule, /login-panel-arrive 0\.72s[^;]+,\s*login-edge-flow 10s linear 0\.72s infinite/);
assert.match(loginPanelRule, /login-edge-breathe 5\.2s ease-in-out 0\.72s infinite/);
assert.match(loginPanelEdgeRule, /filter: drop-shadow/);
assert.match(loginPanelEdgeRule, /background: var\(--login-edge-paint\)/);
assert.doesNotMatch(loginPanelEdgeRule, /animation:/);
assert.match(loginEdgePropertyRule, /inherits: true/);
for (const propertyRule of loginEdgeLengthProperties) {
  assert.match(propertyRule, /syntax: "<percentage>"/);
  assert.match(propertyRule, /inherits: true/);
}
assert.match(loginEdgeGlowRule, /filter: blur\(12px\) saturate\(1\.7\) drop-shadow\(0 0 32px rgba\(105, 84, 255, 0\.78\)\)/);
assert.match(loginEdgeGlowPlacementRule, /position: absolute/);
assert.match(loginEdgeGlowPlacementRule, /z-index: 1/);
assert.match(loginEdgeGlowSourceRule, /background: var\(--login-edge-paint\)/);
assert.match(loginEdgeGlowSourceRule, /padding: 10px/);
assert.match(loginEdgeGlowSourceRule, /mask-composite: exclude/);
assert.doesNotMatch(loginEdgeGlowSourceRule, /radial-gradient|animation:/);
assert.match(loginPanelMaterialRule, /inset: 0/);
assert.match(loginPanelMaterialRule, /rgba\(178, 97, 255, 0\.24\)/);
assert.match(loginGlassHighlightRule, /opacity: 0/);
assert.match(loginGlassHighlightRule, /transition: opacity 0\.14s ease-out/);
assert.doesNotMatch(loginGlassHighlightRule, /transition:[^;]*transform/);
assert.match(loginGlassHighlightActiveRule, /opacity: 0\.82/);
assert.match(loginGlassHighlightActiveRule, /transition-duration: 0s/);
assert.match(loginHorizonRule, /bottom: 108px/);
assert.match(loginControlRule, /rgba\(82, 101, 116, 0\.5\)/);
assert.match(loginSubmitRule, /#6464fa/);
assert.match(style, /\.login-captcha-image,[\s\S]*#d8dae6/);
assert.match(extractCssRule(style, ".login-captcha-image img"), /object-fit: contain/);
const immersiveLoginArtRule = extractCssRule(optionalThemeStyle, 'html[data-theme="immersive-dark"] .login-page::before');
const immersiveLoginArt = immersiveLoginArtRule.match(/url\("(\.\.\/images\/immersive-dark\/[^"\n]+\.webp)"\)/)?.[1];
assert.ok(immersiveLoginArt && existsSync(path.resolve(themeRoot, "css", immersiveLoginArt)), "Immersive login artwork should be shipped with the theme");
assert.doesNotMatch(style, /\.(?:skip-link|user-compat-note)\b/);
assert.match(style, /@property --login-edge-angle/);
assert.match(style, /@keyframes login-edge-flow/);
assert.match(
  style,
  /@keyframes login-edge-breathe\s*\{[\s\S]*--login-edge-start: 53%;[\s\S]*--login-edge-core-start: 67%;[\s\S]*--login-edge-core-end: 79%;[\s\S]*--login-edge-end: 97%/
);
assert.match(style, /\.login-glass-highlight\s*\{/);
assert.match(style, /\.login-panel\[data-login-motion="paused"\]/);
assert.match(style, /\.login-page\[data-login-motion="paused"\]::before/);
assert.match(style, /\.login-control\s*\{[\s\S]*min-height: 56px/);
assert.match(style, /\.login-submit\s*\{[\s\S]*width: 100%/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.login-panel\s*\{[\s\S]*padding:/);
assert.match(style, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.login-panel/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.mobile-shortcuts\s*\{[\s\S]*display: none/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.site-nav\s*\{[\s\S]*display: none/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.user-menu\s*\{[\s\S]*display: none/);
assert.match(style, /@media \(max-width: 520px\)[\s\S]*\.nav-toggle\s*\{[\s\S]*display: block/);
assert.match(style, /@media \(max-width: 520px\)[\s\S]*\.site-header \.brand img\s*\{[\s\S]*width: 48px/);
assert.doesNotMatch(style, /\.hero-carousel \.hero-stats/);
assert.doesNotMatch(extractCssRule(responsiveStyle, ".hero .banner-copy small"), /-webkit-line-clamp/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.banner-copy strong\s*\{[\s\S]*-webkit-line-clamp: unset/);
assert.doesNotMatch(style, /@media \(max-width: 760px\)[\s\S]*\.hero-carousel \.hero-stats/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.banner-controls\s*\{[\s\S]*min-height: 0/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.banner-controls\s*\{[\s\S]*left: 50%/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.banner-controls\s*\{[\s\S]*bottom: 12px/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.banner-controls\s*\{[\s\S]*transform: translateX\(-50%\)/);
assert.match(style, /@media \(max-width: 520px\)[\s\S]*\.hero-carousel\s*\{[\s\S]*min-height: 0/);
assert.match(style, /@media \(max-width: 520px\)[\s\S]*\.hero-slide\s*\{[\s\S]*padding: 18px 14px 70px/);
assert.match(style, /@media \(max-width: 520px\)[\s\S]*\.banner-content\s*\{[\s\S]*min-height: 300px/);
assert.doesNotMatch(style, /@media \(max-width: 520px\)[\s\S]*\.hero-carousel \.hero-stats/);
assert.match(style, /@media \(max-width: 520px\)[\s\S]*\.banner-controls\s*\{[\s\S]*bottom: 12px/);
assert.doesNotMatch(style, /@media \(max-width: 520px\)[\s\S]*\.list-item small\s*\{[\s\S]*-webkit-line-clamp/);
assert.match(style, /@media \(max-width: 520px\)[\s\S]*\.card-meta\s*\{[\s\S]*flex-wrap: wrap/);
assert.match(style, /@media \(max-width: 520px\)[\s\S]*\.card-meta span\s*\{[\s\S]*min-width: 0/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.home-shelf-rail\s*\{[\s\S]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
assert.match(style, /@media \(max-width: 520px\)[\s\S]*\.home-shelf-rail\s*\{[\s\S]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
assert.doesNotMatch(style, /@media \(max-width: 760px\)[\s\S]*\.home-shelf-rail\s*\{[\s\S]*grid-auto-columns: minmax\(220px, 78vw\)/);
assert.doesNotMatch(style, /@media \(max-width: 520px\)[\s\S]*\.home-shelf-rail\s*\{[\s\S]*grid-auto-columns: minmax\(210px, 82vw\)/);
assert.match(style, /\.site-nav[\s\S]*overflow: hidden/);
assert.doesNotMatch(style, /\.site-nav[\s\S]{0,80}overflow-x: auto/);
assert.match(style, /\.category-index/);
assert.doesNotMatch(style, /\.category-search/);
assert.doesNotMatch(style, /\.category-empty/);
assert.match(style, /\.filter-search-row/);
assert.match(style, /\.channel-search/);
assert.match(style, /\.channel-search input/);
assert.match(style, /\.channel-search[\s\S]*grid-template-columns: minmax\(0, 1fr\) auto/);
assert.match(style, /\.channel-search input\[type="search"\][\s\S]*background: transparent/);
assert.match(style, /\.channel-search button[\s\S]*background: var\(--accent\)/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.page-title\s*\{[\s\S]*padding: 24px 0 8px/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.content-section\s*\{[\s\S]*padding: 22px 0/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.hero-carousel\s*\{[\s\S]*min-height: 0/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.filter-panel\s*\{[\s\S]*padding: 14px/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.filter-row\s*\{[\s\S]*grid-template-columns: 54px minmax\(0, 1fr\)/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.list-item\s*\{[\s\S]*grid-template-columns: 86px minmax\(0, 1fr\)/);
assert.match(style, /@media \(max-width: 760px\)[\s\S]*\.page-link,\n  \.page-state\s*\{[\s\S]*flex: 1 1 88px/);
assert.match(include, new RegExp(`style\\.css\\?v=${styleVersionPlaceholder}`));
assert.match(style, /\.search-filter-panel/);
assert.doesNotMatch(style, /\.search-type-filter/);
assert.doesNotMatch(style, /\.search-type-panel/);
assert.doesNotMatch(style, /\.search-type-section/);
assert.match(style, /\.category-tile/);
assert.match(style, /\.category-tile[\s\S]*position: relative/);
assert.match(style, /\.category-hit[\s\S]*position: absolute/);
assert.match(style, /\.category-main[\s\S]*pointer-events: none/);
assert.match(style, /\.category-children[\s\S]*z-index: 2/);
assert.match(style, /\.category-children[\s\S]*pointer-events: none/);
assert.match(style, /\.category-children a[\s\S]*pointer-events: auto/);
assert.match(style, /\.category-sort/);
assert.match(style, /\.sort-latest/);
assert.match(style, /\.sort-hot/);
assert.match(style, /\.sort-score/);
assert.doesNotMatch(style, /\.category-sort::before/);
assert.doesNotMatch(style, /\.sort-latest::before/);
assert.doesNotMatch(style, /\.sort-hot::before/);
assert.doesNotMatch(style, /\.sort-score::before/);
assert.match(style, /\.history-timeline/);
assert.match(style, /\.timeline-date/);
assert.match(style, /\.timeline-item/);
assert.match(style, /\.multiplayer-layout/);
assert.match(style, /\.gomoku-board/);
assert.match(style, /\.drawguess-canvas-frame/);
assert.match(style, /\.interaction-panel/);
assert.match(style, /\.qixi-rose-page/);
assert.match(style, /\.qixi-rose-canvas/);
assert.doesNotMatch(style, /\.qixi-rose-model|is-model-materializing|is-model-visible/);
const qixiBouquetStyle = readThemeFile("css/qixi-bouquet.css");
assert.match(qixiBouquetStyle, /\.qixi-rose-credit/);
assert.match(style, /\.qixi-bloom-button/);
assert.match(style, /html\.qixi-immersive \.site-header/);
assert.match(style, /html\.qixi-immersive \.qixi-rose-page[\s\S]*min-height: max\(720px, 100svh\)/);
assert.match(qixiBouquetStyle, /\.qixi-rose-page[\s\S]*env\(safe-area-inset-top, 0px\)[\s\S]*env\(safe-area-inset-bottom, 0px\)/);
assert.match(style, /\.qixi-rose-page\.is-entering \.qixi-rose-kicker/);
assert.match(style, /\.qixi-rose-page\.is-entering\.is-entered \.qixi-rose-copy/);
assert.match(style, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.qixi-rose-page\.is-entering/);
assert.match(style, /\.qixi-rose-gesture/, "Keep legacy gesture styling for the independent Next page");
assert.doesNotMatch(qixiBouquetStyle, /\.qixi-rose-gesture/);
assert.match(style, /\.star-meter/);
assert.doesNotMatch(style, /border(?:-color)?: [^;]*rgba\(40, 199, 167/);

const logo = readFileSync(path.join(themeRoot, "images/site-logo.png"));
assert.equal(logo.subarray(1, 4).toString("ascii"), "PNG");
assert.deepEqual([logo.readUInt32BE(16), logo.readUInt32BE(20)], [192, 192]);
assert.ok(logo.length < 150_000, "site logo should stay small enough for header loading");
const logoMode = statSync(path.join(themeRoot, "images/site-logo.png")).mode & 0o777;
assert.equal(logoMode & 0o044, 0o044, "site logo must be readable by the web server after deployment");

const packageScript = readFileSync(path.join(root, "scripts/build/package-theme.mjs"), "utf8");
assert.match(packageScript, /pingfangvideo/);
assert.match(packageScript, /pingfangdevice/);
assert.match(packageScript, /pingfangapi/);
assert.match(packageScript, /vodops/);
assert.match(packageScript, /dist/);
assert.match(packageScript, /startsWith\("\."\)/);
assert.match(packageScript, /lstatSync/);
assert.match(packageScript, /Unsupported release entry type/);
assert.match(packageScript, /createHash/);
assert.match(packageScript, /assetVersionInputs/);
assert.match(packageScript, /__PINGFANG_BASE_STYLE_VERSION__: "css\/base\.css"/);
assert.match(packageScript, /__PINGFANG_STYLE_VERSION__/);
assert.match(packageScript, /__PINGFANG_THEME_FOUNDATION_VERSION__: "css\/themes-foundation\.css"/);
assert.match(packageScript, /__PINGFANG_THEMES_VERSION__: "css\/themes\.css"/);
assert.match(packageScript, /__PINGFANG_GAMES_STYLE_VERSION__: "css\/games\.css"/);
assert.match(packageScript, /__PINGFANG_RESPONSIVE_STYLE_VERSION__: "css\/responsive\.css"/);
assert.match(packageScript, /__PINGFANG_APP_VERSION__/);
assert.match(packageScript, /__PINGFANG_PROMPT_VERSION__/);
assert.match(packageScript, /__PINGFANG_GAME_VERSION__/);
assert.match(packageScript, /__PINGFANG_BLOCKRAIN_VERSION__/);
assert.match(packageScript, /__PINGFANG_BAMBOO_CICADA_VERSION__/);
assert.match(packageScript, /__PINGFANG_MULTIPLAYER_VERSION__/);
assert.match(packageScript, /__PINGFANG_QIXI_VERSION__/);
assert.match(packageScript, /__PINGFANG_QIXI_VERSION__: "js\/qixi-particle-bouquet\.js"/);
assert.match(packageScript, /__PINGFANG_QIXI_STYLE_VERSION__: "css\/qixi-bouquet\.css"/);
assert.match(packageScript, /excludedThemePackageFiles/);
assert.doesNotMatch(packageScript, /rank-react|pingfang-player|react\.production|hls\.min/);
assert.match(packageScript, /"player\/prompt\.css"/);
assert.match(packageScript, /replaceAssetVersionPlaceholders/);
assert.match(packageScript, /normalizePackagePermissions/);
assert.match(packageScript, /chmodSync\(filePath, 0o644\)/);
assert.match(packageScript, /chmodSync\(filePath, 0o755\)/);
assert.match(packageScript, /COPYFILE_DISABLE/);
assert.match(packageScript, /--no-xattrs/);

const packageJson = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
assert.equal(packageJson.scripts.lint, "npm run lint:frontend");
assert.match(packageJson.scripts["lint:frontend"], /npm run lint:js/);
assert.match(packageJson.scripts["lint:frontend"], /npm run lint:css/);
assert.match(packageJson.scripts["lint:frontend"], /npm run format:check/);
assert.equal(packageJson.scripts["lint:template"], "node scripts/verify/lint-template.mjs");
assert.equal(packageJson.scripts["verify:compat"], "node scripts/verify/verify-compat.mjs");
assert.equal(packageJson.scripts["verify:preview"], "node scripts/verify/verify-preview.mjs");
assert.equal(packageJson.scripts["package:player"], "node scripts/build/package-player.mjs");
assert.equal(packageJson.scripts["package:games"], "node scripts/build/package-game-server.mjs");
assert.equal(packageJson.scripts["verify:player-release"], "node scripts/verify/verify-player-release.mjs");
assert.equal(packageJson.scripts["verify:game-server-release"], "node scripts/verify/verify-game-server-release.mjs");
assert.equal(packageJson.scripts["start:games"], "node services/game-server/index.mjs");
assert.equal(packageJson.scripts["deploy:games"], "bash scripts/deploy/deploy-game-server.sh");
assert.match(packageJson.scripts.package, /package-theme\.mjs/);
assert.match(packageJson.scripts.package, /package:player/);
assert.match(packageJson.scripts.package, /package:games/);
assert.match(packageJson.scripts["verify:release"], /verify-release\.mjs/);
assert.match(packageJson.scripts["verify:release"], /verify:player-release/);
assert.match(packageJson.scripts["verify:release"], /verify:game-server-release/);
assert.equal(packageJson.dependencies.ws, "8.23.3");
assert.match(packageJson.scripts.deploy, /deploy-theme\.sh/);
assert.match(packageJson.scripts.deploy, /deploy-game-server\.sh/);
assert.equal(packageJson.scripts["deploy:api"], "bash scripts/deploy-pingfangapi.sh");
assert.match(packageJson.scripts["test:api"], /pingfang-api\.test\.php/);
assert.match(packageJson.scripts["test:api"], /pingfang-api-controller\.test\.php/);
assert.match(packageJson.scripts["test:api"], /pingfang-api-facets\.test\.php/);
assert.match(packageJson.scripts["test:api"], /device-session\.test\.php/);
for (const releaseTest of [
  "release-scope.test.mjs",
  "release-input-fingerprint.test.mjs",
  "release-cache.test.mjs",
  "next-deploy-cache-hardening.test.mjs",
  "deploy-rollback.test.mjs",
  "pingfangapi-deploy-command.test.mjs"
]) {
  assert.match(packageJson.scripts.test, new RegExp(releaseTest.replaceAll(".", "\\.")));
}
assert.equal(packageJson.scripts["deploy:vodops"], "DEPLOY_SCOPE=vodops bash scripts/deploy/deploy-theme.sh");
for (const testFile of [
  "douban-gateway.test.php",
  "douban-matcher.test.php",
  "douban-ai-reviewer.test.php",
  "douban-data.test.php",
  "douban-controller.test.php",
  "douban-worker.test.php",
]) {
  assert.match(packageJson.scripts.test, new RegExp(testFile.replace(".", "\\.")));
}
assert.equal(packageJson.scripts.rollback, "bash scripts/deploy/rollback-theme.sh");
assert.equal(packageJson.scripts["deploy:web"], "bash scripts/deploy-next-web.sh");
assert.equal(packageJson.scripts["rollback:web"], "bash scripts/rollback-next-web.sh");
const nextPackageJson = JSON.parse(readFileSync(path.join(root, "apps/web/package.json"), "utf8"));
const nextDeployPackageJson = JSON.parse(readFileSync(path.join(root, "apps/web/deploy/package.json"), "utf8"));
assert.deepEqual(nextDeployPackageJson.dependencies, nextPackageJson.dependencies);
assert.equal(nextDeployPackageJson.devDependencies, undefined);
assert.ok(readFileSync(path.join(root, "apps/web/deploy/package-lock.json"), "utf8").includes('"lockfileVersion": 3'));

const nextConfig = readFileSync(path.join(root, "apps/web/next.config.ts"), "utf8");
assert.match(nextConfig, /output: "standalone"/);
assert.match(nextConfig, /outputFileTracingRoot: repositoryRoot/);
assert.match(nextConfig, /NEXT_PUBLIC_API_BASE_URL|MACCMS_ORIGIN/);
assert.match(nextConfig, /SQUAREDMEDIA_LOW_MEMORY_BUILD/);
assert.match(nextConfig, /cpus: 1/);

const healthRoute = readFileSync(path.join(root, "apps/web/src/app/healthz/route.ts"), "utf8");
assert.match(healthRoute, /status: "ok"/);
assert.match(healthRoute, /SQUAREDMEDIA_RELEASE_ID/);
assert.match(healthRoute, /private, no-store/);

const nextNginx = readFileSync(path.join(root, "ops/nginx/www.ping2.my.conf"), "utf8");
assert.match(nextNginx, /https:\/\/www\.ping2\.my/);
assert.doesNotMatch(nextNginx, /react\.ping2\.my/);
assert.match(nextNginx, /proxy_pass http:\/\/127\.0\.0\.1:3100/);
assert.match(nextNginx, /location \^~ \/_next\/static\//);
assert.match(nextNginx, /location ~ \^\/index\\\.php/);
assert.match(nextNginx, /location ~ \^\/index\\\.php[\s\S]*?fastcgi_intercept_errors off;/);
const indexPhpLocation = nextNginx.match(/location ~ \^\/index\\\.php\(\?:\/\|\$\) \{[\s\S]*?\n\}/)?.[0];
assert.ok(indexPhpLocation, "Generic index.php FastCGI location must exist");
assert.match(indexPhpLocation, /fastcgi_split_path_info/);
assert.match(indexPhpLocation, /try_files \$index_script_name =404/);
assert.match(indexPhpLocation, /fastcgi_param SCRIPT_FILENAME \$document_root\$index_script_name/);
assert.match(indexPhpLocation, /fastcgi_param SCRIPT_NAME \$index_script_name/);
assert.match(indexPhpLocation, /fastcgi_param PATH_INFO \$index_path_info/);
assert.doesNotMatch(indexPhpLocation, /try_files \$uri|include pathinfo\.conf/);
const apiPhpLocation = nextNginx.match(/location ~ \^\/api\\\.php\(\?:\/\|\$\) \{[\s\S]*?\n\}/)?.[0];
assert.ok(apiPhpLocation, "Generic api.php FastCGI location must exist");
assert.match(apiPhpLocation, /fastcgi_split_path_info/);
assert.match(apiPhpLocation, /try_files \$api_script_name =404/);
assert.match(apiPhpLocation, /fastcgi_param SCRIPT_FILENAME \$document_root\$api_script_name/);
assert.match(apiPhpLocation, /fastcgi_param SCRIPT_NAME \$api_script_name/);
assert.match(apiPhpLocation, /fastcgi_param PATH_INFO \$api_path_info/);
assert.doesNotMatch(apiPhpLocation, /try_files \$uri|include pathinfo\.conf/);
assert.match(nextNginx, /root \/www\/wwwroot\/squaredMedia/);
assert.match(nextNginx, /location = \/favicon\.ico/);
assert.match(nextNginx, /location = \/react-runtime\/multiplayer-games\.js/);
assert.match(nextNginx, /alias \/www\/wwwroot\/squaredMedia\/template\/pingfangvideo\/images\/brand\/favicon\.ico/);
assert.match(nextNginx, /location ~ \^\/index\\\.php\/user\/\(\?:reg\|findpass\)[^\n]*\{\s*return 410;/);
assert.match(
  nextNginx,
  /location ~ "\^\/index\\\.php\/vod\/play\/id\/\(\[1-9\]\[0-9\]\{0,9\}\)\/sid\/\(\[1-9\]\[0-9\]\{0,9\}\)\/nid\/\(\[1-9\]\[0-9\]\{0,9\}\)\(\?:\\\.html\)\?\$" \{[\s\S]*?error_page 418 = @legacy_play_next;[\s\S]*?fastcgi_split_path_info[\s\S]*?try_files \$legacy_play_script_name =404;[\s\S]*?fastcgi_pass unix:\/tmp\/php-cgi-82\.sock;[\s\S]*?fastcgi_param SCRIPT_NAME \$legacy_play_script_name;[\s\S]*?fastcgi_param PATH_INFO \$legacy_play_path_info;/
);
assert.doesNotMatch(nextNginx, /location \^~ \/index\.php\/vod\/play\//);
assert.match(nextNginx, /if \(\$request_method = GET\) \{\s*return 418;\s*\}/);
assert.match(nextNginx, /if \(\$request_method = HEAD\) \{\s*return 418;\s*\}/);
assert.match(
  nextNginx,
  /location ~ "\^\/vodplay\/\(\[1-9\]\[0-9\]\{0,9\}\)-\(\[1-9\]\[0-9\]\{0,9\}\)-\(\[1-9\]\[0-9\]\{0,9\}\)\\\.html\$" \{[\s\S]*?error_page 418 = @legacy_play_next;[\s\S]*?rewrite "\^\/vodplay\/[\s\S]*?" \/index\.php\/vod\/play\/id\/\$1\/sid\/\$2\/nid\/\$3\.html last;/
);
assert.match(nextNginx, /location @legacy_play_next \{[\s\S]*?proxy_pass http:\/\/127\.0\.0\.1:3100;/);
assert.ok(
  nextNginx.indexOf('location ~ "^/index\\.php/vod/play/') < nextNginx.indexOf("location ~ ^/index\\.php(?:/|$)"),
  "Canonical numeric legacy play pages must reach Next before the generic MacCMS PHP location"
);
assert.match(nextNginx, /return 404/);
assert.doesNotMatch(nextNginx, /try_files \/index\.html/);

const nextService = readFileSync(path.join(root, "ops/systemd/squaredmedia-next.service"), "utf8");
assert.match(nextService, /User=www/);
assert.match(nextService, /HOSTNAME=127\.0\.0\.1/);
assert.match(nextService, /PORT=3100/);
assert.match(nextService, /ExecStart=\/usr\/bin\/node apps\/web\/server\.js/);
assert.match(nextService, /NoNewPrivileges=true/);
assert.match(nextService, /ProtectSystem=strict/);
assert.match(nextService, /ReadWritePaths=\/www\/wwwroot\/squaredMediaOnline\/current\/apps\/web\/\.next\/cache/);
assert.doesNotMatch(nextService, /react_squared_media/);

for (const script of ["scripts/deploy-next-web.sh", "scripts/rollback-next-web.sh"]) {
  const syntax = spawnSync("bash", ["-n", script], { cwd: root, encoding: "utf8" });
  assert.equal(syntax.status, 0, `${script} must contain valid Bash: ${syntax.stderr}`);
}

const nextDeployScript = readFileSync(path.join(root, "scripts/deploy-next-web.sh"), "utf8");
assert.match(nextDeployScript, /NEXT_ROOT="\/www\/wwwroot\/squaredMediaOnline"/);
assert.match(nextDeployScript, /NEXT_SITE_HOST="www\.ping2\.my"/);
assert.match(nextDeployScript, /ops\/nginx\/www\.ping2\.my\.conf/);
assert.doesNotMatch(nextDeployScript, /react\.ping2\.my|react_squared_media/);
assert.match(nextDeployScript, /NEXT_PUBLIC_API_BASE_URL=\/index\.php\/pingfangapi\/index/);
assert.match(nextDeployScript, /npm run build:web/);
assert.match(nextDeployScript, /npm run test:e2e/);
assert.match(nextDeployScript, /npm ci --no-audit --no-fund/);
assert.match(nextDeployScript, /release-input-fingerprint\.mjs next/);
assert.match(nextDeployScript, /next-artifact-cache\.mjs verify/);
assert.match(nextDeployScript, /Reusing verified Next\.js Linux artifact/);
assert.match(nextDeployScript, /NEXT_DEPLOY_FORCE_REBUILD/);
assert.match(nextDeployScript, /validate_artifact_archive/);
assert.match(nextDeployScript, /scope=library&sort=latest&page=1&page_size=24&include_facets=1/);
assert.match(nextDeployScript, /exceeded its 10s browser budget/);
assert.match(nextDeployScript, /Next\.js deploy lock drift/);
assert.match(nextDeployScript, /NODE_OPTIONS=--max-old-space-size=192 npm ci/);
assert.match(nextDeployScript, /--workspaces=false/);
assert.match(nextDeployScript, /--omit=dev/);
assert.doesNotMatch(nextDeployScript, /--include=dev/);
assert.match(nextDeployScript, /--maxsockets=1/);
assert.match(nextDeployScript, /--os=linux/);
assert.match(nextDeployScript, /--cpu=x64/);
assert.match(nextDeployScript, /--libc=glibc/);
assert.match(nextDeployScript, /sharp-linux-x64 sharp-libvips-linux-x64/);
assert.match(nextDeployScript, /Linux sharp runtime package versions/);
assert.match(nextDeployScript, /ELF 64-bit LSB/);
assert.match(nextDeployScript, /uname -m/);
assert.match(nextDeployScript, /getconf GNU_LIBC_VERSION/);
assert.match(nextDeployScript, /runuser -u www -- \/usr\/bin\/node -e/);
assert.doesNotMatch(nextDeployScript, /export NODE_OPTIONS/);
assert.match(nextDeployScript, /apps\/web\/\.next\/standalone/);
assert.match(nextDeployScript, /apps\/web\/\.next\/static/);
assert.match(nextDeployScript, /SQUAREDMEDIA_RELEASE_ID/);
assert.match(nextDeployScript, /mv -Tf/);
assert.match(nextDeployScript, /nginx -t/);
assert.match(nextDeployScript, /restoring the previous staging release/);
assert.match(nextDeployScript, /artifactSha256/);
assert.match(nextDeployScript, /chown -R root:root/);
assert.match(nextDeployScript, /install -d -o www -g www -m 0750/);
assert.match(nextDeployScript, /local cache_directory="\$target\/apps\/web\/\.next\/cache"/);
assert.match(nextDeployScript, /chown -R www:www "\$cache_directory"/);
assert.doesNotMatch(nextDeployScript, /chown -R www:www "\$target"/);
assert.match(nextDeployScript, /rm -f -- "\$NEXT_ROOT\/current"/);
assert.match(nextDeployScript, /old_nginx_exists/);
assert.match(nextDeployScript, /old_service_enabled/);
assert.match(nextDeployScript, /for route in \/ \/status "\/vod\/\$content_probe_vod_id" \/games \/qixi \/favicon\.ico "\$asset_path"/);
assert.match(nextDeployScript, /\/template\/pingfangvideo\/js\/canvas-confetti\.min\.js/);
assert.match(nextDeployScript, /\/template\/pingfangvideo\/games\/2048\/js\/application\.js/);
assert.doesNotMatch(nextDeployScript, /\/template\/pingfangvideo\/games\/bamboo-cicada\.js/);
assert.match(nextDeployScript, /\/template\/pingfangvideo\/js\/qixi-particle-rose\.js/);
assert.match(nextDeployScript, /wait_for_http_status "\$method" \/games\/bamboo-cicada 308/);
assert.match(nextDeployScript, /https:\/\/imsai\.top\//);
assert.match(nextDeployScript, /apps\/web\/public\/react-runtime\/multiplayer-games\.js/);
assert.match(nextDeployScript, /Candidate React multiplayer runtime checksum mismatch/);
assert.match(nextDeployScript, /Staging React multiplayer runtime checksum mismatch/);
assert.match(nextDeployScript, /wait_for_websocket_status "https:\/\/invalid\.example" 403/);
assert.match(nextDeployScript, /wait_for_websocket_status "https:\/\/www\.ping2\.my" 401/);
assert.match(nextDeployScript, /after Nginx reload/);
assert.match(nextDeployScript, /Sec-WebSocket-Protocol: pfv-game, pfv-ticket\.invalid/);
assert.match(nextDeployScript, /index\.php\/pingfangdevice\/sourceQuality/);
assert.match(nextDeployScript, /valid, URL-free quality envelope/);
assert.match(nextDeployScript, /\/index\.php\/label\/games\.html\|\/games/);
assert.match(nextDeployScript, /\/index\.php\/label\/game-bamboo-cicada\.html\|\/games\/bamboo-cicada/);
assert.match(nextDeployScript, /\/index\.php\/label\/game-gomoku\.html\|\/games\/gomoku/);
assert.match(nextDeployScript, /\/index\.php\/label\/qixi\.html\|\/qixi/);
assert.match(nextDeployScript, /\/index\.php\/vod\/play\/id\/1\/sid\/2\/nid\/3\.html/);
assert.match(nextDeployScript, /\/vodplay\/1-2-3\.html/);
assert.match(nextDeployScript, /\/watch\/1\/2\/3/);
assert.match(nextDeployScript, /\/index\.php\/vod\/play\/id\/\$content_probe_vod_id\/sid\/1\/nid\/1\.html/);
assert.match(nextDeployScript, /\/vodplay\/\$\{content_probe_vod_id\}-1-1\.html/);
assert.match(nextDeployScript, /legacy_post_status/);
assert.match(nextDeployScript, /legacy_post_type/);
assert.match(nextDeployScript, /legacy_post_location/);
assert.match(nextDeployScript, /for route in \/register \/forgot-password/);
assert.match(nextDeployScript, /\/index\.php\/user\/reg\.html/);
assert.match(nextDeployScript, /wait_for_http_status/);
assert.match(nextDeployScript, /--head/);
assert.match(nextDeployScript, /transport-error/);
assert.match(nextDeployScript, /after Nginx reload/);
assert.match(nextDeployScript, /for retired_action in register registration\.code recover/);
assert.doesNotMatch(nextDeployScript, /DEPLOY_PASSWORD=/);
const nextRemoteDeployScript = nextDeployScript.match(/<<'REMOTE_DEPLOY'\n([\s\S]*?)\nREMOTE_DEPLOY/);
assert.ok(nextRemoteDeployScript, "Remote Next.js deploy script should exist");
assert.doesNotMatch(nextRemoteDeployScript[1], /npm ci|npm run build/);
const nextRemoteDeploySyntax = spawnSync("bash", ["-n"], { input: nextRemoteDeployScript[1], encoding: "utf8" });
assert.equal(nextRemoteDeploySyntax.status, 0, nextRemoteDeploySyntax.stderr || "Remote Next.js deploy script must be valid Bash");

const nextRollbackScript = readFileSync(path.join(root, "scripts/rollback-next-web.sh"), "utf8");
assert.match(nextRollbackScript, /NEXT_ROOT="\/www\/wwwroot\/squaredMediaOnline"/);
assert.match(nextRollbackScript, /NEXT_SITE_HOST="www\.ping2\.my"/);
assert.doesNotMatch(nextRollbackScript, /react\.ping2\.my|react_squared_media/);
assert.match(nextRollbackScript, /NEXT_ROLLBACK_RELEASE/);
assert.match(nextRollbackScript, /pre-next-react-spa\.conf/);
assert.match(nextRollbackScript, /untrusted writable path/);
assert.match(nextRollbackScript, /unit_backup/);
assert.match(nextRollbackScript, /nginx_existed/);
assert.match(nextRollbackScript, /service_was_enabled/);
assert.match(nextRollbackScript, /rm -f -- "\$NEXT_UNIT_PATH"/);
assert.match(nextRollbackScript, /mv -Tf/);
assert.match(nextRollbackScript, /nginx -t/);
assert.doesNotMatch(nextRollbackScript, /DEPLOY_PASSWORD=/);

const ping2DeployEnv = readFileSync(path.join(root, "scripts/deploy/deploy-ping2.env"), "utf8");
assert.match(ping2DeployEnv, /export DEPLOY_HOST=144\.34\.184\.95/);
assert.match(ping2DeployEnv, /export DEPLOY_USER=root/);
assert.match(ping2DeployEnv, /export DEPLOY_PATH=\/www\/wwwroot\/squaredMedia\/template/);
assert.match(ping2DeployEnv, /export DEPLOY_PORT=814/);
assert.match(
  ping2DeployEnv,
  /export DEPLOY_GAME_ALLOWED_ORIGINS=https:\/\/www\.ping2video\.xyz,https:\/\/ping2video\.xyz/,
);
assert.match(ping2DeployEnv, /pingfangvideo_deploy_ed25519/);
assert.match(ping2DeployEnv, /export DEPLOY_SITE_HOST=www\.ping2video\.xyz/);
assert.match(ping2DeployEnv, /export DEPLOY_SITE_SCHEME=https/);
assert.match(ping2DeployEnv, /export DEPLOY_SITE_MARKER=\/template\/pingfangvideo\//);
assert.doesNotMatch(ping2DeployEnv, /DEPLOY_PASSWORD/);

const deployScript = readFileSync(path.join(root, "scripts/deploy/deploy-theme.sh"), "utf8");
assert.match(deployScript, /^#!\/usr\/bin\/env bash/);
assert.match(deployScript, /set -euo pipefail/);
assert.match(deployScript, /DEPLOY_SCOPE=all npm test/);
assert.match(deployScript, /npm run lint/);
assert.match(deployScript, /npm run lint:template/);
assert.match(deployScript, /npm run verify:compat/);
assert.match(deployScript, /npm run verify:preview/);
assert.match(deployScript, /npm run test:backend/);
assert.match(deployScript, /DEPLOY_SCOPE="\$DEPLOY_SCOPE" node scripts\/build\/package-theme\.mjs/);
assert.match(deployScript, /DEPLOY_SCOPE="\$DEPLOY_SCOPE" node scripts\/verify\/verify-release\.mjs/);
assert.match(deployScript, /release-input-fingerprint\.mjs "\$fingerprint_kind"/);
assert.match(deployScript, /fingerprint_kind=backend/);
assert.doesNotMatch(deployScript, /gate_receipt|DEPLOY_GATE_CACHE_ROOT/, "backend releases must not require an earlier full-repository gate receipt");
assert.match(deployScript, /Release inputs changed after local verification/);
assert.match(deployScript, /npm run package/);
assert.match(deployScript, /npm run verify:release/);
assert.match(deployScript, /dist\/pingfangvideo\.tar\.gz/);
assert.match(deployScript, /\$\{DEPLOY_HOST/);
assert.match(deployScript, /\$\{DEPLOY_USER/);
assert.match(deployScript, /\$\{DEPLOY_PORT/);
assert.match(deployScript, /\$\{DEPLOY_PATH/);
assert.match(deployScript, /SSHPASS/);
assert.match(deployScript, /DEPLOY_IDENTITY_FILE/);
assert.match(deployScript, /IdentitiesOnly=yes/);
assert.match(deployScript, /DEPLOY_SITE_HOST/);
assert.match(deployScript, /DEPLOY_SITE_SCHEME/);
assert.match(deployScript, /DEPLOY_SITE_MARKER/);
assert.match(deployScript, /DEPLOY_SCOPE="\$\{DEPLOY_SCOPE:-all\}"/);
assert.match(deployScript, /DEPLOY_SCOPE must be all, theme, backend, api, or vodops/);
assert.match(deployScript, /--resolve "\$\{DEPLOY_SITE_HOST\}:\$\{port\}:127\.0\.0\.1"/);
assert.match(deployScript, /Verified deployed site/);
assert.match(deployScript, /index\.php\/pingfangapi\/index\?\$\{query\}/);
assert.match(deployScript, /Production API response is not a valid home envelope/);
assert.match(deployScript, /API_WARMUP_TIMEOUT_SECONDS=10/);
assert.match(deployScript, /API_WARMUP_TOTAL_TIMEOUT_SECONDS=30/);
assert.match(deployScript, /API_WARMUP_MAX_ENDPOINTS=5/);
assert.match(deployScript, /api_warmup_count >= API_WARMUP_MAX_ENDPOINTS/);
assert.match(deployScript, /remaining=\$\(\(API_WARMUP_TOTAL_TIMEOUT_SECONDS - elapsed\)\)/);
assert.match(deployScript, /--max-time "\$request_timeout"/);
assert.match(deployScript, /action=home_v2&compact=1/);
assert.match(deployScript, /action=navigation/);
assert.match(deployScript, /action=content&compact=1&scope=library&sort=latest&page=1&page_size=24&include_facets=1/);
assert.match(deployScript, /action=content&compact=1&page=1&page_size=1&include_category_totals=1/);
assert.match(deployScript, /type_id=\$\{type_id\}&sort=latest&page=1&page_size=24&include_facets=1/);
assert.match(deployScript, /count\(\$seen\) === 1/);
assert.match(deployScript, /Completed bounded production API warmup/);
assert.match(deployScript, /API_HTTP_STATUS/);
assert.match(deployScript, /当前地区不可访问/);
assert.match(deployScript, /exact regional policy HTTP 403 was verified; no API cache was warmed/);
const warmupValidatorPhp = deployScript.match(/if API_RESPONSE_FILE="\$response_file"[\s\S]*?php -r '\n([\s\S]*?)\n  '; then/);
assert.ok(warmupValidatorPhp, "API warmup envelope validator should exist");
const warmupValidatorSyntax = spawnSync("php", ["-r", `if (false) {\n${warmupValidatorPhp[1]}\n}`], {
  encoding: "utf8"
});
assert.equal(warmupValidatorSyntax.status, 0, warmupValidatorSyntax.stderr || "API warmup envelope validator must be valid PHP");
const warmupSequence = [
  '"action=home_v2&compact=1"',
  '"action=navigation"',
  '"action=content&compact=1&scope=library&sort=latest&page=1&page_size=24&include_facets=1"',
  '"action=content&compact=1&page=1&page_size=1&include_category_totals=1"',
  '"action=content&compact=1&type_id=${type_id}&sort=latest&page=1&page_size=24&include_facets=1"'
];
for (let index = 1; index < warmupSequence.length; index += 1) {
  assert.ok(
    deployScript.indexOf(warmupSequence[index - 1]) < deployScript.indexOf(warmupSequence[index]),
    `API warmup endpoint ${warmupSequence[index]} must keep its bounded order`
  );
}
assert.match(deployScript, /for attempt in 1 2/);
assert.match(deployScript, /Deployed site warm-up request failed; retrying/);
assert.match(deployScript, /scp/);
assert.match(deployScript, /ssh/);
assert.match(deployScript, /tar -xzf/);
assert.match(deployScript, /pingfangvideo\.backup/);
assert.match(deployScript, /ADDON_NAME="pingfangdevice"/);
assert.match(deployScript, /pingfangdevice\.tar\.gz/);
assert.match(deployScript, /API_ADDON_NAME="pingfangapi"/);
assert.match(deployScript, /pingfangapi\.tar\.gz/);
assert.match(deployScript, /validate_remote_archive_path/);
assert.match(deployScript, /REMOTE_TMP_PREFLIGHT/);
assert.match(deployScript, /Remote upload target already exists/);
assert.match(deployScript, /application\/index\/controller\/Pingfangapi\.php/);
const apiDeploymentCheck = readFileSync(path.join(root, "addons/pingfangapi/service/DeploymentCheck.php"), "utf8");
assert.match(apiDeploymentCheck, /ulog_point/);
assert.match(apiDeploymentCheck, /ulog_duration/);
assert.match(deployScript, /PFAPI_RUN_DEPLOY_CHECK=1 PFAPI_DETECT_SCOPE=0/);
assert.match(deployScript, /php "\$api_addon_source\/service\/DeploymentCheck\.php"/);
assert.match(deployScript, /DEVICE_SESSION_HASH/);
assert.match(deployScript, /DEVICE_HOOK_HASH/);
assert.match(deployScript, /Installed \$ADDON_NAME service is not compatible with this API-only release/);
assert.match(deployScript, /Installed pingfangdevice app_begin hook is not enabled/);
assert.match(apiDeploymentCheck, /Installed pingfangdevice database schema is not compatible with API-only deployment/);
assert.ok(
  deployScript.indexOf("install_api_addon()") > deployScript.indexOf("PHP_SQL"),
  "The API installer must stay in shell scope after the device installer heredocs"
);
for (const marker of ["PHP_CONFIG", "PHP_SQL", "PHP_DEVICE_HOOK", "PHP_ADDON_CONFIG"]) {
  const heredoc = deployScript.match(new RegExp(`<<'${marker}'\\n([\\s\\S]*?)\\n${marker}`));
  assert.ok(heredoc, `${marker} deploy heredoc should exist`);
  const lint = spawnSync("php", ["-l"], { input: heredoc[1], encoding: "utf8" });
  assert.equal(lint.status, 0, `${marker} must contain valid PHP: ${lint.stderr || lint.stdout}`);
}
const remoteTmpPreflight = deployScript.match(/<<'REMOTE_TMP_PREFLIGHT'\n([\s\S]*?)\nREMOTE_TMP_PREFLIGHT/);
assert.ok(remoteTmpPreflight, "Remote upload preflight should exist");
const remoteTmpPreflightSyntax = spawnSync("bash", ["-n"], { input: remoteTmpPreflight[1], encoding: "utf8" });
assert.equal(remoteTmpPreflightSyntax.status, 0, remoteTmpPreflightSyntax.stderr || "Remote upload preflight must be valid Bash");
const remoteUploadCleanup = deployScript.match(/<<'REMOTE_UPLOAD_CLEANUP'\n([\s\S]*?)\nREMOTE_UPLOAD_CLEANUP/);
assert.ok(remoteUploadCleanup, "Interrupted uploads should have a remote cleanup script");
const remoteUploadCleanupSyntax = spawnSync("bash", ["-n"], { input: remoteUploadCleanup[1], encoding: "utf8" });
assert.equal(remoteUploadCleanupSyntax.status, 0, remoteUploadCleanupSyntax.stderr || "Remote upload cleanup must be valid Bash");
const apiRemoteDeployScript = deployScript.match(/<<'REMOTE_SCRIPT'\n([\s\S]*?)\nREMOTE_SCRIPT/);
assert.ok(apiRemoteDeployScript, "Remote deploy script should exist");
const remoteDeploySyntax = spawnSync("bash", ["-n"], { input: apiRemoteDeployScript[1], encoding: "utf8" });
assert.equal(remoteDeploySyntax.status, 0, remoteDeploySyntax.stderr || "Remote deploy script must be valid Bash");
assert.match(deployScript, /VODOPS_ADDON_NAME="vodops"/);
assert.match(deployScript, /dist\/vodops\.tar\.gz/);
assert.match(deployScript, /DEPLOY_SCOPE="\$\{DEPLOY_SCOPE:-all\}"/);
assert.match(deployScript, /if \[\[ "\$DEPLOY_SCOPE" == "vodops" \]\]/);
assert.match(deployScript, /application\/admin\/controller\/Vodops\.php/);
assert.match(deployScript, /application\/admin\/controller\/Douban\.php/);
assert.match(deployScript, /application\/admin\/view_new\/vodops\/index\.html/);
assert.match(deployScript, /legacy_douban_dir="\$maccms_root\/addons\/douban"/);
assert.match(deployScript, /\.vodops-deploy-state/);
assert.match(deployScript, /cp -a "\$legacy_douban_dir" "\$state_dir\/addons\/douban"/);
assert.match(deployScript, /rm -rf "\$legacy_douban_dir"/);
assert.match(deployScript, /application\/index\/controller\/Douban\.php/);
assert.match(deployScript, /rm -f "\$legacy_index_controller_target"/);
assert.match(deployScript, /application\/extra\/quickmenu\.php/);
assert.match(deployScript, /\$managedRoutes[\s\S]*?vodops\/videos[\s\S]*?vodops\/quality[\s\S]*?vodops\/douban[\s\S]*?douban\/index/);
assert.match(deployScript, /视频管理,vodops\/videos[\s\S]*?数据质量与修复,vodops\/quality[\s\S]*?豆瓣匹配与同步,vodops\/douban/);
assert.match(deployScript, /count\(array_keys\(\$verified, \$entry, true\)\) !== 1/);
assert.match(deployScript, /workspace eq 'videos'[\s\S]*?workspace eq 'douban'[\s\S]*?addons\/vodops\/view\/videos\/index[\s\S]*?Vodops admin page verification failed/);
assert.match(deployScript, /vodops_lock/);
assert.match(deployScript, /vodops_scan/);
assert.match(deployScript, /vodops_issue/);
assert.match(deployScript, /vodops_fingerprint/);
assert.match(deployScript, /vodops_repair_log/);
assert.match(deployScript, /douban_vod_meta/);
assert.match(deployScript, /douban_task/);
assert.match(deployScript, /douban_log/);
assert.match(deployScript, /douban_review_candidate/);
assert.match(deployScript, /douban_scan_issue/);
assert.match(deployScript, /response_end/);
assert.match(deployScript, /array_filter/);
assert.match(deployScript, /Vodops response_end hook removal failed/);
assert.match(deployScript, /bin\/vodops-worker\.php/);
assert.match(deployScript, /crontab -l/);
assert.match(deployScript, /flock/);
assert.match(deployScript, /install_vodops_worker_cron preflight/);
assert.match(deployScript, /execution_mode/);
assert.match(deployScript, /lease_until/);
assert.match(deployScript, /next_run_at/);
assert.match(deployScript, /application\/index\/controller\/Pingfangdevice\.php/);
assert.match(deployScript, /application_source="\$addon_dir\/application\/index\/controller\/Pingfangdevice\.php"/);
assert.doesNotMatch(deployScript, /bridge_(?:source|target|backup)/);
assert.match(deployScript, /application\/extra\/addons\.php/);
assert.match(deployScript, /install\.sql/);
assert.match(deployScript, /php -l "\$php_file"/);
assert.doesNotMatch(deployScript, /str_starts_with/);
assert.match(deployScript, /Addon app_begin hook verification failed/);
assert.match(deployScript, /COLUMN_NAME IN \(/);
assert.match(deployScript, /opcache_invalidate\(\$path, true\)/);
assert.doesNotMatch(deployScript, /fwrite\(STDERR/);
assert.match(deployScript, /COLUMN_NAME = \?/);
assert.match(deployScript, /Device session schema verification failed/);
assert.match(deployScript, /DEPLOY_CLEAR_CACHE/);
assert.match(deployScript, /maccms_root="\$\(dirname "\$DEPLOY_PATH"\)"/);
assert.match(deployScript, /runtime\/cache/);
assert.match(deployScript, /runtime\/temp/);
assert.match(deployScript, /view\/_cache/);
assert.match(deployScript, /find "\$cache_dir" -mindepth 1/);
assert.match(deployScript, /existing.*config/i);
assert.doesNotMatch(deployScript, /DEPLOY_PASSWORD=/);

const remoteDeployScript = deployScript.match(/<<'REMOTE_SCRIPT'\n([\s\S]*?)\nREMOTE_SCRIPT/)?.[1] || "";
const autoRollbackFunction =
  remoteDeployScript.match(/restore_vodops_deploy_snapshot\(\) \{\n[\s\S]*?\n\}/)?.[0] || "";
assert.ok(autoRollbackFunction, "VodOps deployment should expose an automatic file rollback function");
const autoRollbackFixture = mkdtempSync(path.join(tmpdir(), "vodops-auto-rollback-test-"));
try {
  const siteRoot = path.join(autoRollbackFixture, "site");
  const addonsRoot = path.join(siteRoot, "addons");
  const backupRoot = path.join(addonsRoot, "vodops.backup.20260811120000");
  const stateRoot = path.join(backupRoot, ".vodops-deploy-state");
  const adminControllerRoot = path.join(siteRoot, "application", "admin", "controller");
  const adminViewRoot = path.join(siteRoot, "application", "admin", "view_new", "vodops");
  const indexControllerRoot = path.join(siteRoot, "application", "index", "controller");
  const extraRoot = path.join(siteRoot, "application", "extra");
  const cronCapture = path.join(autoRollbackFixture, "restored.crontab");
  for (const directory of [
    path.join(addonsRoot, "vodops"),
    path.join(addonsRoot, "douban"),
    path.join(stateRoot, "addons", "douban"),
    path.join(stateRoot, "application", "admin", "controller"),
    path.join(stateRoot, "application", "admin", "view_new", "vodops"),
    path.join(stateRoot, "application", "index", "controller"),
    path.join(stateRoot, "application", "extra"),
    adminControllerRoot,
    adminViewRoot,
    indexControllerRoot,
    extraRoot,
  ]) {
    mkdirSync(directory, { recursive: true });
  }
  writeFileSync(path.join(backupRoot, "info.ini"), "name = vodops\nold addon\n");
  writeFileSync(path.join(backupRoot, "old-vodops.txt"), "old vodops\n");
  writeFileSync(path.join(stateRoot, "vodops-addon-present"), "");
  writeFileSync(path.join(stateRoot, "addons", "douban", "info.ini"), "name = douban\n");
  writeFileSync(path.join(stateRoot, "addons", "douban", "old-douban.txt"), "old douban\n");
  writeFileSync(path.join(stateRoot, "application", "admin", "controller", "Vodops.php"), "old vodops controller\n");
  writeFileSync(path.join(stateRoot, "application", "admin", "controller", "Douban.php"), "old douban controller\n");
  writeFileSync(path.join(stateRoot, "application", "admin", "view_new", "vodops", "index.html"), "old view\n");
  writeFileSync(path.join(stateRoot, "application", "index", "controller", "Douban.php"), "old public bridge\n");
  writeFileSync(path.join(stateRoot, "application", "extra", "quickmenu.php"), "old quickmenu\n");
  writeFileSync(path.join(stateRoot, "application", "extra", "addons.php"), "old hooks\n");
  writeFileSync(path.join(stateRoot, "crontab"), "old cron\n");
  writeFileSync(path.join(addonsRoot, "vodops", "new-vodops.txt"), "new vodops\n");
  writeFileSync(path.join(addonsRoot, "douban", "new-douban.txt"), "new douban\n");
  writeFileSync(path.join(adminControllerRoot, "Vodops.php"), "new vodops controller\n");
  writeFileSync(path.join(adminControllerRoot, "Douban.php"), "new douban controller\n");
  writeFileSync(path.join(adminViewRoot, "index.html"), "new view\n");
  writeFileSync(path.join(indexControllerRoot, "Douban.php"), "new public bridge\n");
  writeFileSync(path.join(extraRoot, "quickmenu.php"), "new quickmenu\n");
  writeFileSync(path.join(extraRoot, "addons.php"), "new hooks\n");

  const autoRollbackResult = spawnSync("bash", [], {
    encoding: "utf8",
    input: `set -euo pipefail\n${autoRollbackFunction}\ncrontab() { cp "$1" ${JSON.stringify(cronCapture)}; }\nrestore_vodops_deploy_snapshot ${JSON.stringify(backupRoot)} ${JSON.stringify(siteRoot)} vodops 1\n`,
  });
  assert.equal(autoRollbackResult.status, 0, autoRollbackResult.stderr || autoRollbackResult.stdout);
  assert.ok(existsSync(path.join(addonsRoot, "vodops", "old-vodops.txt")));
  assert.ok(existsSync(path.join(addonsRoot, "douban", "old-douban.txt")));
  assert.equal(readFileSync(path.join(adminControllerRoot, "Vodops.php"), "utf8"), "old vodops controller\n");
  assert.equal(readFileSync(path.join(adminControllerRoot, "Douban.php"), "utf8"), "old douban controller\n");
  assert.equal(readFileSync(path.join(adminViewRoot, "index.html"), "utf8"), "old view\n");
  assert.equal(readFileSync(path.join(indexControllerRoot, "Douban.php"), "utf8"), "old public bridge\n");
  assert.equal(readFileSync(path.join(extraRoot, "quickmenu.php"), "utf8"), "old quickmenu\n");
  assert.equal(readFileSync(path.join(extraRoot, "addons.php"), "utf8"), "old hooks\n");
  assert.equal(readFileSync(cronCapture, "utf8"), "old cron\n");
  const failedVodops = readdirSync(addonsRoot).find((name) => name.startsWith("vodops.failed."));
  const failedDouban = readdirSync(addonsRoot).find((name) => name.startsWith("douban.failed."));
  assert.ok(failedVodops && existsSync(path.join(addonsRoot, failedVodops, "new-vodops.txt")));
  assert.ok(failedDouban && existsSync(path.join(addonsRoot, failedDouban, "new-douban.txt")));
} finally {
  rmSync(autoRollbackFixture, { recursive: true, force: true });
}

const gameDeployScript = readFileSync(path.join(root, "scripts/deploy/deploy-game-server.sh"), "utf8");
const gameDeployMode = statSync(path.join(root, "scripts/deploy/deploy-game-server.sh")).mode & 0o777;
assert.equal(gameDeployMode & 0o111, 0o111, "game deployment script must remain executable");
assert.match(gameDeployScript, /^#!\/usr\/bin\/env bash/);
assert.match(gameDeployScript, /set -euo pipefail/);
assert.match(gameDeployScript, /dist\/pingfanggames-server\.tar\.gz/);
assert.match(gameDeployScript, /GAME_TICKET_SECRET/);
assert.match(gameDeployScript, /GAME_ALLOWED_ORIGINS/);
assert.match(gameDeployScript, /pingfanggames\.service/);
assert.match(gameDeployScript, /pingfanggames\.conf/);
assert.match(gameDeployScript, /systemctl restart/);
assert.match(gameDeployScript, /healthz/);
assert.match(gameDeployScript, /nginx -t/);
assert.match(gameDeployScript, /\/etc\/init\.d\/nginx reload/);
assert.match(gameDeployScript, /pingfangdevice\/config\.php/);
assert.doesNotMatch(gameDeployScript, /fwrite\(STDERR/);
assert.doesNotMatch(gameDeployScript, /source "\$service_env"/);
assert.doesNotMatch(gameDeployScript, /DEPLOY_PASSWORD=/);

const invalidGameDeploySiteHost = spawnSync("bash", ["scripts/deploy/deploy-game-server.sh"], {
  cwd: root,
  encoding: "utf8",
  env: {
    ...process.env,
    DEPLOY_HOST: "example.invalid",
    DEPLOY_USER: "deploy",
    DEPLOY_PATH: "/tmp/maccms/template",
    DEPLOY_SITE_HOST: "https://www.example.com/"
  }
});
assert.notEqual(invalidGameDeploySiteHost.status, 0);
assert.match(invalidGameDeploySiteHost.stderr, /DEPLOY_SITE_HOST must be a hostname/);

const invalidGameDeploySiteScheme = spawnSync("bash", ["scripts/deploy/deploy-game-server.sh"], {
  cwd: root,
  encoding: "utf8",
  env: {
    ...process.env,
    DEPLOY_HOST: "example.invalid",
    DEPLOY_USER: "deploy",
    DEPLOY_PATH: "/tmp/maccms/template",
    DEPLOY_SITE_HOST: "www.example.com",
    DEPLOY_SITE_SCHEME: "ftp"
  }
});
assert.notEqual(invalidGameDeploySiteScheme.status, 0);
assert.match(invalidGameDeploySiteScheme.stderr, /DEPLOY_SITE_SCHEME must be http or https/);

const invalidGameDeployOrigin = spawnSync("bash", ["scripts/deploy/deploy-game-server.sh"], {
  cwd: root,
  encoding: "utf8",
  env: {
    ...process.env,
    DEPLOY_HOST: "example.invalid",
    DEPLOY_USER: "deploy",
    DEPLOY_PATH: "/tmp/maccms/template",
    DEPLOY_SITE_HOST: "www.example.com",
    DEPLOY_GAME_ALLOWED_ORIGINS: "https://www.example.com/path"
  }
});
assert.notEqual(invalidGameDeployOrigin.status, 0);
assert.match(invalidGameDeployOrigin.stderr, /DEPLOY_GAME_ALLOWED_ORIGINS must contain exact HTTP origins/);

assert.match(deployScript, /readlink -f -- "\$DEPLOY_PATH"/);
assert.match(deployScript, /application\/database\.php is missing next to DEPLOY_PATH/);
assert.match(deployScript, /cleanup_deploy_files/);
assert.match(deployScript, /snapshot_release/);
assert.match(deployScript, /restore_release/);
assert.match(deployScript, /Deployment failed; restoring the pre-deploy filesystem snapshot/);
assert.match(deployScript, /release_committed=1/);
assert.doesNotMatch(deployScript, /rm -rf "\$deploy_tmp_dir" "\$REMOTE_TMP"/);

const deployHarnessRoot = mkdtempSync(path.join(tmpdir(), "pingfang-deploy-test-"));
const deployHarnessLog = path.join(deployHarnessRoot, "commands.log");
const fakeDeployCommand = [
  "#!/usr/bin/env bash",
  "set -euo pipefail",
  'command_name="$(basename "$0")"',
  'printf "%s" "$command_name" >> "$DEPLOY_TEST_LOG"',
  'printf "\\t%s" "$@" >> "$DEPLOY_TEST_LOG"',
  'printf "\\n" >> "$DEPLOY_TEST_LOG"',
  'if [[ "$command_name" == "npm" && "$*" == "run package" ]]; then',
  '  node scripts/build/package-theme.mjs',
  'fi',
  'if [[ "$command_name" == "scp" && -n "${DEPLOY_TEST_FAIL_SCP_MATCH:-}" && "$*" == *"$DEPLOY_TEST_FAIL_SCP_MATCH"* ]]; then',
  "  exit 73",
  "fi",
  'if [[ "$command_name" == "ssh" ]]; then',
  '  if [[ -n "${DEPLOY_TEST_FAIL_SSH_MATCH:-}" && "$*" == *"$DEPLOY_TEST_FAIL_SSH_MATCH"* ]]; then',
  "    exit 74",
  "  fi",
  '  cat >> "$DEPLOY_TEST_LOG"',
  "fi",
  ""
].join("\n");
for (const command of ["npm", "ssh", "scp"]) {
  const commandPath = path.join(deployHarnessRoot, command);
  writeFileSync(commandPath, fakeDeployCommand);
  chmodSync(commandPath, 0o755);
}

try {
  const deployHarnessEnv = {
    ...process.env,
    PATH: deployHarnessRoot + ":" + process.env.PATH,
    DEPLOY_TEST_LOG: deployHarnessLog,
    DEPLOY_HOST: "example.invalid",
    DEPLOY_USER: "deploy",
    DEPLOY_PATH: "/tmp/maccms/template",
    DEPLOY_IDENTITY_FILE: "",
    DEPLOY_PASSWORD: "",
    DEPLOY_SITE_HOST: "",
    DEPLOY_TEST_FAIL_SCP_MATCH: "",
    DEPLOY_TEST_FAIL_SSH_MATCH: ""
  };
  const invalidDeployScope = spawnSync("bash", ["scripts/deploy/deploy-theme.sh"], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...deployHarnessEnv,
      DEPLOY_SCOPE: "invalid"
    }
  });
  assert.notEqual(invalidDeployScope.status, 0);
  assert.match(invalidDeployScope.stderr, /DEPLOY_SCOPE must be all, theme, backend, api, or vodops/);

  writeFileSync(deployHarnessLog, "");
  const apiOnlyDeploy = spawnSync("bash", ["scripts/deploy/deploy-theme.sh"], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...deployHarnessEnv,
      DEPLOY_SCOPE: "api"
    }
  });
  assert.equal(apiOnlyDeploy.status, 0, apiOnlyDeploy.stderr);
  const apiOnlyDeployLog = readFileSync(deployHarnessLog, "utf8");
  assert.match(apiOnlyDeployLog, /npm\trun\ttest:backend\n/);
  assert.doesNotMatch(apiOnlyDeployLog, /npm\ttest\n/);
  assert.match(apiOnlyDeployLog, /scp[^\n]*\tdist\/pingfangapi\.tar\.gz/);
  assert.doesNotMatch(apiOnlyDeployLog, /scp[^\n]*\tdist\/pingfangvideo\.tar\.gz/);
  assert.doesNotMatch(apiOnlyDeployLog, /scp[^\n]*\tdist\/pingfangdevice\.tar\.gz/);
  assert.match(apiOnlyDeployLog, /ssh[\s\S]*DEPLOY_SCOPE=api/);

  writeFileSync(deployHarnessLog, "");
  const repeatedApiOnlyDeploy = spawnSync("bash", ["scripts/deploy/deploy-theme.sh"], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...deployHarnessEnv,
      DEPLOY_SCOPE: "api"
    }
  });
  assert.equal(repeatedApiOnlyDeploy.status, 0, repeatedApiOnlyDeploy.stderr);
  const repeatedApiOnlyDeployLog = readFileSync(deployHarnessLog, "utf8");
  assert.match(repeatedApiOnlyDeployLog, /npm\trun\ttest:backend/);
  assert.doesNotMatch(repeatedApiOnlyDeployLog, /npm\ttest\n/);
  assert.match(repeatedApiOnlyDeployLog, /scp[^\n]*\tdist\/pingfangapi\.tar\.gz/);

  writeFileSync(deployHarnessLog, "");
  const backendDeploy = spawnSync("bash", ["scripts/deploy/deploy-theme.sh"], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...deployHarnessEnv,
      DEPLOY_SCOPE: "backend"
    }
  });
  assert.equal(backendDeploy.status, 0, backendDeploy.stderr);
  const backendDeployLog = readFileSync(deployHarnessLog, "utf8");
  assert.match(backendDeployLog, /npm\trun\ttest:backend\n/);
  assert.doesNotMatch(backendDeployLog, /npm\ttest\n/);
  assert.doesNotMatch(backendDeployLog, /scp[^\n]*\tdist\/pingfangvideo\.tar\.gz/);
  assert.match(backendDeployLog, /scp[^\n]*\tdist\/pingfangdevice\.tar\.gz/);
  assert.match(backendDeployLog, /scp[^\n]*\tdist\/pingfangapi\.tar\.gz/);
  assert.match(backendDeployLog, /ssh[\s\S]*DEPLOY_SCOPE=backend/);

  writeFileSync(deployHarnessLog, "");
  const fullDeploy = spawnSync("bash", ["scripts/deploy/deploy-theme.sh"], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...deployHarnessEnv,
      DEPLOY_SCOPE: ""
    }
  });
  assert.equal(fullDeploy.status, 0, fullDeploy.stderr);
  const fullDeployLog = readFileSync(deployHarnessLog, "utf8");
  assert.match(fullDeployLog, /scp[^\n]*\tdist\/pingfangvideo\.tar\.gz/);
  assert.match(fullDeployLog, /scp[^\n]*\tdist\/pingfangdevice\.tar\.gz/);
  assert.match(fullDeployLog, /scp[^\n]*\tdist\/pingfangapi\.tar\.gz/);
  assert.match(fullDeployLog, /ssh[\s\S]*DEPLOY_SCOPE=all/);

  writeFileSync(deployHarnessLog, "");
  const themeOnlyDeploy = spawnSync("bash", ["scripts/deploy/deploy-theme.sh"], {
    cwd: root,
    encoding: "utf8",
    env: { ...deployHarnessEnv, DEPLOY_SCOPE: "theme" }
  });
  assert.equal(themeOnlyDeploy.status, 0, themeOnlyDeploy.stderr);
  const themeOnlyDeployLog = readFileSync(deployHarnessLog, "utf8");
  assert.match(themeOnlyDeployLog, /scp[^\n]*\tdist\/pingfangvideo\.tar\.gz/);
  assert.doesNotMatch(themeOnlyDeployLog, /scp[^\n]*\tdist\/(?:pingfangdevice|pingfangapi|vodops)\.tar\.gz/);
  assert.match(themeOnlyDeployLog, /THEME_ARCHIVE_SHA=[a-f0-9]{64}/);

  writeFileSync(deployHarnessLog, "");
  const interruptedScp = spawnSync("bash", ["scripts/deploy/deploy-theme.sh"], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...deployHarnessEnv,
      DEPLOY_SCOPE: "api",
      DEPLOY_TEST_FAIL_SCP_MATCH: "pingfangapi.tar.gz"
    }
  });
  assert.equal(interruptedScp.status, 73, interruptedScp.stderr);
  const interruptedScpLog = readFileSync(deployHarnessLog, "utf8");
  assert.match(interruptedScpLog, /scp[^\n]*pingfangapi\.tar\.gz/);
  assert.match(interruptedScpLog, /rm -f -- "\$archive"/);

  writeFileSync(deployHarnessLog, "");
  const interruptedRemoteDeploy = spawnSync("bash", ["scripts/deploy/deploy-theme.sh"], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...deployHarnessEnv,
      DEPLOY_SCOPE: "api",
      DEPLOY_TEST_FAIL_SSH_MATCH: "DEVICE_SESSION_HASH="
    }
  });
  assert.equal(interruptedRemoteDeploy.status, 74, interruptedRemoteDeploy.stderr);
  const interruptedRemoteDeployLog = readFileSync(deployHarnessLog, "utf8");
  assert.match(interruptedRemoteDeployLog, /ssh[^\n]*DEVICE_SESSION_HASH=/);
  assert.match(interruptedRemoteDeployLog, /rm -f -- "\$archive"/);
} finally {
  rmSync(deployHarnessRoot, { recursive: true, force: true });
}

const invalidDeploySiteHost = spawnSync("bash", ["scripts/deploy/deploy-theme.sh"], {
  cwd: root,
  encoding: "utf8",
  env: {
    ...process.env,
    DEPLOY_HOST: "example.invalid",
    DEPLOY_USER: "deploy",
    DEPLOY_PATH: "/tmp/maccms/template",
    DEPLOY_SITE_HOST: "https://www.example.com/"
  }
});
assert.notEqual(invalidDeploySiteHost.status, 0);
assert.match(invalidDeploySiteHost.stderr, /DEPLOY_SITE_HOST must be a hostname/);

const invalidDeploySiteScheme = spawnSync("bash", ["scripts/deploy/deploy-theme.sh"], {
  cwd: root,
  encoding: "utf8",
  env: {
    ...process.env,
    DEPLOY_HOST: "example.invalid",
    DEPLOY_USER: "deploy",
    DEPLOY_PATH: "/tmp/maccms/template",
    DEPLOY_SITE_HOST: "www.example.com",
    DEPLOY_SITE_SCHEME: "ftp"
  }
});
assert.notEqual(invalidDeploySiteScheme.status, 0);
assert.match(invalidDeploySiteScheme.stderr, /DEPLOY_SITE_SCHEME must be http or https/);

const invalidDeployPath = spawnSync("bash", ["scripts/deploy/deploy-theme.sh"], {
  cwd: root,
  encoding: "utf8",
  env: {
    ...process.env,
    DEPLOY_HOST: "example.invalid",
    DEPLOY_USER: "deploy",
    DEPLOY_PATH: "/"
  }
});
assert.notEqual(invalidDeployPath.status, 0);
assert.match(invalidDeployPath.stderr, /DEPLOY_PATH must be an absolute MacCMS template directory/);

const invalidRemoteArchivePath = spawnSync("bash", ["scripts/deploy/deploy-theme.sh"], {
  cwd: root,
  encoding: "utf8",
  env: {
    ...process.env,
    DEPLOY_HOST: "example.invalid",
    DEPLOY_USER: "deploy",
    DEPLOY_PATH: "/tmp/maccms/template",
    DEPLOY_REMOTE_API_ADDON_TMP: "/tmp"
  }
});
assert.notEqual(invalidRemoteArchivePath.status, 0);
assert.match(invalidRemoteArchivePath.stderr, /DEPLOY_REMOTE_API_ADDON_TMP must be a single \.tar\.gz file directly under \/tmp/);

const invalidDeployScope = spawnSync("bash", ["scripts/deploy/deploy-theme.sh"], {
  cwd: root,
  encoding: "utf8",
  env: {
    ...process.env,
    DEPLOY_HOST: "example.invalid",
    DEPLOY_USER: "deploy",
    DEPLOY_PATH: "/tmp/maccms/template",
    DEPLOY_SCOPE: "theme-only",
  }
});
assert.notEqual(invalidDeployScope.status, 0);
assert.match(invalidDeployScope.stderr, /DEPLOY_SCOPE must be all, theme, backend, api, or vodops/);

const rollbackScript = readFileSync(path.join(root, "scripts/deploy/rollback-theme.sh"), "utf8");
assert.match(rollbackScript, /^#!\/usr\/bin\/env bash/);
assert.match(rollbackScript, /set -euo pipefail/);
assert.match(rollbackScript, /\$\{DEPLOY_HOST/);
assert.match(rollbackScript, /\$\{DEPLOY_USER/);
assert.match(rollbackScript, /\$\{DEPLOY_PORT/);
assert.match(rollbackScript, /\$\{DEPLOY_PATH/);
assert.match(rollbackScript, /ROLLBACK_BACKUP/);
assert.match(rollbackScript, /ROLLBACK_SCOPE/);
assert.match(rollbackScript, /ROLLBACK_SCOPE must be theme or vodops/);
assert.match(rollbackScript, /rollback_vodops/);
assert.match(rollbackScript, /vodops\.backup/);
assert.match(rollbackScript, /application\/admin\/controller\/Douban\.php/);
assert.match(rollbackScript, /vodops-rollback-payload/);
assert.match(rollbackScript, /\.vodops-deploy-state/);
assert.match(rollbackScript, /state_dir\/addons\/douban/);
assert.match(rollbackScript, /legacy_index_controller_target/);
assert.match(rollbackScript, /restore_optional_file/);
assert.match(rollbackScript, /SSHPASS/);
assert.match(rollbackScript, /DEPLOY_IDENTITY_FILE/);
assert.match(rollbackScript, /IdentitiesOnly=yes/);
assert.match(rollbackScript, /find \. -maxdepth 1 -type d -name "\$\{THEME_NAME\}\.backup\.\*"/);
assert.match(rollbackScript, /pingfangvideo\.failed/);
assert.match(rollbackScript, /cp -a "\$backup" "\$THEME_NAME"/);
assert.match(rollbackScript, /DEPLOY_CLEAR_CACHE/);
assert.match(rollbackScript, /runtime\/cache/);
assert.doesNotMatch(rollbackScript, /DEPLOY_PASSWORD=/);

const remoteRollbackScript = rollbackScript.match(/<<'REMOTE_SCRIPT'\n([\s\S]*?)\nREMOTE_SCRIPT/)?.[1] || "";
assert.ok(remoteRollbackScript, "rollback script should expose a remote payload");
const rollbackFixture = mkdtempSync(path.join(tmpdir(), "vodops-rollback-test-"));
try {
  const siteRoot = path.join(rollbackFixture, "site");
  const backupRoot = path.join(siteRoot, "addons", "vodops.backup.20260810120000");
  const stateRoot = path.join(backupRoot, ".vodops-deploy-state");
  const adminControllerRoot = path.join(siteRoot, "application", "admin", "controller");
  const adminViewRoot = path.join(siteRoot, "application", "admin", "view_new", "vodops");
  const indexControllerRoot = path.join(siteRoot, "application", "index", "controller");
  for (const directory of [
    path.join(siteRoot, "template"),
    path.join(siteRoot, "addons", "vodops"),
    path.join(siteRoot, "addons", "douban"),
    path.join(siteRoot, "runtime"),
    path.join(stateRoot, "addons", "douban", "application", "admin", "controller"),
    path.join(stateRoot, "application", "admin", "controller"),
    path.join(stateRoot, "application", "admin", "view_new", "vodops"),
    path.join(stateRoot, "application", "index", "controller"),
    adminControllerRoot,
    adminViewRoot,
    indexControllerRoot,
  ]) {
    mkdirSync(directory, { recursive: true });
  }

  writeFileSync(path.join(backupRoot, "info.ini"), "name = vodops\ntitle = legacy vodops\n");
  writeFileSync(path.join(backupRoot, "legacy-vodops.txt"), "legacy vodops\n");
  writeFileSync(path.join(stateRoot, "vodops-addon-present"), "");
  writeFileSync(path.join(stateRoot, "addons", "douban", "info.ini"), "name = douban\n");
  writeFileSync(path.join(stateRoot, "addons", "douban", "legacy-douban.txt"), "legacy douban\n");
  writeFileSync(
    path.join(stateRoot, "addons", "douban", "application", "admin", "controller", "Douban.php"),
    "<?php\nnamespace app\\admin\\controller;\nclass Douban {}\n",
  );
  writeFileSync(
    path.join(stateRoot, "application", "admin", "controller", "Vodops.php"),
    "<?php\nnamespace app\\admin\\controller;\nclass Vodops {}\n",
  );
  writeFileSync(
    path.join(stateRoot, "application", "admin", "controller", "Douban.php"),
    "<?php\nnamespace app\\admin\\controller;\nclass Douban {}\n",
  );
  writeFileSync(path.join(stateRoot, "application", "admin", "view_new", "vodops", "index.html"), "X-CSRF-Token legacy\n");
  writeFileSync(path.join(siteRoot, "addons", "vodops", "current-vodops.txt"), "current\n");
  writeFileSync(path.join(siteRoot, "addons", "douban", "current-douban.txt"), "current\n");
  writeFileSync(path.join(adminControllerRoot, "Vodops.php"), "<?php\nclass CurrentVodops {}\n");
  writeFileSync(path.join(adminControllerRoot, "Douban.php"), "<?php\nclass CurrentDouban {}\n");
  writeFileSync(path.join(adminViewRoot, "index.html"), "X-CSRF-Token current\n");
  writeFileSync(path.join(indexControllerRoot, "Douban.php"), "<?php\nclass ObsoletePublicDouban {}\n");

  const rollbackResult = spawnSync("bash", [], {
    encoding: "utf8",
    input: remoteRollbackScript,
    env: {
      ...process.env,
      DEPLOY_PATH: path.join(siteRoot, "template"),
      THEME_NAME: "pingfangvideo",
      DEPLOY_CLEAR_CACHE: "0",
      ROLLBACK_SCOPE: "vodops",
      ROLLBACK_BACKUP: "vodops.backup.20260810120000",
      VODOPS_ADDON_NAME: "vodops",
    },
  });
  assert.equal(rollbackResult.status, 0, rollbackResult.stderr || rollbackResult.stdout);
  assert.ok(existsSync(path.join(siteRoot, "addons", "vodops", "legacy-vodops.txt")));
  assert.ok(existsSync(path.join(siteRoot, "addons", "douban", "legacy-douban.txt")));
  assert.doesNotMatch(readFileSync(path.join(adminControllerRoot, "Vodops.php"), "utf8"), /CurrentVodops/);
  assert.doesNotMatch(readFileSync(path.join(adminControllerRoot, "Douban.php"), "utf8"), /CurrentDouban/);
  assert.ok(!existsSync(path.join(indexControllerRoot, "Douban.php")), "an absent pre-merge public bridge should stay absent");
} finally {
  rmSync(rollbackFixture, { recursive: true, force: true });
}

const ciWorkflow = readFileSync(path.join(root, ".github/workflows/ci.yml"), "utf8");
assert.match(ciWorkflow, /name: Theme, Addons, Player, and Games CI/);
assert.match(ciWorkflow, /pull_request:/);
assert.match(ciWorkflow, /actions\/checkout@v4/);
assert.match(ciWorkflow, /actions\/setup-node@v4/);
assert.match(ciWorkflow, /node-version: 22/);
assert.match(ciWorkflow, /shivammathur\/setup-php@v2/);
assert.match(ciWorkflow, /php-version: "8\.4"/);
assert.match(ciWorkflow, /npm ci/);
assert.match(ciWorkflow, /npm test/);
assert.match(ciWorkflow, /npm run lint/);
assert.match(ciWorkflow, /npm run lint:template/);
assert.match(ciWorkflow, /npm run verify:compat/);
assert.match(ciWorkflow, /npm run verify:preview/);
assert.match(ciWorkflow, /npm run package/);
assert.match(ciWorkflow, /npm run verify:release/);
assert.match(ciWorkflow, /actions\/upload-artifact@v4/);
assert.match(ciWorkflow, /name: pingfangvideo-theme[\s\S]*path: dist\/pingfangvideo\.tar\.gz/);
assert.match(ciWorkflow, /name: pingfangdevice-addon[\s\S]*path: dist\/pingfangdevice\.tar\.gz/);
assert.match(ciWorkflow, /name: vodops-addon[\s\S]*path: dist\/vodops\.tar\.gz/);
assert.match(ciWorkflow, /name: pingfangplayer-player[\s\S]*path: dist\/pingfangplayer-player\.tar\.gz/);
assert.match(ciWorkflow, /name: pingfanggames-server[\s\S]*path: dist\/pingfanggames-server\.tar\.gz/);
assert.match(ciWorkflow, /name: pingfangapi-addon[\s\S]*path: dist\/pingfangapi\.tar\.gz/);

const deviceAddonInfo = readAddonFile("info.ini");
assert.match(deviceAddonInfo, /name = pingfangdevice/);
assert.match(deviceAddonInfo, /state = 1/);

const deviceAddonConfig = readAddonFile("config.php");
assert.match(deviceAddonConfig, /max_devices/);
assert.match(deviceAddonConfig, /'value'\s*=>\s*'3'/);
assert.match(deviceAddonConfig, /pfv_device_token/);
assert.match(deviceAddonConfig, /session_lifetime_days/);
assert.match(deviceAddonConfig, /game_ticket_secret/);
assert.match(deviceAddonConfig, /game_websocket_path/);

const deviceAddonHook = readAddonFile("Pingfangdevice.php");
assert.match(deviceAddonHook, /namespace addons\\pingfangdevice/);

const vodopsController = readFileSync(path.join(vodopsAddonRoot, "application/admin/controller/Vodops.php"), "utf8");
assert.match(vodopsController, /class Vodops extends Base/);
assert.match(vodopsController, /admin\/view_new/);
const vodopsHook = readFileSync(path.join(vodopsAddonRoot, "Vodops.php"), "utf8");
assert.doesNotMatch(vodopsHook, /responseEnd|runTrafficChunk/);
const vodopsView = readFileSync(path.join(vodopsAddonRoot, "application/admin/view_new/vodops/index.html"), "utf8");
assert.match(vodopsView, /X-CSRF-Token/);
assert.match(vodopsView, /不会自动修复、删除、合并或优化/);
assert.match(vodopsView, /id="vodopsScopeTypeId"/);
assert.match(vodopsView, /id="vodopsWorkerMode"/);
assert.match(vodopsView, /worker_mode/);
assert.match(vodopsView, /scope_label/);
assert.match(vodopsView, /runner_state_label/);
assert.match(vodopsView, /确认修改并复检/);
assert.match(vodopsView, /vodops\/rollbackRepair/);
assert.match(vodopsView, /workspace/);
assert.match(vodopsView, /addons\/vodops\/view\/index\/index/);
assert.match(vodopsView, /addons\/vodops\/view\/videos\/index/);
const vodLibrary = readFileSync(path.join(vodopsAddonRoot, "service/VodLibrary.php"), "utf8");
assert.match(vodLibrary, /v\.vod_id,v\.vod_name,v\.vod_status[\s\S]*?v\.vod_play_from/);
assert.doesNotMatch(vodLibrary, /->field\(["']\*["']\)|->count\(\)/);
const vodLibraryView = readFileSync(path.join(vodopsAddonRoot, "view/videos/index.html"), "utf8");
assert.match(vodLibraryView, /data-vod-library/);
assert.match(vodLibraryView, /history\.pushState/);
assert.match(vodLibraryView, /AI_CONCURRENCY = 2/);
assert.doesNotMatch(vodLibraryView, /location\.reload/);
const doubanBridge = readFileSync(path.join(vodopsAddonRoot, "application/admin/controller/Douban.php"), "utf8");
assert.match(doubanBridge, /addons\\vodops\\backend\\DoubanController/);
assert.doesNotMatch(doubanBridge, /->route\(/);
const doubanBackend = readFileSync(path.join(vodopsAddonRoot, "backend/DoubanController.php"), "utf8");
assert.match(doubanBackend, /namespace addons\\vodops\\backend/);
assert.match(doubanBackend, /class DoubanController extends Base/);
assert.match(doubanBackend, /public function startAudit\(\)/);
assert.match(doubanBackend, /public function calibrateByType\(\)/);
assert.match(doubanBackend, /redirect\(url\('vodops\/douban'/);
assert.doesNotMatch(doubanBackend, /fetch\(['"]index\/index/);
assert.doesNotMatch(doubanBackend, /view_path/);
const doubanData = readFileSync(path.join(vodopsAddonRoot, "service/DoubanData.php"), "utf8");
assert.match(doubanData, /namespace addons\\vodops\\service/);
assert.match(doubanData, /MATCH_DOUBAN_ID/);
assert.match(doubanData, /SYNC_DOUBAN/);
assert.match(doubanData, /CALIBRATE_SCORE/);
assert.match(doubanData, /conditionalVodUpdate/);
const doubanView = readFileSync(path.join(vodopsAddonRoot, "view/index/index.html"), "utf8");
assert.match(doubanView, /豆瓣匹配与同步/);
assert.doesNotMatch(doubanView, /<!doctype|<html|<body|豆瓣匹配工作台/i);
assert.doesNotMatch(doubanView, /url\('douban\/index'/);
assert.match(doubanView, /X-CSRF-Token/);
assert.match(doubanView, /\.douban-workspace \.system-box/);
assert.match(doubanView, /@keyframes douban-status-pulse/);
const integratedSql = readFileSync(path.join(vodopsAddonRoot, "install.sql"), "utf8");
for (const table of ["douban_config", "douban_vod_meta", "douban_task", "douban_log", "douban_review_candidate", "douban_scan", "douban_scan_issue"]) {
  assert.match(integratedSql, new RegExp("CREATE TABLE IF NOT EXISTS `__PREFIX__" + table + "`"));
}
const vodopsWorker = readFileSync(path.join(vodopsAddonRoot, "bin/vodops-worker.php"), "utf8");
assert.match(vodopsWorker, /App::initCommon/);
assert.match(vodopsWorker, /ensureScheduledScan/);
assert.match(vodopsWorker, /runWorker/);
const vodopsConfig = readFileSync(path.join(vodopsAddonRoot, "config.php"), "utf8");
assert.match(vodopsConfig, /scheduled_scan_hours/);
assert.match(vodopsConfig, /scheduled_scope_type_id/);
assert.match(vodopsConfig, /scheduled_batch_size/);
assert.match(deviceAddonHook, /extends Addons/);
assert.match(deviceAddonHook, /public function appBegin/);
assert.match(deviceAddonHook, /DeviceSession::syncActiveCookie/);

const deviceApplicationController = readAddonFile("application/index/controller/Pingfangdevice.php");
assert.match(deviceApplicationController, /namespace app\\index\\controller/);
assert.match(deviceApplicationController, /class Pingfangdevice extends Base/);
assert.match(deviceApplicationController, /use DeviceActions/);
assert.match(deviceApplicationController, /DeviceSession::listSessions/);
assert.match(deviceApplicationController, /DeviceSession::maxDeviceCount/);
assert.doesNotMatch(deviceApplicationController, /public function login\(\)/);

const deviceActions = readAddonFile("controller/DeviceActions.php");
assert.match(deviceActions, /trait DeviceActions/);
assert.match(deviceActions, /DeviceSession::registerLogin/);
assert.match(deviceActions, /DeviceSession::revokeSession/);
assert.match(deviceActions, /DeviceSession::logoutCurrentDevice/);
assert.match(deviceActions, /\$param \+= \['verify' => '', 'openid' => '', 'col' => ''\]/);
assert.match(deviceActions, /isPost\(\) \|\| !Request\(\)->isAjax\(\)/);

const apiAddonInfo = readApiAddonFile("info.ini");
assert.match(apiAddonInfo, /name = pingfangapi/);
assert.match(apiAddonInfo, /url = \/index\.php\/pingfangapi\/index\?action=home_v2&compact=1/);
const apiAddonConfig = readApiAddonFile("config.php");
assert.match(apiAddonConfig, /'name'\s*=>\s*'lazyload_image'/);
assert.match(apiAddonConfig, /'type'\s*=>\s*'image'/);
assert.match(apiAddonConfig, /template\/pingfangvideo\/images\/brand\/lazyload\.png/);
const apiRequestService = readApiAddonFile("service/ApiRequest.php");
assert.match(apiRequestService, /MAX_BODY_BYTES = 32768/);
assert.match(apiRequestService, /x-csrf-token/);
assert.match(apiRequestService, /private, no-store/);
assert.match(apiRequestService, /assertSameOrigin/);
assert.match(apiRequestService, /x-pingfang-request-scheme/);
assert.doesNotMatch(apiRequestService, /Access-Control-Allow-Origin/i);
const apiContentService = readApiAddonFile("service/ContentService.php");
assert.match(apiContentService, /url\('pingfangapi\/stream'/);
assert.doesNotMatch(apiContentService, /url\('pingfangapi\/player'/);
assert.doesNotMatch(apiContentService, /url\('vod\/player'/);
assert.match(apiContentService, /vod_recycle_time/);
assert.match(apiContentService, /mac_get_popedom_filter/);
assert.match(apiContentService, /vod_play_url/);
assert.match(apiContentService, /\$this->catalogIndexAvailable \? \$builder->force\('idx_pfapi_catalog'\) : \$builder/);
assert.match(
  apiContentService,
  /private function facetOptions[\s\S]*?\$configured = \$this->configuredFacet[\s\S]*?serialize\(\[\$facetQuery, \$configured\]\)[\s\S]*?\$this->summaryVodQuery[\s\S]*?array_filter\(\$configured/
);
assert.doesNotMatch(apiContentService, /preview\/data\.json|demo123/);
const apiApplicationController = readApiAddonFile("application/index/controller/Pingfangapi.php");
assert.match(apiApplicationController, /use app\\common\\controller\\All/);
assert.match(apiApplicationController, /class Pingfangapi extends All/);
assert.doesNotMatch(apiApplicationController, /class Pingfangapi extends Base/);
assert.equal(
  (apiApplicationController.match(/\$this->label_user\(\);/g) || []).length,
  3,
  "API index, player and stream actions must initialize the native MacCMS user context before checking permissions"
);
assert.equal(
  (apiApplicationController.match(/\$this->label_maccms\(\);/g) || []).length,
  1,
  "The player action must initialize native MacCMS template variables before rendering player HTML"
);
assert.match(apiApplicationController, /ApiRequest::decodeJson/);
assert.match(apiApplicationController, /requestHeaders/);
assert.match(apiApplicationController, /assertApiAccess/);
assert.match(apiApplicationController, /public function player\(\)/);
assert.match(apiApplicationController, /public function stream\(\)/);
assert.match(apiApplicationController, /'Location' => \$media\['url'\]/);
assert.match(apiApplicationController, /check_user_popedom/);
assert.match(apiApplicationController, /label_vod_play/);
assert.match(apiApplicationController, /public function _empty\(\)/);
assert.match(
  apiApplicationController,
  /return json\(\$response\['body'\], \$response\['status'\], \$this->responseHeaders\(\$response\['headers'\]\)\)/
);
assert.match(apiApplicationController, /\$headers\['X-Request-ID'\] = \$this->requestId/);
const apiAccountService = readApiAddonFile("service/AccountService.php");
assert.match(apiAccountService, /'ulog_points' => 0/);
assert.match(
  apiAccountService,
  /public function saveHistory[\s\S]*?'ulog_sid' => intval\(\$sourceId\),[\s\S]*?'ulog_nid' => intval\(\$episodeId\),[\s\S]*?field\('ulog_id'\)->where\(\$where\)->find\(\)[\s\S]*?'ulog_points' => 0/
);
assert.match(
  apiAccountService,
  /public function history[\s\S]*?'ulog_type' => 4,[\s\S]*?where\('ulog_sid', 'gt', 0\)[\s\S]*?where\('ulog_nid', 'gt', 0\)[\s\S]*?public function saveHistory/
);
assert.match(apiAccountService, /DeviceSession::registerLogin/);
assert.match(
  apiAccountService,
  /public function logout\(\)[\s\S]*?DeviceSession::logoutCurrentDevice[\s\S]*?catch \(\\Throwable \$e\)[\s\S]*?logFailure\('revoke logout device'[\s\S]*?model\('User'\)->logout\(\)[\s\S]*?rotateSession\(\)/
);
assert.doesNotMatch(apiAccountService, /token_hash.*=>/);
assert.match(apiAccountService, /public function requirements\(\)/);
assert.doesNotMatch(apiAccountService, /public function (?:register|recover|sendRegistrationCode)\b/);
assert.match(apiAccountService, /config\('blacks'\)/);
assert.match(apiAccountService, /'comment_ip' => function_exists\('mac_get_ip_long'\)/);
assert.match(apiAccountService, /\$model->getLastInsID\(\)/);
assert.match(deviceActions, /VodFilterOptions::filters\(input\(\)\)/);
assert.match(deviceActions, /public function filters\(\)/);
assert.match(deviceActions, /public function gameTicket\(\)/);
assert.match(deviceActions, /GameAccessTicket::issue\(\$user, \$game, \$clientId\)/);

const deviceAddonController = readAddonFile("controller/Index.php");
assert.match(deviceAddonController, /use DeviceActions/);
assert.match(deviceAddonController, /DeviceSession::listSessions/);
assert.match(deviceAddonController, /DeviceSession::maxDeviceCount/);
assert.match(deviceAddonController, /addon_url\('pingfangdevice\/index\/index'\)/);
assert.doesNotMatch(deviceAddonController, /public function login\(\)/);

const deviceSessionService = readAddonFile("service/DeviceSession.php");
assert.match(deviceSessionService, /const DEFAULT_MAX_DEVICES = 3/);
assert.match(deviceSessionService, /const TOKEN_COOKIE = 'pfv_device_token'/);
assert.match(deviceSessionService, /const MAX_DEVICES_LIMIT = 20/);
assert.match(deviceSessionService, /const DEFAULT_SESSION_LIFETIME_DAYS = 30/);
assert.match(deviceSessionService, /public static function registerLogin/);
assert.match(deviceSessionService, /public static function syncActiveCookie/);
assert.match(deviceSessionService, /public static function enforceDeviceLimit/);
assert.match(deviceSessionService, /public static function revokeSession/);
assert.match(deviceSessionService, /Failed to revoke current device session/);
assert.match(deviceSessionService, /设备撤销失败，请重试/);
assert.match(deviceSessionService, /hash_equals/);
assert.match(deviceSessionService, /syncCookie\('user_check'/);
assert.match(deviceSessionService, /revoked_reason' => 'device_limit'/);
assert.match(deviceSessionService, /revoked_reason' => 'session_expired'/);
assert.match(deviceSessionService, /Db::startTrans\(\)/);
assert.match(deviceSessionService, /device_token_cookie/);
assert.match(deviceSessionService, /htmlspecialchars/);
assert.match(deviceSessionService, /last_seen_time/);

const vodFilterOptionsService = readAddonFile("service/VodFilterOptions.php");
assert.match(vodFilterOptionsService, /class VodFilterOptions/);
assert.match(vodFilterOptionsService, /const VOD_TABLE = 'vod'/);
assert.match(vodFilterOptionsService, /public static function filters\(array \$input\)/);
assert.match(vodFilterOptionsService, /const CACHE_VERSION = 'v6'/);
assert.match(vodFilterOptionsService, /const MAX_OPTIONS = 1000/);
assert.match(vodFilterOptionsService, /responseParams/);
assert.match(vodFilterOptionsService, /'area' => 'vod_area'/);
assert.match(vodFilterOptionsService, /'year' => 'vod_year'/);
assert.match(vodFilterOptionsService, /'lang' => 'vod_lang'/);
assert.match(vodFilterOptionsService, /Db::name\(self::VOD_TABLE\)/);
assert.match(vodFilterOptionsService, /distinct\(true\)/);
assert.match(vodFilterOptionsService, /configuredPriority/);
assert.match(vodFilterOptionsService, /namedOptions/);
assert.match(vodFilterOptionsService, /labelsForRawValue/);
assert.match(vodFilterOptionsService, /aliasQuery/);
assert.match(vodFilterOptionsService, /vod_extend_/);
assert.match(vodFilterOptionsService, /field\(\$field \. ' as value'\)/);
assert.doesNotMatch(vodFilterOptionsService, /where\('vod_status', 1\)|count\(\*\) as total|typeScope|withoutDimension/);
assert.match(vodFilterOptionsService, /isValidYearValue/);
assert.match(vodFilterOptionsService, /preg_match\('\/\^\[0-9\]\{4\}\$\/'/);
assert.match(vodFilterOptionsService, /array_slice\(\$options, 0, \$limit\)/);
assert.doesNotMatch(vodFilterOptionsService, /where\(\$field, 'regexp'/);
assert.match(vodFilterOptionsService, /date\('Y'\)/);

const deviceAddonSql = readAddonFile("install.sql");
assert.match(deviceAddonSql, /CREATE TABLE IF NOT EXISTS `__PREFIX__pingfang_device_session`/);
assert.match(deviceAddonSql, /`token_hash` char\(64\) NOT NULL/);
assert.match(deviceAddonSql, /`login_check_hash` char\(64\) NOT NULL/);
assert.match(deviceAddonSql, /information_schema\.COLUMNS/);
assert.match(deviceAddonSql, /PREPARE pingfang_login_check_hash_stmt/);
assert.match(deviceAddonSql, /UNIQUE KEY `uniq_token_hash`/);
assert.match(deviceAddonSql, /KEY `idx_user_active`/);
assert.doesNotMatch(deviceAddonSql, /DROP\s+TABLE/i);

const deviceAddonView = readAddonFile("view/index/index.html");
assert.match(deviceAddonView, /登录设备管理/);
assert.match(deviceAddonView, /当前设备/);
assert.match(deviceAddonView, /最近登录时间/);
assert.match(deviceAddonView, /踢下线/);
assert.match(deviceAddonView, /data-device-revoke/);
assert.match(deviceAddonView, /\{\$max_devices\}/);
assert.match(deviceAddonView, /device_label_display/);
assert.match(deviceAddonView, /"X-Requested-With": "XMLHttpRequest"/);

const categoryMaintenanceSql = readFileSync(path.join(root, "scripts/data/maccms-vod-category-maintenance.sql"), "utf8");
assert.match(categoryMaintenanceSql, /MacCMS V10 vod category maintenance/i);
assert.match(categoryMaintenanceSql, /SELECT type_id, type_pid, type_name/);
assert.match(categoryMaintenanceSql, /START TRANSACTION/);
assert.match(categoryMaintenanceSql, /UPDATE mac_vod v\s+JOIN mac_type t ON v\.type_id = t\.type_id/);
assert.match(categoryMaintenanceSql, /SET v\.type_id_1 = CASE/);
assert.match(categoryMaintenanceSql, /COALESCE\(v\.type_id_1, 0\)/);
assert.match(categoryMaintenanceSql, /ROLLBACK/);
assert.match(categoryMaintenanceSql, /COMMIT/);
assert.doesNotMatch(categoryMaintenanceSql, /DROP\s+TABLE/i);
assert.doesNotMatch(categoryMaintenanceSql, /TRUNCATE/i);

const categoryMaintenanceDoc = readFileSync(path.join(root, "docs/runbooks/maccms-vod-category-maintenance.md"), "utf8");
assert.match(categoryMaintenanceDoc, /mac_vod/);
assert.match(categoryMaintenanceDoc, /type_id_1/);
assert.match(categoryMaintenanceDoc, /mysqldump/);
assert.match(categoryMaintenanceDoc, /scripts\/data\/maccms-vod-category-maintenance\.sql/);

const templateLinter = readFileSync(path.join(root, "scripts/verify/lint-template.mjs"), "utf8");
assert.match(templateLinter, /maccms:vod/);
assert.match(templateLinter, /include file/);
assert.match(templateLinter, /forbiddenProductionPatterns/);
assert.match(templateLinter, /assertSafeAssetReference/);
assert.match(templateLinter, /value\.startsWith\("\{:url\("\)/);
assert.match(templateLinter, /preview\\\/data\\\.json/);
assert.match(templateLinter, /localhost/);
assert.match(templateLinter, /public\/digg\.html/);
assert.match(templateLinter, /public\/score\.html/);
assert.match(templateLinter, /public\/star\.html/);
assert.match(templateLinter, /maccms\.path without a trailing slash/);
assert.match(templateLinter, /Template lint passed/);

const compatVerifier = readFileSync(path.join(root, "scripts/verify/verify-compat.mjs"), "utf8");
assert.match(compatVerifier, /requiredThemeDirs/);
assert.match(
  compatVerifier,
  /const requiredThemeFiles = \[[\s\S]*"css\/base\.css"[\s\S]*"css\/themes-foundation\.css"[\s\S]*"css\/style\.css"[\s\S]*"css\/themes\.css"[\s\S]*"css\/games\.css"[\s\S]*"css\/responsive\.css"/
);
assert.match(compatVerifier, /html\/label\/comics\.html/);
assert.match(compatVerifier, /html\/label\/qixi\.html/);
assert.match(compatVerifier, /html\/comment\/index\.html/);
assert.match(compatVerifier, /html\/comment\/ajax\.html/);
assert.match(compatVerifier, /html\/rss\/rss\.html/);
assert.match(compatVerifier, /html\/book\/index\.html/);
assert.match(compatVerifier, /html\/book\/report\.html/);
assert.match(compatVerifier, /html\/vod\/copyright\.html/);
assert.match(compatVerifier, /html\/vod\/player\.html/);
assert.match(compatVerifier, /html\/vod\/down\.html/);
assert.match(compatVerifier, /html\/vod\/detail_pwd\.html/);
assert.match(compatVerifier, /html\/vod\/plot\.html/);
assert.match(compatVerifier, /href="#"/);
assert.match(compatVerifier, /javascript:history/);
assert.match(compatVerifier, /Compatibility verification passed/);

const figmaBaselineValidator = readFileSync(path.join(root, "scripts/figma-product-baseline/validate-plan.mjs"), "utf8");
assert.match(
  figmaBaselineValidator,
  /const cssFiles = \[[\s\S]*"base\.css"[\s\S]*"themes-foundation\.css"[\s\S]*"style\.css"[\s\S]*"themes\.css"[\s\S]*"games\.css"[\s\S]*"responsive\.css"/
);
assert.match(figmaBaselineValidator, /function readProjectSource\(relativePath\)/);
assert.match(
  figmaBaselineValidator,
  /interactionEvidenceCache\.set\(sourceFile, await readProjectSource\(sourceFile\)\)/
);

const previewVerifier = readFileSync(path.join(root, "scripts/verify/verify-preview.mjs"), "utf8");
assert.match(previewVerifier, /php/);
assert.match(previewVerifier, /route=videos/);
assert.match(previewVerifier, /route=comics/);
assert.match(previewVerifier, /route=articles/);
assert.match(previewVerifier, /route=player/);
assert.match(previewVerifier, /route=down/);
assert.match(previewVerifier, /route=copyright/);
assert.match(previewVerifier, /route=gbook/);
assert.match(previewVerifier, /route=book/);
assert.match(previewVerifier, /route=report/);
assert.match(previewVerifier, /width="300" height="450"/);
assert.match(previewVerifier, /preload="metadata" playsinline/);
assert.match(previewVerifier, /id="episodeList"/);
assert.match(previewVerifier, /完整播放/);
assert.match(previewVerifier, /player-shell[\s\S]*player-toolbar/);
assert.match(previewVerifier, /Preview verification passed/);

const releaseVerifier = readFileSync(path.join(root, "scripts/verify/verify-release.mjs"), "utf8");
assert.match(releaseVerifier, /pingfangvideo\.tar\.gz/);
assert.match(releaseVerifier, /pingfangdevice\.tar\.gz/);
assert.match(releaseVerifier, /pingfangapi\.tar\.gz/);
assert.match(releaseVerifier, /API addon archive must contain only regular files and directories/);
assert.match(releaseVerifier, /must contain valid PHP/);
assert.match(releaseVerifier, /vodops\.tar\.gz/);
assert.match(releaseVerifier, /html\/public\/include\.html/);
assert.match(releaseVerifier, /html\/comment\/index\.html/);
assert.match(releaseVerifier, /html\/rss\/rss\.html/);
assert.match(releaseVerifier, /html\/vod\/play\.html/);
assert.match(releaseVerifier, /html\/vod\/detail_pwd\.html/);
assert.match(releaseVerifier, /html\/vod\/plot\.html/);
assert.match(releaseVerifier, /No hidden dotfiles/);
assert.match(releaseVerifier, /maccms\\\['path'\\\]/);
assert.match(releaseVerifier, /htmlEntries/);
assert.match(releaseVerifier, /forbiddenProductionPatterns/);
assert.match(releaseVerifier, /assertSafeAssetReference/);
assert.match(releaseVerifier, /preview\\\/data\\\.json/);
assert.match(releaseVerifier, /assetVersionPlaceholders/);
assert.match(releaseVerifier, /assetVersionPattern/);
assert.match(releaseVerifier, /__PINGFANG_BASE_STYLE_VERSION__/);
assert.match(releaseVerifier, /pingfangvideo\/css\/base\.css/);
assert.match(releaseVerifier, /html\/label\/qixi\.html/);
assert.match(releaseVerifier, /js\/qixi-particle-rose\.js/);
assert.match(releaseVerifier, /js\/qixi-particle-bouquet\.js/);
assert.match(releaseVerifier, /css\/qixi-bouquet\.css/);
assert.match(releaseVerifier, /__PINGFANG_QIXI_VERSION__/);
assert.match(releaseVerifier, /__PINGFANG_THEME_FOUNDATION_VERSION__/);
assert.match(releaseVerifier, /__PINGFANG_THEMES_VERSION__/);
assert.match(releaseVerifier, /__PINGFANG_GAMES_STYLE_VERSION__/);
assert.match(releaseVerifier, /__PINGFANG_RESPONSIVE_STYLE_VERSION__/);
assert.match(releaseVerifier, /pingfangvideo\/css\/themes-foundation\.css/);
assert.match(releaseVerifier, /pingfangvideo\/css\/themes\.css/);
assert.match(releaseVerifier, /pingfangvideo\/css\/games\.css/);
assert.match(releaseVerifier, /pingfangvideo\/css\/responsive\.css/);
assert.match(releaseVerifier, /requiredAddonEntries/);
assert.match(releaseVerifier, /requiredApiAddonEntries/);
assert.match(releaseVerifier, /requiredVodopsEntries/);
assert.match(releaseVerifier, /vodops\/application\/admin\/view_new\/vodops\/index\.html/);
assert.match(releaseVerifier, /vodops\/application\/admin\/controller\/Douban\.php/);
assert.match(releaseVerifier, /vodops\/service\/DoubanData\.php/);
assert.match(releaseVerifier, /Douban must be packaged inside vodops/);
assert.match(releaseVerifier, /scope_json/);
assert.match(releaseVerifier, /pingfangdevice\/service\/VodFilterOptions\.php/);
assert.match(releaseVerifier, /pingfangdevice\/service\/GameAccessTicket\.php/);
assert.match(releaseVerifier, /excludedEntries/);
assert.doesNotMatch(releaseVerifier, /react\.production|pingfang-player|rank-react|pingfangvideo\/js\/hls\.min/);
assert.match(releaseVerifier, /pingfang_device_session/);
assert.match(releaseVerifier, /LIBARCHIVE\\\.xattr/);
assert.equal((releaseVerifier.match(/\.split\(\/\\r\?\\n\/\)/g) || []).length, 5);

const preview = readFileSync(path.join(root, "preview/index.html"), "utf8");
const qixiPreview = readFileSync(path.join(root, "preview/qixi.html"), "utf8");
assert.match(qixiPreview, /class="qixi-rose-page" data-qixi-rose/);
assert.doesNotMatch(qixiPreview, /data-qixi-model|qixi-rose-model/);
assert.match(
  qixiPreview,
  /template\/pingfangvideo\/css\/base\.css[\s\S]*template\/pingfangvideo\/css\/style\.css[\s\S]*template\/pingfangvideo\/css\/responsive\.css[\s\S]*template\/pingfangvideo\/css\/qixi-bouquet\.css/
);
assert.match(qixiPreview, /type="module" src="\.\.\/template\/pingfangvideo\/js\/qixi-particle-bouquet\.js"/);
assert.match(qixiPreview, /href="\.\.\/template\/pingfangvideo\/css\/qixi-bouquet\.css"/);
assert.doesNotMatch(qixiPreview, /src="[^"]*qixi-particle-rose\.js/);
assert.match(qixiPreview, /3D Flower Bouquet by/);
assert.match(qixiPreview, /粉色与蓝色星光粒子从下向上聚成3D玫瑰花束/);
assert.match(qixiPreview, /viewport-fit=cover/);
assert.match(qixiPreview, /meta name="theme-color" content="#100611"/);
assert.doesNotMatch(qixiPreview, /qixi-rose-gesture|拖动花束，让玫瑰随你转身/);
assert.doesNotMatch(preview, /\bskip-link\b/);
assert.doesNotMatch(preview, /class="site-footer"/);
assert.doesNotMatch(preview, /让每一次打开/);
assert.doesNotMatch(preview, /href="#"/);
assert.match(preview, /class="filter-options letter-options"/);
assert.match(preview, /class="filter-row"[\s\S]*class="filter-options"/);
assert.match(preview, /css\/style\.css\?v=/);
assert.match(preview, new RegExp(`css/base\\.css\\?v=${baseStyleVersionPlaceholder}`));
assert.match(preview, new RegExp(`css/style\\.css\\?v=${styleVersionPlaceholder}`));
assert.match(preview, new RegExp(`css/themes-foundation\\.css\\?v=${themeFoundationVersionPlaceholder}`));
assert.match(preview, new RegExp(`css/themes\\.css\\?v=${themesVersionPlaceholder}`));
assert.match(preview, new RegExp(`css/games\\.css\\?v=${gamesStyleVersionPlaceholder}`));
assert.match(preview, new RegExp(`css/responsive\\.css\\?v=${responsiveStyleVersionPlaceholder}`));
assert.match(preview, /data-game-stylesheet/);
assert.match(preview, /function ensureGameStyles\(route\)/);
assert.match(preview, /async function render\(\)[\s\S]*await ensureGameStyles\(route\)/);
assert.doesNotMatch(preview, /css\/style\.css\?v=20260626"/);
assert.doesNotMatch(preview, /css\/style\.css\?v=20260621/);
assert.match(preview, /js\/app\.js\?v=/);
assert.match(preview, /js\/app\.js\?v=__PINGFANG_APP_VERSION__" data-pixel-confetti-src="\.\.\/template\/pingfangvideo\/js\/canvas-confetti\.min\.js\?v=1\.9\.4"/);
assert.doesNotMatch(preview, /<script src="[^\"]*canvas-confetti\.min\.js/);
assert.doesNotMatch(preview, /https?:\/\/[^"']*canvas-confetti/);
assert.match(preview, /<meta name="theme-color" content="#070913">/);
assert.match(preview, /data-home-gsap-src="\.\.\/template\/pingfangvideo\/js\/gsap\.min\.js\?v=3\.15\.0"/);
assert.doesNotMatch(preview, /<script src="\.\.\/template\/pingfangvideo\/js\/gsap\.min\.js/);
assert.doesNotMatch(preview, /js\/react\.production\.min\.js\?v=18\.3\.1/);
assert.doesNotMatch(preview, /js\/react-dom\.production\.min\.js\?v=18\.3\.1/);
assert.doesNotMatch(preview, /js\/rank-react\.js/);
assert.match(preview, new RegExp(`js/app\\.js\\?v=${appVersionPlaceholder}`));
assert.doesNotMatch(preview, /js\/app\.js\?v=20260621/);
assert.match(preview, /sizes="\(max-width: 560px\) 46vw, \(max-width: 920px\) 30vw, 180px"/);
assert.match(preview, /class="rank-thumb"[\s\S]*sizes="72px"/);
assert.match(preview, /class="rank-score"/);
assert.match(preview, /data-banner-bg="\$\{escapeHtml\(backdrop\)\}"/);
assert.match(preview, /class="banner-priority-image"[\s\S]*loading="eager"[\s\S]*fetchpriority="high"[\s\S]*data-banner-priority-image/);
assert.match(preview, /class="detail-backdrop" aria-hidden="true"><img src="\$\{escapeHtml\(video\.poster\)\}" alt="" width="380" height="570" decoding="async">/);
assert.doesNotMatch(preview, /bannerBgStyle/);
assert.doesNotMatch(preview, /banner-poster/);
assert.match(preview, /sizes="96px"/);
assert.doesNotMatch(preview, /v=20260615/);
assert.doesNotMatch(preview, /v=20260618/);
assert.doesNotMatch(preview, /style\.css\?v=20260619/);
assert.doesNotMatch(preview, /style\.css\?v=20260620/);
assert.match(preview, /data-page-jump/);
assert.match(preview, /page: "__PAGE__"/);
assert.match(preview, /page-jump-input/);
assert.match(preview, /preview\/data\.json/);
assert.match(preview, /data-route="detail"/);
assert.match(preview, /data-route="play"/);
assert.doesNotMatch(preview, /data-player-fullscreen/);
assert.doesNotMatch(preview, /横屏全屏/);
assert.doesNotMatch(preview, /initPlayerFullscreen/);
assert.match(preview, /aria-controls="mobileDrawer"/);
assert.match(preview, /class="theme-switcher" data-theme-switcher/);
assert.match(preview, /class="theme-switcher-menu" id="themeSwitcherMenu" data-theme-switcher-menu hidden/);
assert.match(preview, /class="mobile-drawer-section mobile-theme-section" data-theme-switcher-mobile/);
assert.doesNotMatch(preview, /class="brand-logo"|site-logo\.png/);
assert.match(preview, /<nav class="site-nav" id="siteNav" aria-label="主导航">/);
assert.match(preview, /data-theme-switcher-trigger aria-expanded="false" aria-controls="themeSwitcherMenu"/);
assert.match(preview, /class="theme-switcher-menu" id="themeSwitcherMenu" data-theme-switcher-menu hidden/);
assert.doesNotMatch(preview, /aria-haspopup=/);
assert.equal((preview.match(/data-theme-option="default"/g) || []).length, 2);
assert.equal((preview.match(/data-theme-option="blue-pink-purple"/g) || []).length, 2);
assert.equal((preview.match(/data-theme-option="poster-magazine"/g) || []).length, 2);
assert.equal((preview.match(/data-theme-option="dunhuang-caisson"/g) || []).length, 2);
assert.equal((preview.match(/data-theme-option="digital-particles"/g) || []).length, 2);
assert.equal((preview.match(/<span>赛博朋克<\/span>/g) || []).length, 2);
assert.equal((preview.match(/<span>复古终端<\/span>/g) || []).length, 2);
assert.equal((preview.match(/data-theme-option="pixel-frog"/g) || []).length, 2);
assert.match(preview, /class="mobile-drawer-backdrop" data-mobile-nav-close hidden/);
assert.match(preview, /class="mobile-search-toggle"[^>]*data-mobile-search-open[^>]*aria-controls="mobileDrawer"/);
assert.match(preview, /<aside class="mobile-drawer" id="mobileDrawer" role="dialog" aria-modal="true" aria-labelledby="mobileDrawerTitle" aria-hidden="true" inert>/);
assert.match(preview, /class="mobile-drawer-section mobile-drawer-account"/);
assert.match(preview, /<span>账号<\/span>/);
assert.match(preview, /class="mobile-drawer-login" href="\?route=login" data-route="login">登录<\/a>/);
assert.match(preview, /<form class="mobile-drawer-search" role="search">/);
assert.match(preview, /id="previewMobileSearch" type="search" name="wd"/);
const previewStaticDrawerLinks = preview.match(/<nav class="mobile-drawer-links"[\s\S]*?<\/nav>/)?.[0] || "";
assert.deepEqual(extractAnchorTexts(previewStaticDrawerLinks), primaryNav);
assert.match(previewStaticDrawerLinks, /data-route="games" data-nav-section="games">游戏<\/a>/);
assert.doesNotMatch(previewStaticDrawerLinks, /qixi|七夕花束/);
assert.doesNotMatch(previewStaticDrawerLinks, />漫画<\/a>|>文章<\/a>/);
assert.match(preview, /id="mobileDrawerCats"/);
assert.match(preview, /function renderMobileDrawerCategories/);
assert.match(preview, /mobileDrawerCats\.innerHTML = store\.categories\.slice\(0, 12\)\.map/);
assert.match(preview, /filter-panel/);
assert.match(preview, /search-filter-panel/);
assert.match(preview, /channel-search/);
assert.match(preview, /filter-search-row/);
assert.match(preview, /selectedClass/);
assert.match(preview, /searchClassOptions/);
assert.match(preview, /type: selectedType, class: item/);
assert.match(preview, /data-empty-container data-empty-item="\.vod-card"/);
assert.match(preview, /data-empty-container data-empty-item="\.list-item"/);
assert.match(preview, /PingFangVideo\?\.markCurrentNav\?\.\(\)/);
assert.match(preview, /PingFangVideo\?\.syncActiveSelectionSemantics\?\.\(app\)/);
assert.doesNotMatch(preview, /<strong>子类<\/strong>/);
assert.doesNotMatch(preview, /data-search-type-filter/);
assert.doesNotMatch(preview, /data-search-type-section/);
assert.doesNotMatch(preview, /data-category-search/);
assert.doesNotMatch(preview, /data-category-search-input/);
assert.match(preview, /hero-carousel/);
assert.doesNotMatch(preview, /class="wrap quick-types"/);
assert.doesNotMatch(preview, /store\.categories\.slice\(0, 10\)/);
assert.match(preview, /banner-dots/);
assert.match(preview, /data-carousel-autoplay-toggle/);
assert.doesNotMatch(preview, /liquid-lens/);
assert.doesNotMatch(preview, /hero-stats/);
assert.doesNotMatch(preview, /片库内容/);
assert.doesNotMatch(preview, /hot-search-panel|热搜榜/);
assert.match(preview, /data-rank-react-root/);
assert.doesNotMatch(preview, /data-rank-visible-count/);
assert.match(preview, /data-rank-react-list/);
assert.match(preview, /data-rank-item/);
assert.match(preview, /currentYearVideos = store\.videos\.filter/);
assert.match(preview, /<h1 class="sr-only">平方影视首页<\/h1>/);
assert.match(preview, /rankVideos = sortVideos\(\[\.\.\.currentYearVideos\], "hot"\)\.slice\(0, 5\)/);
assert.match(preview, /class="rank-heading"><small>TOP 05<\/small><h2>年度热度榜<\/h2>/);
assert.doesNotMatch(preview, /shuffleVideos/);
assert.doesNotMatch(preview, /is-rank-extra/);
assert.match(preview, /class="rank-refresh" href="\$\{url\("category", \{ sort: "hot" \}\)\}">查看更多<\/a>/);
assert.doesNotMatch(preview, /换一换/);
assert.doesNotMatch(preview, /PingFangRankReact/);
assert.doesNotMatch(preview, /id="hotSearchPanel"/);
assert.doesNotMatch(preview, /renderHeaderHotSearch/);
assert.match(preview, /url\("category", \{ sort: "hot" \}\)/);
assert.match(preview, /score-badge/);
assert.match(preview, /card-meta/);
assert.match(preview, /function homeShelfCard\(video, featured = false\)/);
assert.match(preview, /title="\$\{escapeHtml\(video\.title\)\}"/);
assert.match(preview, /const image = featured \? \(video\.backdrop \|\| video\.poster\) : video\.poster/);
assert.match(preview, /width="300" height="450"/);
assert.match(preview, /function homeShelfTabs\(tabs\)/);
assert.match(preview, /genreDockItems/);
assert.match(preview, /class="wrap genre-dock" aria-label="频道快捷入口"/);
assert.match(preview, /class="shelf-title"><small>NEW THIS YEAR<\/small><h2>本年最新上线<\/h2>/);
assert.match(preview, /home-shelf home-shelf-latest/);
assert.doesNotMatch(preview, /home-shelf home-shelf-hot/);
assert.match(preview, /aria-label="最新分类"/);
assert.match(
  preview,
  /<button type="button" data-home-tab="\$\{escapeHtml\(tab\.key\)\}" role="tab" aria-selected="\$\{tab\.isActive \? "true" : "false"\}" aria-controls="latest-panel-\$\{escapeHtml\(tab\.key\)\}" tabindex="\$\{tab\.isActive \? "0" : "-1"\}"/
);
assert.doesNotMatch(preview, /href="#home-latest-/);
assert.match(
  preview,
  /home-shelf-rail"\s+data-home-tab="\$\{escapeHtml\(tab\.key\)\}"\s+id="latest-panel-\$\{escapeHtml\(tab\.key\)\}"\s+role="tabpanel"\s+aria-hidden="\$\{tab\.isActive \? "false" : "true"\}"\$\{tab\.isActive \? "" : " hidden"\}/
);
assert.doesNotMatch(preview, /homeShelfCard\(video, true\)/);
assert.match(preview, /latestTabs\.map\(\(tab\) => homeShelfPanel\(tab\)\)\.join\(""\)/);
assert.doesNotMatch(preview, /<div class="vod-grid">\$\{latest\.map\(card\)\.join\(""\)\}<\/div>/);
const previewCardFunction = preview.match(/function card\(video\) \{[\s\S]*?function rankItem/)?.[0] || "";
assert.doesNotMatch(previewCardFunction, /<small>\$\{escapeHtml\(video\.actor\)\}<\/small>/);
assert.match(preview, /detail-panel/);
assert.match(preview, /class="detail-primary"/);
assert.match(preview, /class="detail-backdrop" aria-hidden="true"><img src="\$\{escapeHtml\(video\.poster\)\}" alt="" width="380" height="570" decoding="async">/);
assert.match(preview, /class="brand-emblem"/);
assert.match(preview, /class="brand-wordmark"/);
assert.doesNotMatch(preview, /brand-text/);
assert.match(preview, /route === "categories"/);
assert.match(preview, /route === "videos"/);
assert.match(preview, /route === "comics"/);
assert.match(preview, /route === "articles"/);
assert.match(preview, /route === "games"/);
assert.match(preview, /route === "history"/);
assert.match(preview, /route === "login"/);
assert.match(preview, /function renderPlay\(id, episodeNo\)/);
assert.match(preview, /<video controls preload="metadata" playsinline/);
assert.match(preview, /id="episodeList" aria-label="选集列表" data-episode-drawer/);
assert.match(preview, /data-episode-drawer-toggle/);
assert.match(preview, /data-episode-drawer-close/);
assert.match(preview, /aria-current="\$\{item\.no === episode\.no \? "page" : "false"\}"/);
assert.match(preview, /if \(next\.hash && next\.pathname === window\.location\.pathname && next\.search === window\.location\.search\) return/);
assert.match(preview, /function renderLoginPage/);
const previewLoginFunction = preview.match(/function renderLoginPage\(\) \{[\s\S]*?\n\}/)?.[0] || "";
assert.match(previewLoginFunction, /class="login-page"/);
assert.match(previewLoginFunction, /class="login-panel verify-form"/);
assert.match(previewLoginFunction, /data-login-glass/);
assert.match(previewLoginFunction, /login-glass-highlight/);
assert.match(previewLoginFunction, /login-edge-glow/);
assert.match(previewLoginFunction, /class="login-pixel-pass" aria-hidden="true"/);
assert.match(previewLoginFunction, /login-field-icon login-icon-user/);
assert.match(previewLoginFunction, /login-field-icon login-icon-lock/);
assert.match(previewLoginFunction, /login-field-icon login-icon-shield/);
assert.match(previewLoginFunction, /login-icon-eye/);
assert.match(previewLoginFunction, /login-icon-refresh/);
assert.match(previewLoginFunction, /欢迎回来/);
assert.match(previewLoginFunction, /data-password-toggle/);
assert.match(previewLoginFunction, /login-captcha-preview/);
assert.match(preview, /initLoginControls\?\.\(app\)/);
assert.match(preview, /initLoginGlass\?\.\(app\)/);
assert.match(preview, /function renderGamesPage/);
assert.match(preview, /function renderGame2048Page/);
assert.match(preview, /function renderGameBlockrainPage/);
assert.match(preview, /function previewMemberEnabled/);
assert.match(preview, /member=1/);
assert.match(preview, /登录后开启游戏大厅/);
assert.match(preview, /data-game-authenticated/);
assert.match(preview, /data-blockrain-game/);
assert.match(preview, /function renderComicsPage/);
assert.match(preview, /function renderArticlesPage/);
assert.match(preview, /store\.categories\.map\(\(category\) =>/);
assert.doesNotMatch(preview, /function renderVideoNavCategories/);
assert.doesNotMatch(preview, /nav-video-panel/);
assert.doesNotMatch(preview, /nav-video-trigger/);
const previewRenderNavFunction = preview.match(/function renderNav\(\) \{[\s\S]*?\n\}/)?.[0] || "";
assert.deepEqual(extractAnchorTexts(previewRenderNavFunction), primaryNav);
assert.match(previewRenderNavFunction, /href="\$\{url\("home"\)\}" data-route="home" data-nav-section="home">首页/);
assert.match(previewRenderNavFunction, /href="\$\{url\("categories"\)\}" data-route="categories" data-nav-section="videos">视频/);
assert.match(previewRenderNavFunction, /href="\$\{url\("games"\)\}" data-route="games" data-nav-section="games">游戏/);
assert.doesNotMatch(previewRenderNavFunction, /qixi|七夕花束/);
assert.doesNotMatch(previewRenderNavFunction, /data-route="comics"|data-route="articles"/);
assert.doesNotMatch(previewRenderNavFunction, /data-route="categories">分类/);
assert.match(preview, /<a href="\?route=categories" data-route="categories" data-nav-section="videos">视频<\/a>/);
assert.match(preview, /category-index/);
assert.match(preview, /<a class="category-hit" href="\$\{url\("category", \{ name: category \}\)\}" data-route="category"/);
assert.match(preview, /aria-label="进入\$\{escapeHtml\(category\)\}"/);
assert.match(preview, /sortUrl\(category, "latest"\)/);
assert.match(preview, /sortUrl\(category, "hot"\)/);
assert.match(
  preview,
  /function renderCategory\(name, sort = "latest", area = "", year = "", genre = "", page = 1, lang = "", letter = "", routeName = "category"\)/
);
assert.match(preview, /return url\(routeName, params\)/);
assert.match(preview, /renderPagination\(routeName, pageParams/);
assert.match(preview, /sortUrl\(category, "score"\)/);
assert.match(preview, /filterVideos\(name, area, year, genre, lang, letter\)/);
assert.match(preview, /filterUrl\(\{ area: item \}\)/);
assert.match(preview, /filterUrl\(\{ year: item \}\)/);
assert.doesNotMatch(preview, /filterUrl\(\{ class: item \}\)/);
assert.match(preview, /filterUrl\(\{ lang: item \}\)/);
assert.match(preview, /filterUrl\(\{ letter: item \}\)/);
assert.match(preview, /const letters = \["A", "B", "C", "D", "E", "F"/);
assert.match(preview, /"M", "N", "O", "P"/);
assert.match(preview, /"X", "Y", "Z", "0~9"\]/);
assert.match(preview, /const categoryPageSize = 12/);
assert.match(preview, /function renderPagination/);
assert.match(preview, /renderPagination\("categories"/);
assert.match(preview, /sortVideos\(filterVideos\(name, area, year, genre, lang, letter\), currentSort\)/);
assert.match(preview, /history-timeline/);
assert.match(preview, /timeline-item/);
assert.doesNotMatch(preview, /renderNav\(\)[\s\S]{0,180}store\.categories\.slice/);

const previewData = JSON.parse(readFileSync(path.join(root, "preview/data.json"), "utf8"));
assert.ok(Array.isArray(previewData.videos), "preview data should include videos");
assert.ok(previewData.videos.length >= 6, "preview data should include enough videos");
assert.ok(
  previewData.videos.every((video) => video.id && video.title && video.category && video.episodes?.length),
  "preview videos should be navigable"
);
assert.ok(
  previewData.videos.every((video) => typeof video.score === "number"),
  "preview videos should include scores"
);
assert.ok(
  previewData.videos.every((video) => video.area && video.year && video.class && video.lang && video.letter),
  "preview videos should include filter metadata"
);
assert.ok(Array.isArray(previewData.history), "preview data should include history");
assert.ok(previewData.history.length >= 4, "preview history should include timeline entries");
assert.ok(
  previewData.history.every((entry) => entry.videoId && entry.watchedAt && entry.progress),
  "preview history should include usable timeline metadata"
);

const phpEntry = readFileSync(path.join(root, "server/index.php"), "utf8");
assert.match(phpEntry, /declare\(strict_types=1\)/);
assert.match(phpEntry, /render_page/);
assert.match(phpEntry, /PHP_VERSION_ID/);

const phpRender = readFileSync(path.join(root, "server/lib/render.php"), "utf8");
const phpLayoutMarkup = execFileSync("php", ["-r", 'require "server/lib/data.php"; require "server/lib/render.php"; echo render_layout(load_data(), "主题检查", "");'], { encoding: "utf8" });
assert.match(phpRender, /function render_layout\(array \$data, string \$title, string \$content, bool \$loadGameStyles = false\): string/);
assert.match(phpRender, /css\/base\.css/);
assert.match(phpRender, /css\/themes-foundation\.css/);
assert.match(phpRender, /css\/themes\.css/);
assert.match(phpRender, /css\/responsive\.css/);
assert.match(phpRender, /\$loadGameStyles \? '[^']*css\/games\.css/);
assert.match(phpRender, /render_layout\(\$data, '游戏大厅', \$content, true\)/);
assert.doesNotMatch(phpRender, /\bskip-link\b/);
assert.doesNotMatch(phpRender, /class="site-footer"/);
assert.doesNotMatch(phpRender, /让每一次打开/);
assert.match(phpRender, /\$route === 'login'/);
assert.match(phpRender, /class="login-page"/);
assert.match(phpRender, /class="login-panel verify-form"/);
assert.match(phpRender, /data-login-glass/);
assert.match(phpRender, /login-glass-highlight/);
assert.match(phpRender, /login-edge-glow/);
assert.match(phpRender, /class="login-pixel-pass" aria-hidden="true"/);
assert.match(phpRender, /login-field-icon login-icon-user/);
assert.match(phpRender, /login-field-icon login-icon-lock/);
assert.match(phpRender, /login-field-icon login-icon-shield/);
assert.match(phpRender, /login-icon-eye/);
assert.match(phpRender, /login-icon-refresh/);
assert.doesNotMatch(phpRender, /hero-stats/);
assert.doesNotMatch(phpRender, /片库内容/);
assert.doesNotMatch(phpRender, /hot-search-panel|热搜榜|render_hot_search_panel/);
assert.match(phpRender, /path_for\('categories'\)/);
assert.match(phpRender, /path_for\('videos'\)/);
assert.match(phpRender, /\$route === 'videos'/);
assert.match(phpRender, /\$route === 'comics'/);
assert.match(phpRender, /\$route === 'articles'/);
assert.match(phpRender, /\$route === 'games'/);
assert.match(phpRender, /游戏大厅/);
assert.match(phpRender, /preview_member_enabled/);
assert.match(phpRender, /render_game_login_gate/);
assert.match(phpRender, /\$route === 'game-2048'/);
assert.match(phpRender, /\$route === 'game-blockrain'/);
assert.match(phpRender, /\$route === 'game-bamboo-cicada'/);
assert.match(phpRender, /data-game-authenticated/);
assert.match(phpRender, /漫画入口/);
assert.match(phpRender, /文章入口/);
assert.doesNotMatch(phpRender, /\$navVideoCategories = implode/);
assert.doesNotMatch(phpRender, /class="nav-video-menu"/);
assert.doesNotMatch(phpRender, /class="nav-video-trigger"/);
assert.doesNotMatch(phpRender, /class="nav-video-panel"/);
const phpNavSnippet = phpRender.match(/\$nav = [\s\S]*?\$drawerCategories = implode/)?.[0] || "";
assert.deepEqual(extractAnchorTexts(phpNavSnippet), primaryNav);
assert.match(phpNavSnippet, /path_for\('categories'\)[\s\S]*>视频<\/a>/);
assert.match(phpNavSnippet, /path_for\('games'\)[\s\S]*data-nav-section="games">游戏<\/a>/);
assert.doesNotMatch(phpNavSnippet, /qixi|七夕花束/);
assert.match(phpNavSnippet, /data-nav-section="home"/);
assert.match(phpNavSnippet, /data-nav-section="videos"/);
assert.doesNotMatch(phpNavSnippet, />漫画<\/a>|>文章<\/a>/);
assert.doesNotMatch(phpNavSnippet, />分类<\/a>/);
const phpMobileDrawerLinksSnippet = phpRender.match(/<nav class="mobile-drawer-links"[\s\S]*?<\/nav>/)?.[0] || "";
assert.deepEqual(extractAnchorTexts(phpMobileDrawerLinksSnippet), primaryNav);
assert.match(phpMobileDrawerLinksSnippet, /path_for\('categories'\)[\s\S]*>视频<\/a>/);
assert.doesNotMatch(phpMobileDrawerLinksSnippet, /path_for\('videos'\)[\s\S]*>视频<\/a>/);
assert.match(phpMobileDrawerLinksSnippet, /path_for\('games'\)[\s\S]*>游戏<\/a>/);
assert.doesNotMatch(phpMobileDrawerLinksSnippet, /qixi|七夕花束/);
assert.doesNotMatch(phpMobileDrawerLinksSnippet, />漫画<\/a>|>文章<\/a>/);
assert.match(phpRender, /class="theme-switcher" data-theme-switcher/);
assert.match(phpRender, /<meta name="theme-color" content="#070913">/);
assert.doesNotMatch(phpRender, /class="brand-logo"|site-logo\.png/);
assert.match(phpRender, /<nav class="site-nav" aria-label="主导航">/);
assert.match(phpRender, /data-theme-switcher-trigger aria-expanded="false" aria-controls="themeSwitcherMenu"/);
assert.match(phpRender, /class="theme-switcher-menu" id="themeSwitcherMenu" data-theme-switcher-menu hidden/);
assert.doesNotMatch(phpRender, /aria-haspopup=/);
assert.match(phpRender, /class="mobile-drawer-section mobile-theme-section" data-theme-switcher-mobile/);
assert.equal((phpLayoutMarkup.match(/data-theme-option="default"/g) || []).length, 2);
assert.equal((phpLayoutMarkup.match(/data-theme-option="blue-pink-purple"/g) || []).length, 2);
assert.equal((phpLayoutMarkup.match(/data-theme-option="poster-magazine"/g) || []).length, 2);
assert.equal((phpLayoutMarkup.match(/data-theme-option="dunhuang-caisson"/g) || []).length, 2);
assert.equal((phpLayoutMarkup.match(/data-theme-option="digital-particles"/g) || []).length, 2);
assert.equal((phpLayoutMarkup.match(/<span>赛博朋克<\/span>/g) || []).length, 2);
assert.equal((phpLayoutMarkup.match(/<span>复古终端<\/span>/g) || []).length, 2);
assert.equal((phpLayoutMarkup.match(/data-theme-option="pixel-frog"/g) || []).length, 2);
assert.match(phpRender, /path_for\('category', \['sort' => 'hot'\]\)/);
assert.match(phpRender, /<h1 class="sr-only">' \. e\(\$data\['siteName'\]\) \. '首页<\/h1>/);
assert.match(phpRender, /hero-carousel/);
assert.match(phpRender, /data-home-gsap-src="\/template\/pingfangvideo\/js\/gsap\.min\.js\?v=3\.15\.0"/);
assert.match(phpRender, /js\/app\.js" data-pixel-confetti-src="\/template\/pingfangvideo\/js\/canvas-confetti\.min\.js\?v=1\.9\.4"/);
assert.doesNotMatch(phpRender, /<script src="\/template\/pingfangvideo\/js\/canvas-confetti\.min\.js/);
assert.doesNotMatch(phpRender, /https?:\/\/[^"']*canvas-confetti/);
assert.doesNotMatch(phpRender, /<script src="\/template\/pingfangvideo\/js\/gsap\.min\.js/);
assert.match(phpRender, /banner-dots/);
assert.match(phpRender, /data-carousel-autoplay-toggle/);
assert.doesNotMatch(phpRender, /liquid-lens/);
assert.match(phpRender, /score-badge/);
assert.match(phpRender, /function render_home_shelf_card\(array \$video, bool \$featured = false\): string/);
assert.match(phpRender, /title="' \. e\(\$video\['title'\]\) \. '"/);
assert.match(phpRender, /\$image = \$featured \? \(\$video\['backdrop'\] \?\? \$video\['poster'\]\) : \$video\['poster'\]/);
assert.match(phpRender, /width="300" height="450"/);
assert.match(phpRender, /loading="lazy" decoding="async" width="76" height="114" sizes="76px"/);
assert.match(phpRender, /loading="lazy" decoding="async" width="96" height="144" sizes="96px"/);
assert.match(phpRender, /class="detail-backdrop" aria-hidden="true"><img[^>]*width="380" height="570" decoding="async">/);
assert.match(phpRender, /class="detail-poster"><img[^>]*width="380" height="570" loading="eager" decoding="async" fetchpriority="high"/);
assert.match(phpRender, /\$homeTabs = \[/);
assert.match(phpRender, /\$tabRails \.= render_home_latest_panel\(\$tab\['key'\], \$tab\['videos'\], \$index === 0\)/);
assert.match(phpRender, /\$tabLinks \.= '<button type="button" data-home-tab="' \. e\(\$tab\['key'\]\)/);
assert.match(phpRender, /tabindex="' \. \$tabIndexValue \. '"/);
assert.doesNotMatch(phpRender, /href="#home-latest-/);
assert.match(phpRender, /\$currentYear = date\('Y'\)/);
assert.match(phpRender, /\$currentYearVideos = filter_videos\(\$data, null, null, null, \$currentYear\)/);
assert.match(
  phpRender,
  /\$latestShelf = '<section class="wrap home-shelf home-shelf-latest" aria-label="本年最新上线">[\s\S]*<span class="shelf-title"><small>NEW THIS YEAR<\/small><h2>本年最新上线<\/h2><\/span>' \. \$tabLinks \. '<a class="home-shelf-more" href="' \. e\(path_for\('category'\)\) \. '">全部影片<\/a>/
);
assert.match(phpRender, /class="wrap home-shelf home-continue" data-home-continue hidden/);
assert.match(phpRender, /data-home-empty-container data-empty-item="\.home-shelf-card"/);
assert.match(phpRender, /\$genreDock = '<nav class="wrap genre-dock" aria-label="频道快捷入口"/);
assert.match(phpRender, /class="rank-heading"><small>TOP 05<\/small><h2>年度热度榜<\/h2>/);
assert.match(phpRender, /array_slice\(sort_videos\(filter_videos\(\$currentYearData, \$category\), 'latest'\), 0, 6\)/);
assert.match(phpRender, /detail-panel/);
assert.match(phpRender, /class="detail-backdrop" aria-hidden="true"><img src="/);
const phpRenderCardsFunction = phpRender.match(/function render_cards\(array \$videos\): string[\s\S]*?function hero_slides/)?.[0] || "";
assert.doesNotMatch(phpRenderCardsFunction, /<small>' \. e\(\$video\['actor'\]\) \. '<\/small>/);
assert.match(phpRender, /images\/brand\/favicon\.ico/);
assert.match(phpRender, /images\/brand\/favicon\.png/);
assert.match(phpRender, /class="brand-emblem"/);
assert.match(phpRender, /class="brand-wordmark"/);
assert.doesNotMatch(phpRender, /brand-text/);
assert.match(phpRender, /mobile-drawer/);
assert.match(phpRender, /mobile-drawer-backdrop/);
assert.match(phpRender, /mobile-drawer-account/);
assert.match(phpRender, /mobile-drawer-login/);
assert.match(phpRender, /class="mobile-drawer-search" method="get" action="\/index\.php" role="search"/);
assert.match(phpRender, /id="phpMobileSearch" type="search" name="wd"/);
assert.match(phpRender, /path_for\('login'\)/);
assert.match(phpRender, /\$drawerCategories = implode/);
assert.match(phpRender, /array_slice\(\$data\['categories'\], 0, 12\)/);
assert.match(phpRender, /search-filter-panel/);
assert.match(phpRender, /channel-search/);
assert.match(phpRender, /filter-search-row/);
assert.match(phpRender, /id="phpCategorySearch"/);
assert.match(phpRender, /<div class="filter-row"><strong>类型<\/strong><div class="filter-options">/);
assert.match(phpRender, /data-empty-container data-empty-item="\.vod-card"/);
assert.match(phpRender, /data-empty-container data-empty-item="\.list-item"/);
assert.match(phpRender, /class="content-empty-state" data-empty-state hidden role="status"/);
assert.match(phpRender, /\$searchClasses/);
assert.match(phpRender, /\$classFilterLinks/);
assert.match(phpRender, /path_for\('search', \['wd' => \$keyword, 'type' => \$type, 'class' => \$item\]\)/);
assert.doesNotMatch(phpRender, /<strong>子类<\/strong>/);
assert.doesNotMatch(phpRender, /data-search-type-filter/);
assert.doesNotMatch(phpRender, /data-search-type-section/);
assert.doesNotMatch(phpRender, /data-category-search/);
assert.doesNotMatch(phpRender, /data-category-search-input/);
assert.match(phpRender, /route === 'categories'/);
assert.match(phpRender, /route === 'history'/);
assert.match(phpRender, /route === 'player'/);
assert.match(phpRender, /function render_player_preview\(array \$data, array \$video, array \$episode, string \$eyebrow, bool \$trial = false\): string/);
assert.match(phpRender, /preload="metadata" playsinline/);
assert.match(phpRender, /id="episodeList" aria-label="选集列表"/);
assert.match(phpRender, /aria-current="page"/);
assert.match(phpRender, /完整播放/);
assert.match(phpRender, /route === 'down'/);
assert.match(phpRender, /route === 'copyright'/);
assert.doesNotMatch(phpRender, /data-player-fullscreen/);
assert.doesNotMatch(phpRender, /横屏全屏/);
assert.match(phpRender, /route === 'gbook'/);
assert.match(phpRender, /route === 'book'/);
assert.match(phpRender, /route === 'report'/);
assert.match(phpRender, /category-index/);
assert.match(phpRender, /<a class="category-hit" href="/);
assert.match(phpRender, /aria-label="进入' \. e\(\$category\) \. '"/);
assert.match(phpRender, /\$categoryPageSize = 12/);
assert.match(phpRender, /render_pagination\('categories'/);
assert.match(phpRender, /data-page-jump/);
assert.match(phpRender, /page-jump-input/);
assert.match(phpRender, /page-jump-submit/);
assert.match(phpRender, /\$area = \(string\) \(\$query\['area'\] \?\? ''\)/);
assert.match(phpRender, /\$year = \(string\) \(\$query\['year'\] \?\? ''\)/);
assert.match(phpRender, /\$class = \(string\) \(\$query\['class'\] \?\? ''\)/);
assert.match(phpRender, /\$lang = \(string\) \(\$query\['lang'\] \?\? ''\)/);
assert.match(phpRender, /\$letter = \(string\) \(\$query\['letter'\] \?\? ''\)/);
assert.match(phpRender, /\$letters = \['A', 'B', 'C', 'D', 'E', 'F'/);
assert.match(phpRender, /'M', 'N', 'O', 'P'/);
assert.match(phpRender, /'X', 'Y', 'Z', '0~9'\]/);
assert.match(phpRender, /sort_videos\(filter_videos\(\$data, \$name !== '' \? \$name : null, null, \$area, \$year, \$class, \$lang, \$letter\), \$sort\)/);
assert.match(phpRender, /'sort' => 'latest'/);
assert.match(phpRender, /'sort' => 'hot'/);
assert.match(phpRender, /'sort' => 'score'/);
assert.match(phpRender, /'area' => \$area/);
assert.match(phpRender, /'year' => \$year/);
assert.match(phpRender, /'class' => \$class/);
assert.match(phpRender, /'lang' => \$lang/);
assert.match(phpRender, /'letter' => \$letter/);
assert.match(phpRender, /history-timeline/);
assert.match(phpRender, /download-list/);
assert.match(phpRender, /copyright-box/);
assert.match(phpRender, /gbook_content/);
assert.doesNotMatch(phpRender, /array_slice\(\$data\['categories'\], 0, 6\)/);

const appJs = readThemeFile("js/app.js");
assert.match(phpRender, /class="mobile-search-toggle"[^>]*data-mobile-search-open[^>]*aria-controls="mobileDrawer"/);
assert.match(appJs, /document\.querySelector\("\.mobile-drawer"\)/);
assert.match(appJs, /document\.querySelector\("\.mobile-drawer-backdrop"\)/);
assert.match(appJs, /mobile-nav-open/);
assert.match(appJs, /drawer\.inert = !isOpen/);
assert.match(appJs, /function setPageInert\(isInert\)/);
assert.match(appJs, /function trapDrawerFocus\(event\)/);
assert.match(appJs, /event\.key !== "Tab"/);
assert.match(appJs, /aria-controls", "mobileDrawer"/);
assert.match(appJs, /\[data-mobile-nav-close\]/);
assert.match(appJs, /drawer\.classList\.toggle\("is-open", isOpen\)/);
assert.match(appJs, /backdrop\.hidden = false/);
assert.match(appJs, /backdrop\.classList\.remove\("is-visible"\)/);
assert.match(appJs, /backdrop\.addEventListener\("transitionend", finishBackdropClose\)/);
assert.doesNotMatch(appJs, /backdrop\.hidden = !isOpen/);
assert.match(appJs, /window\.matchMedia\("\(min-width: 1181px\)"\)/);
assert.match(appJs, /\.site-nav a\[data-nav-section\], \.mobile-drawer-links a\[data-nav-section\]/);
assert.match(appJs, /function currentNavSection\(\)/);
const topicNav = { window: { location: { href: "https://example.test/index.php/topic/index.html" }, maccms: { mid: "3" } } };
new Script(appJs.slice(appJs.indexOf("  function normalizePath("), appJs.indexOf("  function markCurrentNav("))).runInNewContext(topicNav);
assert.equal(topicNav.currentNavSection(), "topics");
assert.match(appJs, /data-nav-section/);
assert.match(appJs, /game-2048/);
assert.match(appJs, /game-blockrain/);
assert.match(appJs, /game-bamboo-cicada/);
assert.match(appJs, /if \(route === "qixi"\) return "qixi"/);
assert.match(appJs, /\\\/label\\\/qixi/);
assert.doesNotMatch(appJs, /var fallback = links\[0\]/);
assert.match(appJs, /window\.PingFangVideo\.markCurrentNav = markCurrentNav/);
assert.match(appJs, /function hasMemberSession\(\)/);
assert.match(appJs, /MAC\.Cookie\.Get\("user_id"\)/);
assert.match(appJs, /document\.querySelectorAll\("\[data-auth-member\]"\)/);
assert.match(appJs, /document\.querySelectorAll\("\[data-auth-guest\]"\)/);
assert.match(appJs, /document\.querySelectorAll\("\[data-auth-script\]"\)/);
assert.match(appJs, /script\.async = false/);
assert.match(appJs, /initLoginForms/);
assert.match(appJs, /data-login-form/);
assert.match(appJs, /function initLoginControls/);
assert.match(appJs, /function initLoginGlass/);
assert.match(appJs, /IntersectionObserver/);
assert.match(appJs, /requestAnimationFrame/);
assert.match(appJs, /\(hover: hover\) and \(pointer: fine\)/);
assert.match(appJs, /window\.addEventListener\("pointermove", trackPointer, \{ passive: true \}\)/);
assert.match(appJs, /document\.documentElement\.addEventListener\("pointerleave", hideHighlight\)/);
assert.match(appJs, /event\.pointerType && event\.pointerType !== "mouse"/);
assert.match(appJs, /pointerPosition\.x\s*-\s*bounds\.left\s*-\s*panel\.clientLeft\s*-\s*(?:\(\s*)?highlightSize\s*\/\s*2(?:\s*\))?/);
assert.match(appJs, /pointerPosition\.y\s*-\s*bounds\.top\s*-\s*panel\.clientTop\s*-\s*(?:\(\s*)?highlightSize\s*\/\s*2(?:\s*\))?/);
assert.doesNotMatch(appJs, /panel\.addEventListener\("pointerleave"/);
assert.doesNotMatch(appJs, /highlight\.style\.removeProperty\("transform"\)/);
assert.match(appJs, /data-password-toggle/);
assert.match(appJs, /data-verify-refresh/);
assert.match(appJs, /fetch\(form\.action/);
assert.match(appJs, /new FormData\(form\)/);
assert.match(appJs, /X-Requested-With/);
assert.match(appJs, /showSiteNotice/);
assert.match(appJs, /window\.PingFangVideo\.initLoginGlass = initLoginGlass/);
assert.match(appJs, /initSearchForms/);
assert.match(appJs, /input\.setCustomValidity\("请输入搜索内容"\)/);
assert.match(appJs, /input\.reportValidity\(\)/);
assert.match(appJs, /if \(form\.closest\("\.mobile-drawer"\)\) \{\s*setNavOpen\(false\);/);
assert.doesNotMatch(appJs, /search[\s\S]{0,180}setTimeout/);
assert.doesNotMatch(appJs, /initPlayerFullscreen/);
assert.doesNotMatch(appJs, /data-player-fullscreen/);
assert.doesNotMatch(appJs, /requestFullscreen/);
assert.doesNotMatch(appJs, /webkitEnterFullscreen/);
assert.doesNotMatch(appJs, /screen\.orientation\.lock\("landscape"\)/);
assert.match(appJs, /function syncBannerAutoplay\(\)/);
assert.match(appJs, /iridescenceObserver = new IntersectionObserver/);
assert.match(appJs, /autoplay\.pause\(\)/);
assert.match(appJs, /autoplay\.resume\(\)/);
assert.match(appJs, /document\.addEventListener\("visibilitychange", syncBannerAutoplay\)/);
assert.match(appJs, /var carouselInViewport = !\("IntersectionObserver" in window\)/);
assert.match(appJs, /var autoplayToggle = carousel\.querySelector\("\[data-carousel-autoplay-toggle\]"\)/);
assert.match(appJs, /var userPaused = false/);
assert.match(appJs, /function syncAutoplayControl\(\)/);
assert.match(appJs, /var controlMap = \{\};/);
assert.match(appJs, /control\.id = control\.id \|\| "latest-tab-" \+ tabIndex/);
assert.match(appJs, /panel\.setAttribute\("aria-labelledby", control\.id\)/);
assert.match(appJs, /userPaused\s*\|\|\s*!carouselInViewport/);
assert.match(appJs, /carouselAutoplayObserver = new IntersectionObserver/);
assert.match(appJs, /document\.hidden\s*\|\|\s*prefersReducedMotion\(\)\s*\|\|\s*carouselHasFocus\s*\|\|\s*carouselHovered\s*\|\|\s*touchStartX !== null\s*\|\|\s*userPaused\s*\|\|\s*!carouselInViewport/);
assert.match(appJs, /activate\(nextIndex, "instant"\)/);
assert.match(appJs, /setThemeSwitcherOpen\(switcher, false, true\)/);
assert.match(style, /\.mobile-drawer\.is-animating\s*\{[\s\S]*?will-change: transform/);
assert.doesNotMatch(extractCssRule(style, ".mobile-drawer"), /will-change/);
assert.doesNotMatch(style, /\.liquid-lens/);
assert.doesNotMatch(bannerBgBeforeRule, /will-change/);
assert.match(appJs, /window\.location\.href = redirect/);
assert.match(appJs, /initFavoriteButtons/);
assert.match(appJs, /data-favorite-action/);
assert.match(appJs, /pingfang_favorite_/);
assert.match(appJs, /is-favorited/);
assert.match(appJs, /收藏成功/);
assert.match(appJs, /getFavoriteLabel\(button\)\.textContent = "收藏中…"/);
assert.match(appJs, /pendingFavoriteTimer = window\.setTimeout\(function \(\) \{\s*failFavorite\(button, "收藏请求超时，请稍后重试"\);\s*\}, 10000\)/);
assert.doesNotMatch(appJs, /\}, 1600\)/);
assert.match(appJs, /clearFavoriteCache/);
assert.match(appJs, /ajaxSuccess/);
assert.match(appJs, /initPageJumpForms/);
assert.match(appJs, /data-page-jump/);
assert.match(appJs, /data-page-template/);
assert.match(appJs, /__PAGE__/);
assert.match(appJs, /window\.location\.href = target/);
assert.match(appJs, /button\[data-home-tab\]/);
assert.match(appJs, /aria-selected", isActive \? "true" : "false"/);
assert.match(appJs, /searchParams\.get\("latest"\)/);
assert.match(appJs, /searchParams\.set\("latest", target\)/);
assert.match(appJs, /nextUrl\.hash/);
assert.doesNotMatch(appJs, /window\.location\.pathname \+ window\.location\.search\)/);
assert.match(appJs, /function initHomeEmptyStates/);
assert.match(appJs, /\[data-home-empty-container\], \[data-empty-container\]/);
assert.match(appJs, /\[data-home-empty-state\], \[data-empty-state\]/);
assert.match(appJs, /function syncActiveSelectionSemantics\(root\)/);
assert.match(appJs, /window\.PingFangVideo\.syncActiveSelectionSemantics = syncActiveSelectionSemantics/);
assert.match(appJs, /function initHomeContinueWatching/);
assert.match(appJs, /MAC\.Cookie\.Get\("user_id"\)/);
assert.match(appJs, /MAC\.Ulog\.Get\.length >= 6/);
assert.match(appJs, /MAC\.Ulog\.Get\(1, 0, 4, 1, 12, handleResponse\)/);
assert.match(appJs, /MAC\.Ulog\.Get\(4, 1, 12, handleResponse\)/);
assert.doesNotMatch(appJs, /MAC\.Ulog\.Get\(4, 1, 12, function/);
assert.match(appJs, /function initAutoNextPlayback/);
assert.match(appJs, /\[data-next-play-url\]/);
assert.match(appJs, /MacPlayer\.PlayLinkNext/);
assert.match(appJs, /addEventListener\(\s*"ended"/);
assert.match(appJs, /contentDocument/);
assert.match(appJs, /window\.top\.location\.href = nextUrl/);
assert.match(appJs, /function hasAlternatePlaybackLine/);
assert.match(appJs, /function switchToAlternatePlaybackLine/);
assert.match(appJs, /function consumeAlternatePlaybackResume/);
assert.match(appJs, /window\.PingFangVideo\.hasAlternatePlaybackLine = hasAlternatePlaybackLine/);
assert.match(appJs, /window\.PingFangVideo\.switchToAlternatePlaybackLine = switchToAlternatePlaybackLine/);
assert.match(appJs, /window\.PingFangVideo\.consumeAlternatePlaybackResume = consumeAlternatePlaybackResume/);
assert.match(appJs, /function initLogoutLinks/);
assert.match(appJs, /\[data-logout-link\]/);
assert.match(appJs, /data-logout-redirect/);
assert.match(appJs, /fetch\(logoutUrl,\s*\{\s*method: "POST"/);
assert.match(appJs, /X-Requested-With": "XMLHttpRequest"/);
assert.match(appJs, /queueSiteNotice\("已退出登录", "success"\)/);
assert.match(appJs, /window\.PingFangVideo\.initLogoutLinks = initLogoutLinks/);
assert.match(appJs, /initLogoutLinks\(document\)/);
assert.match(appJs, /initGsapMotion/);
assert.match(appJs, /function initHomeMotion/);
assert.match(appJs, /data-home-gsap-src/);
assert.match(appJs, /\(hover: hover\) and \(pointer: fine\) and \(min-width: 761px\)/);
assert.match(appJs, /homeMotionMedia\.addEventListener\("change", handleMotionMediaChange\)/);
assert.match(appJs, /function clearHomeMotion/);
assert.match(appJs, /window\.gsap/);
assert.match(appJs, /gsap\.matchMedia\(\)/);
assert.match(appJs, /prefers-reduced-motion: reduce/);
assert.match(appJs, /gsap\.timeline/);
assert.match(appJs, /initBannerIridescence/);
assert.match(appJs, /data-banner-iridescence/);
assert.match(appJs, /--banner-shine-x/);
assert.match(appJs, /--banner-shine-y/);
assert.match(appJs, /--banner-shine-rotate/);
assert.match(appJs, /--banner-shine-opacity/);
assert.match(appJs, /DeviceOrientationEvent/);
assert.match(appJs, /requestPermission/);
assert.match(appJs, /deviceorientation/);
assert.match(appJs, /repeat: -1/);
assert.doesNotMatch(appJs, /initRevealMotion/);
assert.doesNotMatch(appJs, /initLiquidLens|gsap\.quickTo/);
assert.match(appJs, /function initPageEntrance/);
assert.match(appJs, /function initSectionMotion/);
assert.match(appJs, /IntersectionObserver/);
assert.doesNotMatch(appJs, /data-gsap-reveal-ready/);
assert.doesNotMatch(appJs, /data-gsap-revealed/);
assert.match(appJs, /function initDynamicVodFilters/);
assert.match(appJs, /data-dynamic-vod-filters/);
assert.match(appJs, /data-filter-endpoint/);
assert.match(appJs, /data-filter-kind/);
assert.match(appJs, /data-filter-value/);
assert.match(appJs, /function dynamicFilterHref/);
assert.match(appJs, /function createDynamicFilterLink/);
assert.match(appJs, /function filterOptionIsActive/);
assert.match(appJs, /option\.query/);
assert.match(appJs, /option\.label/);
assert.match(appJs, /__PINGFANG_FILTER_VALUE__/);
assert.match(appJs, /url\.searchParams\.set\("limit", "1000"\)/);
assert.match(appJs, /function initFilterDrawers/);
assert.match(appJs, /data-filter-drawer-toggle/);
assert.match(appJs, /data-filter-drawer-sheet/);
assert.match(appJs, /function initEpisodeDrawer/);
assert.match(appJs, /data-episode-drawer-toggle/);
assert.match(appJs, /data-episode-drawer-close/);
assert.match(appJs, /data-banner-priority-image/);
const dynamicFilterHelperStart = appJs.indexOf("  function normalizeFilterOptions");
const dynamicFilterHelperEnd = appJs.indexOf("  function applyDynamicVodFilters", dynamicFilterHelperStart);
assert.ok(dynamicFilterHelperStart >= 0 && dynamicFilterHelperEnd > dynamicFilterHelperStart);
const dynamicFilterHelpers = new Function(
  `${appJs.slice(dynamicFilterHelperStart, dynamicFilterHelperEnd)}\nreturn { normalizeFilterOptions, dynamicFilterHref, filterOptionIsActive };`
)();
const normalizedDynamicOptions = dynamicFilterHelpers.normalizeFilterOptions([
  { value: "美国", label: "美国", query: "美国,USA" },
  { value: "美国", label: "重复项", query: "USA" }
]);
assert.deepEqual(normalizedDynamicOptions, [{ value: "美国", label: "美国", query: "美国,USA", total: 0 }]);
assert.equal(dynamicFilterHelpers.filterOptionIsActive(normalizedDynamicOptions[0], "USA"), true);
assert.equal(dynamicFilterHelpers.filterOptionIsActive(normalizedDynamicOptions[0], "美国,USA"), true);
assert.equal(dynamicFilterHelpers.filterOptionIsActive(normalizedDynamicOptions[0], "英国"), false);
const dynamicFilterRow = {
  getAttribute(name) {
    return name === "data-filter-href-template" ? "/vod/show/area/__PINGFANG_FILTER_VALUE__" : "";
  }
};
assert.equal(
  dynamicFilterHelpers.dynamicFilterHref(dynamicFilterRow, "美国,USA"),
  `/vod/show/area/${encodeURIComponent("美国,USA")}`
);
assert.match(appJs, /pingfangFilterReady/);
assert.match(appJs, /X-Requested-With/);
assert.match(appJs, /function initSourceQuality/);
assert.match(appJs, /data-source-quality-panel/);
assert.match(appJs, /method: "POST"/);
assert.match(appJs, /sourceQualityBody\.append\("vod_id"/);
assert.match(appJs, /sourceQualityBody\.append\("nid"/);
assert.match(appJs, /source\.sample_count/);
assert.match(appJs, /source\.tested_width/);
assert.match(appJs, /source\.max_width/);
assert.match(appJs, /清单声明/);
assert.match(appJs, /分辨率未知/);
assert.match(appJs, /function storeSourceQualityPreference/);
assert.match(appJs, /function reportPlaybackQoe/);
assert.match(appJs, /function rankPlaybackSourcesByQoe/);
assert.match(appJs, /function comparePlaybackQoe/);
assert.match(appJs, /pingfang_playback_qoe_v1_/);
assert.match(appJs, /pending_playback_switch_v1/);
assert.match(appJs, /window\.PingFangVideo\.reportPlaybackQoe = reportPlaybackQoe/);
assert.match(appJs, /window\.PingFangVideo\.rankPlaybackSourcesByQoe = rankPlaybackSourcesByQoe/);
assert.match(appJs, /episode\.addEventListener\("change"/);
assert.match(appJs, /runSourceQuality\(false\)/);
assert.match(appJs, /function autoSwitchToAlternatePlaybackLine/);
assert.match(appJs, /window\.PingFangVideo\.autoSwitchToAlternatePlaybackLine = autoSwitchToAlternatePlaybackLine/);
assert.match(appJs, /status === "timeout"/);
assert.match(appJs, /1 分钟内缓存结果/);
assert.match(appJs, /window\.PingFangVideo\.initSourceQuality = initSourceQuality/);
assert.match(appJs, /initSourceQuality\(document\)/);
assert.match(style, /\.source-quality-panel/);
assert.match(style, /\.source-quality-result\.is-available/);
assert.match(style, /\.source-quality-result\.is-failed/);
assert.match(style, /\.source-quality-result\.is-timeout/);
assert.match(style, /\.episode-box\.is-source-recommended/);
assert.match(style, /\.episode-grid a\.is-source-recommended/);
assert.doesNotMatch(appJs, /bindGsapHover|bindGsapPressFeedback/);
assert.match(appJs, /\.hero-slide\.is-active/);
assert.doesNotMatch(appJs, /revealBatchSize/);
assert.match(appJs, /observer\.unobserve/);
assert.match(appJs, /data-gsap-carousel/);
assert.match(appJs, /delete carousel\.dataset\.gsapCarousel/);
assert.match(appJs, /clearProps: "transform,opacity,visibility,willChange,zIndex"/);
assert.match(appJs, /function animateHeroSlide/);
assert.match(appJs, /onComplete: function \(\) \{\s*clearMotionStyles\(gsap, slides\);\s*\}/);
assert.match(appJs, /\.banner-copy strong/);
assert.doesNotMatch(appJs, /vod-card/);
assert.match(appJs, /\.hero-rank \.rank-item/);
assert.match(appJs, /\.genre-dock, \.home-shelf/);
assert.match(appJs, /PingFangVideo\.initGsapMotion/);
assert.doesNotMatch(appJs, /initSearchTypeFilters/);
assert.doesNotMatch(appJs, /data-search-type-filter/);
assert.doesNotMatch(appJs, /data-search-type-section/);
assert.doesNotMatch(appJs, /initCategorySearch/);
assert.doesNotMatch(appJs, /data-category-search-input/);
assert.doesNotMatch(appJs, /data-category-name/);
assert.match(appJs, /initHeroCarousel/);
assert.match(appJs, /data-carousel/);
assert.match(appJs, /function ensureCarouselDots\(carousel, slides\)/);
assert.match(appJs, /document\.createElement\("button"\)/);
assert.match(appJs, /function ensureHeroSlideBackground\(slide, priority\)/);
assert.match(appJs, /data-banner-bg/);
const heroBackgroundStart = appJs.indexOf("  function ensureHeroSlideBackground");
const heroBackgroundEnd = appJs.indexOf("  function scheduleHeroBackgroundPreload", heroBackgroundStart);
assert.ok(heroBackgroundStart >= 0 && heroBackgroundEnd > heroBackgroundStart);

function motionDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((onResolve, onReject) => { resolve = onResolve; reject = onReject; });
  return { promise, resolve, reject };
}

function motionNode(attributes = {}) {
  const attrs = new Map(Object.entries(attributes));
  const classes = new Set(String(attributes.class || "").split(/\s+/).filter(Boolean));
  const listeners = new Map();
  const node = {
    dataset: {}, hidden: false, inert: false, isConnected: true,
    style: { setProperty(name, value) { this[name] = value; }, removeProperty(name) { delete this[name]; } },
    classList: {
      add: (...values) => values.forEach((value) => classes.add(value)),
      remove: (...values) => values.forEach((value) => classes.delete(value)),
      contains: (value) => classes.has(value),
      toggle(value, enabled = !classes.has(value)) { if (enabled) classes.add(value); else classes.delete(value); return enabled; },
    },
    getAttribute: (name) => attrs.get(name) ?? null,
    hasAttribute: (name) => attrs.has(name),
    setAttribute(name, value) {
      attrs.set(name, String(value));
      if (name.startsWith("data-")) node.dataset[name.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] = String(value);
    },
    removeAttribute(name) { attrs.delete(name); },
    toggleAttribute(name, enabled) { if (enabled) this.setAttribute(name, ""); else this.removeAttribute(name); },
    addEventListener(type, listener) { listeners.set(type, [...(listeners.get(type) || []), listener]); },
    removeEventListener(type, listener) { listeners.set(type, (listeners.get(type) || []).filter((candidate) => candidate !== listener)); },
    dispatch(type, event = {}) { (listeners.get(type) || []).slice().forEach((listener) => listener({ target: node, preventDefault() {}, ...event })); },
    querySelector: () => null,
    querySelectorAll: () => [],
    closest: () => node,
    contains: (other) => other === node,
    getBoundingClientRect: () => ({ top: 0, left: 0, width: 300, height: 200, right: 300, bottom: 200 }),
    focus() { node.focused = true; },
  };
  Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
  return node;
}

const noticeBody = { appendChild(node) { node.parentNode = this; } };
const noticeHeading = { appendChild(node) { node.parentNode = this; } };
let noticeNode = null;
let loginHeading = noticeHeading;
const noticeRuntime = {
  document: {
    body: noticeBody,
    querySelector: (selector) => selector === ".login-page .login-heading" ? loginHeading : noticeNode,
    createElement: () => (noticeNode = motionNode()),
  },
  window: { requestAnimationFrame: (callback) => callback(), clearTimeout() {}, setTimeout() {} },
};
new Script(appJs.slice(appJs.indexOf("  var siteNoticeTimer"), appJs.indexOf("  function normalizeHomeUrl("))).runInNewContext(noticeRuntime);
noticeRuntime.showSiteNotice("已退出登录", "success");
assert.equal(noticeNode.parentNode, noticeHeading, "login notices should be displayed with the form heading");
assert.equal(noticeNode.getAttribute("role"), "status");
assert.equal(noticeNode.textContent, "已退出登录");
loginHeading = null;
noticeRuntime.showSiteNotice("收藏成功", "success");
assert.equal(noticeNode.parentNode, noticeBody, "notices outside login should still use the page toast");

const focusLoopRuntime = { document: { activeElement: null } };
new Script(
  appJs.slice(appJs.indexOf("  function setPageInert("), appJs.indexOf("  function clearBackdropHideTimer(")) +
  appJs.slice(appJs.indexOf("  function responsiveDialogFocusableElements("), appJs.indexOf("  function setResponsiveDialogContextInert("))
).runInNewContext(focusLoopRuntime);
for (const navigation of [true, false]) {
  const first = motionNode();
  const last = motionNode();
  const container = motionNode();
  container.querySelectorAll = () => [first, last];
  container.contains = (element) => element === first || element === last;
  container.classList.add("is-open");
  focusLoopRuntime.drawer = container;
  const trap = (event) => navigation ? focusLoopRuntime.trapDrawerFocus(event) : focusLoopRuntime.trapResponsiveDialogFocus(container, event);
  for (const [active, shiftKey, target] of [[last, false, first], [first, true, last], [null, false, first], [null, true, last]]) {
    let prevented = false;
    first.focused = last.focused = false;
    focusLoopRuntime.document.activeElement = active;
    trap({ key: "Tab", shiftKey, preventDefault() { prevented = true; } });
    assert.equal(prevented, true, "focus must remain inside an open drawer");
    assert.equal(target.focused, true, "Tab and Shift+Tab must wrap to the correct control");
  }
  first.focused = last.focused = false;
  trap({ key: "Enter" });
  assert.equal(first.focused || last.focused, false, "other keys must not move focus");
  focusLoopRuntime.document.activeElement = first;
  trap({ key: "Tab", preventDefault() { assert.fail("Tab inside the drawer should use normal keyboard navigation"); } });
  container.querySelectorAll = () => [];
  trap({ key: "Tab", preventDefault() {} });
  assert.equal(container.focused, true, "an empty drawer must retain focus itself");
}

function motionTimers() {
  let sequence = 0;
  let now = 0;
  const pending = new Map();
  const runningIntervals = new Map();
  return {
    setTimeout(callback, delay = 0) { pending.set(++sequence, { callback, at: now + delay }); return sequence; },
    clearTimeout(id) { pending.delete(id); },
    runningIntervals,
    setInterval(callback) { runningIntervals.set(++sequence, callback); return sequence; },
    clearInterval(id) { runningIntervals.delete(id); },
    requestIdleCallback() {},
    advance(milliseconds) { now += milliseconds; [...pending].filter(([, timer]) => timer.at <= now).forEach(([id, timer]) => { pending.delete(id); timer.callback(); }); },
    finish() { const timers = [...pending.values()]; pending.clear(); timers.forEach((timer) => timer.callback()); },
  };
}

const settleMotionTasks = () => new Promise((resolve) => setImmediate(resolve));
let loadedHeroImage;
const heroTimers = motionTimers();
const ensureHeroBackground = new Function(
  "window",
  `${appJs.slice(heroBackgroundStart, heroBackgroundEnd)}\nreturn ensureHeroSlideBackground;`
)({ ...heroTimers, Image: function () { loadedHeroImage = motionNode(); return loadedHeroImage; } });
for (const [width, height, expectedLayout] of [[600, 900, "poster"], [1600, 900, "backdrop"]]) {
  for (const priority of [true, false]) {
    const priorityImage = Object.assign(motionNode(), { complete: true, naturalWidth: width, naturalHeight: height });
    const slide = motionNode({ "data-banner-bg": "hero-image.jpg" });
    slide.querySelector = () => priority ? priorityImage : null;
    const ready = ensureHeroBackground(slide, "high");
    assert.equal(ensureHeroBackground(slide, "low"), ready, "repeated background requests must share readiness");
    if (!priority) {
      loadedHeroImage.naturalWidth = width;
      loadedHeroImage.naturalHeight = height;
      loadedHeroImage.dispatch("load");
    }
    await ready;
    assert.equal(slide.dataset.bannerLayout, expectedLayout, `${priority ? "first" : "deferred"} hero image should respect its aspect ratio`);
    assert.equal(slide.dataset.bannerBgReady, "true");
  }
}
for (const failure of ["load", "decode"]) {
  const slide = motionNode({ "data-banner-bg": "broken-image.jpg" });
  const ready = ensureHeroBackground(slide, "high");
  loadedHeroImage.naturalWidth = 1600;
  if (failure === "load") loadedHeroImage.dispatch("error");
  else if (failure === "decode") {
    loadedHeroImage.decode = () => Promise.reject(new Error("decode failed"));
    loadedHeroImage.dispatch("load");
  }
  await ready;
  assert.equal(slide.dataset.bannerBgReady, "missing", `${failure} must settle to a usable fallback`);
  assert.ok(slide.classList.contains("has-missing-background"));
  loadedHeroImage.dispatch("load");
  await settleMotionTasks();
  assert.equal(slide.dataset.bannerBgReady, "missing", "late image events must not overwrite a settled fallback");
}
for (const priority of [false, true]) {
  const priorityImage = Object.assign(motionNode(), { complete: false, naturalWidth: 1600, naturalHeight: 900 });
  const slide = motionNode({ "data-banner-bg": "slow-image.jpg" });
  slide.querySelector = () => priority ? priorityImage : null;
  const ready = ensureHeroBackground(slide, "high");
  const image = priority ? priorityImage : loadedHeroImage;
  const decoded = motionDeferred();
  image.naturalWidth = 1600;
  image.naturalHeight = 900;
  image.decode = () => decoded.promise;
  if (!priority) {
    image.dispatch("load");
    await settleMotionTasks();
  }
  heroTimers.advance(7999);
  assert.equal(slide.dataset.bannerBgReady, "loading", "slow images must get the full readiness window");
  heroTimers.advance(1);
  await ready;
  assert.equal(slide.dataset.bannerBgReady, "missing", "eight seconds must release the wait with a fallback");
  if (priority) {
    assert.equal(image.hidden, true);
    image.dispatch("load");
  }
  decoded.resolve();
  await settleMotionTasks();
  assert.equal(slide.dataset.bannerBgReady, "true", "an image that finishes after timeout must recover");
  assert.equal(slide.classList.contains("has-missing-background"), false);
  if (priority) assert.equal(image.hidden, false, "the recovered priority image must become visible again");
  else assert.ok(slide.style["--banner-bg"].includes("slow-image.jpg"));
}

const heroSlides = [0, 1, 2, 3, 4].map((index) => motionNode({ "data-banner-bg": `slide-${index}.jpg`, class: index === 0 ? "is-active" : "" }));
const heroDots = heroSlides.map(() => motionNode());
const heroNext = motionNode();
const heroAutoplayToggle = motionNode();
const heroMotionPreference = new EventTarget();
heroMotionPreference.matches = false;
function setHeroReducedMotion(matches) {
  heroMotionPreference.matches = matches;
  heroMotionPreference.dispatchEvent(Object.assign(new Event("change"), { matches }));
}
const heroCarousel = motionNode();
heroCarousel.querySelectorAll = (selector) => selector === "[data-carousel-slide]" ? heroSlides : heroDots;
heroCarousel.querySelector = (selector) => ({ "[data-carousel-next]": heroNext, "[data-carousel-autoplay-toggle]": heroAutoplayToggle })[selector] || null;
const firstHeroImage = Object.assign(motionNode(), { complete: false, naturalWidth: 1600, naturalHeight: 900 });
heroSlides[0].querySelector = () => firstHeroImage;
const deferredHeroImages = new Map();
const carouselRuntime = {
  document: new EventTarget(),
  window: {
    ...motionTimers(), navigator: {}, requestIdleCallback: (preload) => preload(),
    matchMedia: () => heroMotionPreference,
    Image: function () {
      const image = Object.assign(motionNode(), { naturalWidth: 1600, naturalHeight: 900, decoded: motionDeferred() });
      image.decode = () => image.decoded.promise;
      Object.defineProperty(image, "src", { set(value) { deferredHeroImages.set(value, image); } });
      return image;
    },
  },
  prefersReducedMotion: () => heroMotionPreference.matches,
  ensureCarouselDots() {}, enableGsapCarousel() {}, disableGsapCarousel() {}, animateHeroSlide() {},
};
new Script(appJs.slice(heroBackgroundStart, appJs.indexOf("  window.PingFangVideo =", heroBackgroundStart))).runInNewContext(carouselRuntime);
const carouselPage = new AbortController();
carouselRuntime.initHeroCarousel({ querySelectorAll: () => [heroCarousel] }, carouselPage.signal);
assert.equal(deferredHeroImages.size, 0, "the first banner should load before any speculative image");
firstHeroImage.dispatch("load");
await settleMotionTasks();
assert.deepEqual([...deferredHeroImages.keys()], ["slide-1.jpg"], "only the next autoplay image should be prefetched");
assert.equal(carouselRuntime.window.runningIntervals.size, 1);
heroNext.dispatch("click");
assert.equal(carouselRuntime.window.runningIntervals.size, 0, "autoplay must pause while the next slide is pending");
const secondHeroImage = deferredHeroImages.get("slide-1.jpg");
secondHeroImage.dispatch("load");
await settleMotionTasks();
assert.ok(heroSlides[0].classList.contains("is-active"), "the current slide must remain visible while its successor decodes");
heroNext.dispatch("click");
heroCarousel.dispatch("touchstart", { touches: [{ clientX: 100, clientY: 100 }] });
const thirdHeroImage = deferredHeroImages.get("slide-2.jpg");
thirdHeroImage.dispatch("load");
thirdHeroImage.decoded.resolve();
await settleMotionTasks();
assert.equal(carouselRuntime.window.runningIntervals.size, 0, "finishing a decode must not restart autoplay during touch");
heroCarousel.dispatch("touchcancel");
assert.equal(carouselRuntime.window.runningIntervals.size, 1);
secondHeroImage.decoded.resolve();
await settleMotionTasks();
assert.deepEqual(heroSlides.map((slide) => slide.classList.contains("is-active")), [false, false, true, false, false], "a stale decode must not replace the latest requested slide");
assert.deepEqual(heroDots.map((dot) => dot.getAttribute("aria-selected")), ["false", "false", "true", "false", "false"]);
assert.deepEqual(heroSlides.map((slide) => slide.inert), [true, true, false, true, true]);
heroCarousel.dispatch("pointerenter", { pointerType: "mouse" });
heroDots[0].dispatch("click");
await settleMotionTasks();
assert.ok(heroSlides[0].classList.contains("is-active"), "carousel controls must remain usable after pending requests settle");
assert.equal(carouselRuntime.window.runningIntervals.size, 0, "a completed request must respect hover pause");
heroCarousel.dispatch("pointerleave", { pointerType: "mouse" });
assert.equal(carouselRuntime.window.runningIntervals.size, 1);
heroDots[3].dispatch("click");
deferredHeroImages.get("slide-3.jpg").dispatch("error");
await settleMotionTasks();
assert.ok(heroSlides[3].classList.contains("is-active"));
assert.ok(heroSlides[3].classList.contains("has-missing-background"));
heroDots[0].dispatch("click");
await settleMotionTasks();
assert.ok(heroSlides[0].classList.contains("is-active"), "a failed image must not leave the carousel controls blocked");
heroDots[4].dispatch("click");
carouselRuntime.window.advance(8000);
await settleMotionTasks();
assert.ok(heroSlides[4].classList.contains("is-active"));
assert.ok(heroSlides[4].classList.contains("has-missing-background"));
heroDots[0].dispatch("click");
await settleMotionTasks();
const slowHeroImage = deferredHeroImages.get("slide-4.jpg");
slowHeroImage.dispatch("load");
slowHeroImage.decoded.resolve();
await settleMotionTasks();
assert.equal(heroSlides[4].classList.contains("has-missing-background"), false);
assert.ok(heroSlides[0].classList.contains("is-active"), "late image recovery must preserve the user's newer selection");
heroDots[4].dispatch("click");
await settleMotionTasks();
assert.ok(heroSlides[4].classList.contains("is-active"), "a recovered slide must remain selectable after timeout");
assert.equal(carouselRuntime.window.runningIntervals.size, 1);
carouselRuntime.window.runningIntervals.values().next().value();
heroCarousel.dispatch("focusin", { target: { matches: (selector) => selector === ":focus-visible" } });
await settleMotionTasks();
assert.ok(heroSlides[4].classList.contains("is-active"), "keyboard focus must prevent a pending automatic slide from taking over");
assert.equal(carouselRuntime.window.runningIntervals.size, 0);
heroCarousel.dispatch("focusout", { relatedTarget: null });
carouselRuntime.window.runningIntervals.values().next().value();
setHeroReducedMotion(true);
assert.equal(heroAutoplayToggle.disabled, true);
assert.equal(heroAutoplayToggle.getAttribute("aria-label"), "自动轮播已关闭");
await settleMotionTasks();
assert.ok(heroSlides[4].classList.contains("is-active"), "a pending automatic slide must respect the new motion preference");
assert.equal(carouselRuntime.window.runningIntervals.size, 0);
heroDots[1].dispatch("click");
await settleMotionTasks();
assert.ok(heroSlides[1].classList.contains("is-active"), "manual navigation remains available with reduced motion");
heroDots[0].dispatch("click");
await settleMotionTasks();
setHeroReducedMotion(false);
assert.equal(carouselRuntime.window.runningIntervals.size, 1);
heroAutoplayToggle.dispatch("click");
setHeroReducedMotion(true);
setHeroReducedMotion(false);
assert.equal(heroAutoplayToggle.getAttribute("aria-label"), "继续自动轮播");
assert.equal(carouselRuntime.window.runningIntervals.size, 0, "the user's pause must survive a change to the system preference");
heroAutoplayToggle.dispatch("click");
carouselPage.abort();
setHeroReducedMotion(true);
setHeroReducedMotion(false);
assert.equal(carouselRuntime.window.runningIntervals.size, 0, "leaving the preview page must stop autoplay");

const timedCarousel = motionNode();
const timedSlides = [motionNode(), motionNode()];
const timedToggle = motionNode();
const countdowns = [];
timedCarousel.querySelectorAll = (selector) => selector === "[data-carousel-slide]" ? timedSlides : [];
timedCarousel.querySelector = (selector) => selector === "[data-carousel-autoplay-toggle]" ? timedToggle : null;
timedToggle.insertAdjacentHTML = (_, markup) => assert.match(markup, /class="banner-countdown"[^>]*aria-hidden="true"/);
timedToggle.querySelector = () => timedToggle;
timedToggle.animate = (frames, duration) => {
  assert.deepEqual(Array.from(frames, (frame) => frame.strokeDashoffset), [1, 0]);
  assert.equal(duration, 5200);
  const animation = {
    state: "running",
    pause() { this.state = "paused"; },
    play() { this.state = "running"; },
    cancel() { this.state = "cancelled"; },
  };
  countdowns.push(animation);
  return animation;
};
const timedPage = new AbortController();
carouselRuntime.initHeroCarousel({ querySelectorAll: () => [timedCarousel] }, timedPage.signal);
await settleMotionTasks();
assert.equal(carouselRuntime.window.runningIntervals.size, 0, "the progress ring must be the only autoplay clock");
const firstCountdown = countdowns[0];
timedCarousel.dispatch("pointerenter", { pointerType: "touch" });
timedCarousel.dispatch("focusin", { target: { matches: () => false } });
assert.equal(firstCountdown.state, "running", "touch and pointer focus must not latch a hover pause");
timedCarousel.dispatch("pointerenter", { pointerType: "mouse" });
assert.equal(firstCountdown.state, "paused");
timedToggle.dispatch("click");
timedToggle.dispatch("click");
assert.equal(firstCountdown.state, "running", "explicit resume must work while the pointer is still over the button");
carouselRuntime.document.hidden = true;
carouselRuntime.document.dispatchEvent(new Event("visibilitychange"));
assert.equal(firstCountdown.state, "paused");
assert.ok(timedCarousel.hasAttribute("data-carousel-hidden"));
carouselRuntime.document.hidden = false;
carouselRuntime.document.dispatchEvent(new Event("visibilitychange"));
assert.equal(firstCountdown.state, "running");
assert.equal(countdowns.length, 1, "resume must preserve elapsed time");
firstCountdown.onfinish();
await settleMotionTasks();
assert.ok(timedSlides[1].classList.contains("is-active"));
assert.equal(countdowns.length, 2);
setHeroReducedMotion(true);
assert.equal(countdowns[1].state, "cancelled");
assert.equal(countdowns[1].onfinish, null);
setHeroReducedMotion(false);
timedPage.abort();
assert.equal(countdowns[2].state, "cancelled");

const tabKeys = ["all", "film", "series", "empty"];
const tabControls = tabKeys.map((key, index) => motionNode({ "data-home-tab": key, class: index === 0 ? "is-active" : "" }));
const tabPanels = tabKeys.map((key, index) => {
  const panel = motionNode({ "data-home-tab": key });
  panel.hidden = index !== 0;
  panel.querySelector = () => key === "empty" ? null : motionNode();
  return panel;
});
const tabNav = motionNode();
tabNav.querySelectorAll = () => tabControls;
tabNav.querySelector = () => tabControls.find((control) => control.classList.contains("is-active"));
tabNav.contains = (control) => tabControls.includes(control);
const tabShelf = motionNode();
tabShelf.querySelector = () => tabNav;
tabShelf.querySelectorAll = () => tabPanels;
tabShelf.getBoundingClientRect = () => ({ height: [100, 180, 120, 100][tabPanels.findIndex((panel) => !panel.hidden)] });
const tabAnimations = [];
for (const node of [tabShelf, ...tabPanels]) node.animate = (frames) => {
  const deferred = motionDeferred();
  const animation = { frames, finished: deferred.promise, finish: deferred.resolve, cancel() { this.cancelled = true; deferred.reject(new Error("cancelled")); } };
  tabAnimations.push(animation);
  return animation;
};
const tabWindow = Object.assign(motionNode(), { location: { href: "https://example.test/?keep=1#shelf" } });
const tabHistory = [];
tabWindow.history = Object.fromEntries(["pushState", "replaceState"].map((method) => [method, (_state, _title, location) => {
  tabWindow.location.href = new URL(location, tabWindow.location.href).href;
  tabHistory.push(method);
}]));
let tabReducedMotion = false;
const tabRuntime = { URL, window: tabWindow, document: { querySelector: () => tabShelf }, prefersReducedMotion: () => tabReducedMotion, initHomeEmptyStates() {} };
new Script(appJs.slice(appJs.indexOf("  function initHomeLatestTabs("), appJs.indexOf("  var autoNextNavigating"))).runInNewContext(tabRuntime);
tabRuntime.initHomeLatestTabs();
assert.equal(tabControls[3].hidden, true, "an empty category must not become a keyboard stop");
tabNav.dispatch("click", { target: tabControls[1], detail: 1 });
assert.equal(tabShelf.style.height, "180px");
assert.equal(tabAnimations[0].frames[0].transform, "translateX(12px)");
tabNav.dispatch("click", { target: tabControls[1], detail: 1 });
assert.deepEqual(tabHistory, ["pushState"], "selecting the current category must not duplicate history");
assert.equal(tabAnimations[0].cancelled, undefined);
tabNav.dispatch("click", { target: tabControls[2], detail: 1 });
assert.ok(tabAnimations.slice(0, 2).every((animation) => animation.cancelled), "a newer category must cancel the previous motion");
await settleMotionTasks();
assert.equal(tabShelf.style.height, "120px", "old animation cleanup must not clear a newer height animation");
tabAnimations.slice(2).forEach((animation) => animation.finish());
await settleMotionTasks();
assert.equal(tabShelf.style.height, undefined);
assert.equal(tabShelf.style.overflow, undefined);
assert.deepEqual(tabPanels.map((panel) => !panel.hidden), [false, false, true, false]);
assert.equal(new URL(tabWindow.location.href).searchParams.get("latest"), "series");
tabNav.dispatch("keydown", { target: tabControls[2], key: "ArrowRight" });
assert.equal(tabControls[0].focused, true);
assert.equal(tabControls[0].getAttribute("aria-selected"), "true");
assert.equal(new URL(tabWindow.location.href).searchParams.has("latest"), false);
assert.equal(new URL(tabWindow.location.href).searchParams.get("keep"), "1");
assert.equal(new URL(tabWindow.location.href).hash, "#shelf");
assert.equal(tabHistory.at(-1), "replaceState");
tabNav.dispatch("click", { target: tabControls[2], detail: 1 });
tabNav.dispatch("click", { target: tabControls[0], detail: 1 });
assert.equal(tabAnimations.at(-2).frames[0].transform, "translateX(-12px)");
tabReducedMotion = true;
const animationCount = tabAnimations.length;
tabNav.dispatch("click", { target: tabControls[1], detail: 1 });
assert.equal(tabAnimations.length, animationCount, "reduced motion must switch categories directly");
tabReducedMotion = false;
delete tabShelf.animate;
tabNav.dispatch("click", { target: tabControls[2], detail: 1 });
assert.equal(tabAnimations.length, animationCount, "browsers without animations must still switch categories");
tabWindow.location.href = "https://example.test/?keep=1&latest=film#shelf";
tabWindow.dispatch("popstate");
assert.equal(tabControls[1].getAttribute("aria-selected"), "true", "back navigation must restore the category without animation");

const dunhuangScripts = [];
let dunhuangReducedMotion = false;
let dunhuangHasCarousel = true;
let dunhuangCreated = 0;
const dunhuangCarousel = { appendChild(element) { element.parentNode = this; } };
const dunhuangDocument = {
  documentElement: motionNode(), hidden: false,
  querySelector: () => dunhuangHasCarousel ? dunhuangCarousel : null,
  createElement: () => Object.assign(motionNode(), { remove() { this.removed = true; } }),
  body: { appendChild(script) { dunhuangScripts.push(script); } },
};
const dunhuangRuntime = {
  document: dunhuangDocument,
  window: {},
  dunhuangTwoSource: "/template/pingfangvideo/js/two.min.js?v=0.8.24",
  dunhuangTwoScript: null, dunhuangCaisson: null,
  prefersReducedMotion: () => dunhuangReducedMotion,
  createDunhuangCaisson() {
    dunhuangCreated += 1;
    return motionNode();
  },
};
const caissonSource = appJs.slice(appJs.indexOf("  function createDunhuangCaisson("), appJs.indexOf("  function syncDunhuangCaisson("));
assert.match(caissonSource, /two\.update\(\)/);
assert.doesNotMatch(caissonSource, /requestAnimationFrame/);
assert.match(optionalThemeStyle, /animation: caisson-unfold 4\.2s/);
assert.match(optionalThemeStyle, /\[data-carousel-hidden\] \.dunhuang-caisson-motion[^{]*\{\s*animation-play-state: paused/);
new Script(appJs.slice(appJs.indexOf("  function syncDunhuangCaisson("), appJs.indexOf("  function applyTheme("))).runInNewContext(dunhuangRuntime);
dunhuangRuntime.syncDunhuangCaisson();
assert.equal(dunhuangScripts.length, 0, "other themes must not download Two.js");
dunhuangDocument.documentElement.setAttribute("data-theme", "dunhuang-caisson");
dunhuangReducedMotion = true;
dunhuangRuntime.syncDunhuangCaisson();
assert.equal(dunhuangScripts.length, 0, "reduced motion must retain the existing static artwork without downloading Two.js");
dunhuangReducedMotion = false;
dunhuangHasCarousel = false;
dunhuangRuntime.syncDunhuangCaisson();
assert.equal(dunhuangScripts.length, 0, "pages without the hero must not download Two.js");
dunhuangHasCarousel = true;
dunhuangDocument.hidden = true;
dunhuangRuntime.syncDunhuangCaisson();
assert.equal(dunhuangScripts.length, 0, "hidden tabs must defer the ornament download");
dunhuangDocument.hidden = false;
dunhuangRuntime.syncDunhuangCaisson();
dunhuangRuntime.syncDunhuangCaisson();
assert.equal(dunhuangScripts.length, 1, "repeated theme updates must share the pending script");
dunhuangScripts[0].dispatch("error");
assert.equal(dunhuangScripts[0].removed, true);
dunhuangRuntime.syncDunhuangCaisson();
assert.equal(dunhuangScripts.length, 2, "a later theme update can retry a failed download");
dunhuangDocument.documentElement.removeAttribute("data-theme");
dunhuangRuntime.window.Two = {};
dunhuangScripts[1].dispatch("load");
assert.equal(dunhuangCreated, 0, "a late script must not start artwork after leaving the theme");
dunhuangDocument.documentElement.setAttribute("data-theme", "dunhuang-caisson");
dunhuangRuntime.syncDunhuangCaisson();
dunhuangRuntime.syncDunhuangCaisson();
assert.equal(dunhuangCreated, 1, "theme updates must reuse the ornament");
assert.equal(dunhuangRuntime.dunhuangCaisson.parentNode, dunhuangCarousel);
for (const stop of [
  () => { dunhuangDocument.documentElement.removeAttribute("data-theme"); },
  () => { dunhuangReducedMotion = true; },
  () => { dunhuangHasCarousel = false; },
]) {
  dunhuangDocument.documentElement.setAttribute("data-theme", "dunhuang-caisson");
  dunhuangReducedMotion = false;
  dunhuangHasCarousel = true;
  dunhuangRuntime.syncDunhuangCaisson();
  assert.equal(dunhuangRuntime.dunhuangCaisson.hidden, false);
  stop();
  dunhuangRuntime.syncDunhuangCaisson();
  assert.equal(dunhuangRuntime.dunhuangCaisson.hidden, true);
}

const navModeFrames = [];
const navModeQuery = Object.assign(motionNode(), { matches: false });
const navModeToggle = motionNode();
const navModeSearch = motionNode();
const navModeBrand = Object.assign(motionNode(), { getClientRects: () => [{}] });
const navModeHiddenSearch = Object.assign(motionNode(), { getClientRects: () => [], closest: () => ({}) });
const navModeHiddenLink = Object.assign(motionNode(), { getClientRects: () => [], closest: () => null });
let navModeMenuOpen = true;
const navModeRuntime = {
  toggle: navModeToggle, drawer: motionNode(), searchToggle: navModeSearch,
  desktopNavQuery: navModeQuery, mobileHeaderQuery: { matches: true },
  siteHeader: Object.assign(motionNode(), { querySelector: () => navModeBrand }),
  document: Object.assign(motionNode(), { activeElement: navModeHiddenSearch }),
  window: { requestAnimationFrame: (callback) => navModeFrames.push(callback) },
  closeThemeSwitchers: () => { navModeMenuOpen = false; }, setNavOpen() {}, trapDrawerFocus() {},
};
new Script(appJs.slice(appJs.indexOf('  if (toggle && drawer) {\n    document.addEventListener("keydown"'), appJs.indexOf("  markCurrentNav();"))).runInNewContext(navModeRuntime);
navModeQuery.dispatch("change", { matches: false });
navModeRuntime.siteHeader.dispatch("focusout", { target: navModeHiddenSearch, relatedTarget: null });
while (navModeFrames.length) navModeFrames.shift()();
assert.equal(navModeSearch.focused, true, "desktop search focus must move to the mobile search trigger");
assert.equal(navModeMenuOpen, false, "a hidden desktop theme menu must close during the compact-layout switch");
navModeRuntime.document.activeElement = navModeHiddenLink;
navModeQuery.dispatch("change", { matches: false });
navModeRuntime.siteHeader.dispatch("focusout", { target: navModeHiddenLink, relatedTarget: null });
while (navModeFrames.length) navModeFrames.shift()();
assert.equal(navModeToggle.focused, true, "hidden desktop navigation must transfer focus to the mobile menu trigger");
navModeToggle.focused = false;
navModeRuntime.document.activeElement = navModeBrand;
navModeQuery.dispatch("change", { matches: false });
navModeRuntime.siteHeader.dispatch("focusout", { target: navModeBrand, relatedTarget: null });
while (navModeFrames.length) navModeFrames.shift()();
assert.equal(navModeToggle.focused, false, "a visible header control must keep focus during resize");
navModeSearch.focused = false;
navModeRuntime.siteHeader.dispatch("focusout", { target: navModeHiddenSearch, relatedTarget: navModeBrand });
while (navModeFrames.length) navModeFrames.shift()();
assert.equal(navModeSearch.focused, false, "an explicit keyboard focus move must not be overridden");

const filterModePanel = motionNode();
const filterModeSheet = motionNode();
const filterModeToggle = motionNode();
const filterModeControl = motionNode();
let filterModeFocusCount = 0;
const filterModeFrames = [];
filterModeControl.focus = () => { filterModeFocusCount += 1; filterModeRuntime.document.activeElement = filterModeControl; };
filterModeSheet.contains = (element) => element === filterModeControl;
const filterModeRuntime = {
  mobileQuery: { matches: false }, panel: filterModePanel, sheet: filterModeSheet,
  toggleButton: filterModeToggle, backdropElement: motionNode(), contextState: [],
  titleId: "filterModeTitle",
  body: { querySelector: () => filterModeControl }, document: { body: motionNode() },
  window: { requestAnimationFrame: (callback) => filterModeFrames.push(callback) },
  setResponsiveDialogContextInert() {},
};
filterModeToggle.focus = () => { filterModeToggle.focused = true; filterModeRuntime.document.activeElement = filterModeToggle; };
new Script(appJs.slice(appJs.indexOf("      function closeFilterDrawer("), appJs.indexOf('      toggleButton.addEventListener("click", openFilterDrawer)'))).runInNewContext(filterModeRuntime);
filterModeRuntime.syncFilterDrawerMode();
assert.equal(filterModeFocusCount, 0, "initial desktop filters must not steal focus");
filterModePanel.classList.add("is-open");
filterModeRuntime.document.body.classList.add("filter-drawer-open");
filterModeRuntime.syncFilterDrawerMode();
assert.equal(filterModeFocusCount, 0, "filter focus must wait for the desktop layout to become visible");
while (filterModeFrames.length) filterModeFrames.shift()();
assert.equal(filterModeFocusCount, 1, "an open filter drawer must transfer focus to its desktop controls");
assert.equal(filterModePanel.classList.contains("is-open"), false);
assert.equal(filterModeRuntime.document.body.classList.contains("filter-drawer-open"), false);
assert.equal(filterModeSheet.inert, false);
filterModeRuntime.syncFilterDrawerMode();
assert.equal(filterModeFocusCount, 1, "a closed drawer must not move focus during resize");
filterModeRuntime.mobileQuery.matches = true;
filterModeRuntime.syncFilterDrawerMode();
assert.equal(filterModeSheet.inert, true);
assert.equal(filterModeSheet.getAttribute("role"), "dialog");
while (filterModeFrames.length) filterModeFrames.shift()();
assert.equal(filterModeToggle.focused, true, "desktop filter focus must return to the mobile filter trigger before the controls are hidden");
const filterModeOpenFrames = [];
filterModeRuntime.window = { requestAnimationFrame: (callback) => filterModeOpenFrames.push(callback) };
filterModeRuntime.closeButton = motionNode();
filterModeRuntime.setNavOpen = () => {};
filterModeRuntime.openFilterDrawer();
filterModeRuntime.mobileQuery.matches = false;
filterModeRuntime.syncFilterDrawerMode();
while (filterModeOpenFrames.length) filterModeOpenFrames.shift()();
assert.notEqual(filterModeRuntime.closeButton.focused, true, "a pending open frame must not refocus the hidden close button after resize");
filterModeOpenFrames.length = 0;
const filterFocusBeforeMobileReturn = filterModeFocusCount;
filterModeRuntime.mobileQuery.matches = true;
filterModeRuntime.openFilterDrawer();
filterModeRuntime.mobileQuery.matches = false;
filterModeRuntime.syncFilterDrawerMode();
filterModeRuntime.mobileQuery.matches = true;
filterModeRuntime.syncFilterDrawerMode();
while (filterModeOpenFrames.length) filterModeOpenFrames.shift()();
assert.equal(filterModeFocusCount, filterFocusBeforeMobileReturn, "a stale desktop focus frame must not focus hidden controls after returning to mobile");

const episodeModeDrawer = motionNode();
const episodeModeToggle = motionNode();
let episodeModeFocusCount = 0;
episodeModeToggle.focus = () => { episodeModeFocusCount += 1; };
const episodeModeRuntime = {
  mobileQuery: { matches: false }, episodeDrawer: episodeModeDrawer, toggleButton: episodeModeToggle,
  backdropElement: motionNode(), contextState: [], drawerTitle: { id: "episodeModeTitle" }, document: { body: motionNode() },
  setResponsiveDialogContextInert() {},
};
new Script(appJs.slice(appJs.indexOf("      function closeEpisodeDrawer("), appJs.indexOf('      toggleButton.addEventListener("click", openEpisodeDrawer)'))).runInNewContext(episodeModeRuntime);
episodeModeRuntime.syncEpisodeDrawerMode();
assert.equal(episodeModeFocusCount, 0, "initial desktop episodes must not steal focus");
episodeModeDrawer.classList.add("is-open");
episodeModeRuntime.document.body.classList.add("episode-drawer-open");
episodeModeRuntime.syncEpisodeDrawerMode();
assert.equal(episodeModeFocusCount, 1, "an open episode drawer must return focus to its visible trigger on desktop");
assert.equal(episodeModeDrawer.classList.contains("is-open"), false);
assert.equal(episodeModeRuntime.document.body.classList.contains("episode-drawer-open"), false);
assert.equal(episodeModeDrawer.inert, false);
episodeModeRuntime.syncEpisodeDrawerMode();
assert.equal(episodeModeFocusCount, 1, "a closed episode drawer must not steal focus during resize");
episodeModeRuntime.mobileQuery.matches = true;
episodeModeRuntime.syncEpisodeDrawerMode();
assert.equal(episodeModeDrawer.inert, true);
episodeModeRuntime.mobileQuery.matches = false;
episodeModeRuntime.syncEpisodeDrawerMode();
episodeModeRuntime.document.activeElement = episodeModeDrawer;
episodeModeRuntime.mobileQuery.matches = true;
episodeModeRuntime.syncEpisodeDrawerMode();
assert.equal(episodeModeFocusCount, 2, "desktop episode focus must return to the mobile episode trigger");
const episodeModeOpenFrames = [];
episodeModeRuntime.window = { requestAnimationFrame: (callback) => episodeModeOpenFrames.push(callback) };
episodeModeRuntime.closeButton = motionNode();
episodeModeRuntime.setNavOpen = () => {};
episodeModeRuntime.openEpisodeDrawer({ preventDefault() {} });
episodeModeRuntime.mobileQuery.matches = false;
episodeModeRuntime.syncEpisodeDrawerMode();
episodeModeOpenFrames.forEach((callback) => callback());
assert.notEqual(episodeModeRuntime.closeButton.focused, true, "a pending episode-open frame must not steal restored desktop focus");

const themeOptions = ["blue-pink-purple", "poster-magazine"].map((theme) => {
  const option = motionNode({ "data-theme-option": theme });
  option.closest = () => null;
  return option;
});
const themeDocument = Object.assign(motionNode(), { documentElement: motionNode(), body: motionNode() });
themeDocument.querySelectorAll = (selector) => selector === "[data-theme-option]" ? themeOptions : [];
const themeStyles = new Map(themeOptions.map((option) => [option.getAttribute("data-theme-option"), motionDeferred()]));
const nativeThemeTransitions = [];
themeDocument.startViewTransition = (update) => {
  const updateDone = motionDeferred();
  const finished = motionDeferred();
  const transition = {
    ready: Promise.resolve(), updateCallbackDone: updateDone.promise, finished: finished.promise,
    update() { update(); updateDone.resolve(); },
    finish: finished.resolve,
    skipTransition() { this.skipped = true; finished.resolve(); },
  };
  nativeThemeTransitions.push(transition);
  return transition;
};
const persistedTheme = new Map();
let themeReducedMotion = false;
const themeRuntime = {
  document: themeDocument,
  window: { ...motionTimers(), scrollY: 0, requestAnimationFrame: (callback) => callback(), localStorage: { setItem: (key, value) => persistedTheme.set(key, value), removeItem: (key) => persistedTheme.delete(key) } },
  themeSelectionSequence: 0, themeApplySequence: 0, activeThemeTransition: null, themeTransitionTimer: null, themeSwitcherDocumentReady: false, themeStorageKey: "pingfang_theme",
  normalizeTheme: (theme) => theme || "",
  themeFromOption: (option) => option.getAttribute("data-theme-option"),
  getStoredTheme: () => "",
  ensureThemeStyles: (theme) => themeStyles.get(theme)?.promise || Promise.resolve(),
  prefersReducedMotion: () => themeReducedMotion,
  resetPixelThemeParticles() {}, launchPixelThemeParticles() {}, syncDunhuangCaisson() {}, queueLiquidCinema() {}, closeThemeSwitchers() {},
};
new Script(
  appJs.slice(appJs.indexOf("  function syncThemeControls("), appJs.indexOf("  function resetPixelThemeParticles("))
  + appJs.slice(appJs.indexOf("  function applyTheme("), appJs.indexOf("  function setThemeSwitcherOpen("))
  + appJs.slice(appJs.indexOf("  function initThemeSwitchers("), appJs.indexOf("\n  if (toggle && drawer)", appJs.indexOf("  function initThemeSwitchers("))),
).runInNewContext(themeRuntime);
themeRuntime.initThemeSwitchers(themeDocument);
themeOptions[0].dispatch("click");
themeOptions[1].dispatch("click");
themeStyles.get("poster-magazine").resolve();
await settleMotionTasks();
themeStyles.get("blue-pink-purple").resolve();
await settleMotionTasks();
assert.equal(nativeThemeTransitions.length, 1, "a stale stylesheet load must not initiate a theme transition");
themeOptions[0].dispatch("click");
await settleMotionTasks();
assert.equal(nativeThemeTransitions[0].skipped, true);
nativeThemeTransitions[0].update();
assert.equal(themeDocument.documentElement.getAttribute("data-theme"), null, "a skipped transition must not commit an old theme intent");
nativeThemeTransitions[1].update();
nativeThemeTransitions[1].finish();
await settleMotionTasks();
assert.equal(themeDocument.documentElement.getAttribute("data-theme"), "blue-pink-purple");
assert.equal(persistedTheme.get("pingfang_theme"), "blue-pink-purple");
assert.equal(themeOptions[0].getAttribute("aria-pressed"), "true");
themeReducedMotion = true;
themeOptions[1].dispatch("click");
await settleMotionTasks();
assert.equal(nativeThemeTransitions.length, 2, "reduced motion must not start a native view transition");
assert.equal(themeDocument.documentElement.getAttribute("data-theme"), "poster-magazine");
assert.equal(themeDocument.documentElement.classList.contains("theme-transitioning"), false);
themeReducedMotion = false;
themeRuntime.window.scrollY = 150;
themeOptions[0].dispatch("click");
await settleMotionTasks();
assert.equal(nativeThemeTransitions.length, 2, "scrolling must keep the live content below the sticky header while switching themes");
assert.equal(themeDocument.documentElement.getAttribute("data-theme"), "blue-pink-purple");
assert.equal(themeDocument.documentElement.classList.contains("theme-transitioning"), true);
themeRuntime.window.finish();

themeRuntime.window.scrollY = 0;
themeDocument.body.classList.add("mobile-nav-open");
themeOptions[1].dispatch("click");
await settleMotionTasks();
assert.equal(nativeThemeTransitions.length, 2, "an open mobile drawer must stay above the live content while switching themes");
assert.equal(themeDocument.documentElement.getAttribute("data-theme"), "poster-magazine");
themeRuntime.window.finish();
themeDocument.body.classList.remove("mobile-nav-open");

delete themeDocument.startViewTransition;
themeOptions[0].dispatch("click");
await settleMotionTasks();
assert.equal(themeDocument.documentElement.getAttribute("data-theme"), "blue-pink-purple", "unsupported native transitions must still apply themes");
themeRuntime.window.finish();
assert.equal(themeDocument.documentElement.classList.contains("theme-transitioning"), false, "fallback theme motion must clean up after completion");

let filterNow = 0;
let filterStorageDisabled = false;
const filterCache = new Map();
const filterRequests = [];
const filterResponses = [];
const filterPayload = { code: 1, data: { filters_scope: "global", filters: { area: [{ value: "美国", query: "美国,USA" }, { value: "英国" }] }, params: { type_id: "47", area: "USA" } } };
const filterFetch = (url) => {
  filterRequests.push(url);
  return filterResponses.shift() || Promise.resolve({ ok: true, json: async () => filterPayload });
};
const filterRuntime = {
  URL, Date: { now: () => filterNow }, fetch: filterFetch, document: { createElement: () => motionNode() },
  window: { URL, fetch: filterFetch, location: { origin: "https://example.test" }, sessionStorage: {
    getItem(key) { if (filterStorageDisabled) throw new Error("storage disabled"); return filterCache.get(key) || null; },
    setItem(key, value) { if (filterStorageDisabled) throw new Error("storage disabled"); filterCache.set(key, value); },
  } },
};
new Script(appJs.slice(appJs.indexOf("  var dynamicVodFilterRequests = {};"), appJs.indexOf("  function responsiveDialogFocusableElements("))).runInNewContext(filterRuntime);
function filterPanel(type, year, area, endpoint = "/filters?site=one#ignored") {
  const panel = motionNode({ "data-filter-endpoint": endpoint, "data-filter-type-id": type, "data-current-year": year, "data-current-area": area });
  const row = motionNode({ "data-filter-kind": "area", "data-filter-href-template": `/show?type=${type}&year=${year}&area=__PINGFANG_FILTER_VALUE__` });
  panel.links = [];
  row.querySelector = () => ({ appendChild(link) { if (!panel.links.includes(link)) panel.links.push(link); } });
  row.querySelectorAll = () => panel.links;
  panel.querySelectorAll = () => [row];
  return panel;
}
const firstFilterPanel = filterPanel("47", "2026", "USA");
const duplicateFilterPanel = filterPanel("47", "2026", "USA");
const nextFilterPanel = filterPanel("42", "2025", "英国");
for (const panel of [firstFilterPanel, duplicateFilterPanel]) {
  for (const [kind, value] of Object.entries({ lang: "英语", class: "悬疑", letter: "Y" })) panel.setAttribute(`data-current-${kind}`, value);
}
const filterUrl = filterRuntime.dynamicFilterRequestUrl(firstFilterPanel);
const globalFilterUrl = filterRuntime.dynamicFilterRequestUrl(firstFilterPanel, true);
assert.deepEqual(Object.fromEntries(new URL(filterUrl).searchParams), { site: "one", limit: "1000", type_id: "47", area: "USA", year: "2026", lang: "英语", class: "悬疑", letter: "Y" }, "requests must preserve all current parameters for older services");
assert.notEqual(filterUrl, filterRuntime.dynamicFilterRequestUrl(nextFilterPanel));
assert.equal(globalFilterUrl, filterRuntime.dynamicFilterRequestUrl(nextFilterPanel, true), "only an explicitly global response may share a key across categories");
assert.equal(globalFilterUrl, "https://example.test/filters?site=one&limit=1000");
const pendingFilters = motionDeferred();
filterResponses.push(pendingFilters.promise);
for (const panel of [firstFilterPanel, duplicateFilterPanel]) filterRuntime.initDynamicVodFilters({ querySelectorAll: () => [panel] });
assert.equal(filterRequests.length, 1, "concurrent filter panels must share the pending request");
pendingFilters.resolve({ ok: true, json: async () => filterPayload });
await settleMotionTasks();
const cachedFilterPanel = filterPanel("42", "2025", "英国");
filterRuntime.initDynamicVodFilters({ querySelectorAll: () => [cachedFilterPanel] });
await settleMotionTasks();
assert.equal(filterRequests.length, 1, "an explicitly global response must avoid a fetch on the next category");
assert.deepEqual(firstFilterPanel.links.map((link) => link.classList.contains("is-active")), [true, false]);
assert.deepEqual(cachedFilterPanel.links.map((link) => link.classList.contains("is-active")), [false, true]);
assert.ok(cachedFilterPanel.links.every((link) => link.getAttribute("href").startsWith("/show?type=42&year=2025&area=")), "cached options must use the current page's links");
const storedFilters = JSON.parse([...filterCache.values()][0]);
assert.deepEqual(storedFilters, { expires: 120000, filters: filterPayload.data.filters }, "only reusable options may be cached, never the originating params");
filterNow = 119999;
await filterRuntime.loadDynamicVodFilterOptions(filterUrl, globalFilterUrl);
assert.equal(filterRequests.length, 1);
filterNow = 120000;
await filterRuntime.loadDynamicVodFilterOptions(filterUrl, globalFilterUrl);
assert.equal(filterRequests.length, 2, "expired options must be fetched again at 120 seconds");
const legacyEmptyPanel = filterPanel("", "", "", "/legacy-filters");
filterResponses.push(Promise.resolve({ ok: true, json: async () => ({ code: 1, data: { filters: { area: ["日本"] } } }) }));
filterRuntime.initDynamicVodFilters({ querySelectorAll: () => [legacyEmptyPanel] });
await settleMotionTasks();
const legacyPanels = [filterPanel("47", "2026", "USA", "/legacy-filters"), filterPanel("42", "2025", "英国", "/legacy-filters")];
const beforeLegacyRequests = filterRequests.length;
for (const [index, panel] of legacyPanels.entries()) {
  filterResponses.push(Promise.resolve({ ok: true, json: async () => ({ code: 1, data: { filters: { area: [index === 0 ? "美国" : "英国"] } } }) }));
  filterRuntime.initDynamicVodFilters({ querySelectorAll: () => [panel] });
}
assert.equal(filterRequests.length, beforeLegacyRequests + 2, "legacy requests with different parameters must not merge while pending");
await settleMotionTasks();
assert.deepEqual(legacyPanels.map((panel) => panel.links.map((link) => link.getAttribute("data-filter-value"))), [["美国"], ["英国"]], "legacy category-specific options must not leak into another category");
await filterRuntime.loadDynamicVodFilterOptions(filterRuntime.dynamicFilterRequestUrl(legacyPanels[0]), filterRuntime.dynamicFilterRequestUrl(legacyPanels[0], true));
assert.equal(filterRequests.length, beforeLegacyRequests + 2, "legacy responses may cache the exact request parameters");
assert.equal(filterCache.has(`pingfang_vod_filters_v2:global:${filterRuntime.dynamicFilterRequestUrl(legacyEmptyPanel, true)}`), false, "even an empty-category legacy response must stay out of the global cache");
for (const [index, failedResponse] of [() => Promise.reject(new Error("offline")), () => Promise.resolve({ ok: false })].entries()) {
  const endpoint = `${filterUrl}&failure=${index}`;
  const before = filterRequests.length;
  const previousCacheSize = filterCache.size;
  filterResponses.push(failedResponse());
  assert.equal(await filterRuntime.loadDynamicVodFilterOptions(endpoint), null);
  assert.equal(filterCache.size, previousCacheSize, "failed requests must not poison either cache namespace");
  assert.ok(await filterRuntime.loadDynamicVodFilterOptions(endpoint));
  assert.equal(filterRequests.length, before + 2, "failed pending requests must be retryable");
}
const otherFilterUrl = "https://example.test/other-filters?limit=1000";
const beforeOtherEndpoint = filterRequests.length;
await filterRuntime.loadDynamicVodFilterOptions(otherFilterUrl);
assert.equal(filterRequests.length, beforeOtherEndpoint + 1, "different endpoints must keep independent caches");
filterCache.set(`pingfang_vod_filters_v2:global:${otherFilterUrl}`, "{broken");
assert.ok(await filterRuntime.loadDynamicVodFilterOptions(otherFilterUrl), "corrupt session data must fall back to fetch");
assert.equal(filterRequests.length, beforeOtherEndpoint + 2);
filterStorageDisabled = true;
const beforeDisabledStorage = filterRequests.length;
assert.ok(await filterRuntime.loadDynamicVodFilterOptions(otherFilterUrl));
assert.ok(await filterRuntime.loadDynamicVodFilterOptions(otherFilterUrl));
assert.equal(filterRequests.length, beforeDisabledStorage + 2, "disabled storage must leave normal fetch and retry available");
assert.match(appJs, /new window\.Image\(\)/);
assert.match(appJs, /image\s*\.decode\(\)/);
assert.match(appJs, /function scheduleHeroBackgroundPreload/);
assert.match(appJs, /requestIdleCallback/);
assert.match(appJs, /image\.addEventListener\("error", failed/);
assert.match(appJs, /has-missing-background/);
assert.match(appJs, /function initMediaFallbacks\(root\)/);
assert.match(appJs, /image\.hidden = true/);
assert.match(appJs, /PingFangVideo\.initMediaFallbacks/);
assert.match(appJs, /mediaFallbackReady/);
const mediaFallbackRuntime = {};
new Script(
  appJs.slice(appJs.indexOf("  function scopedElements("), appJs.indexOf("  function clampNumber("))
  + appJs.slice(appJs.indexOf("  function markMissingImage("), appJs.indexOf("  function ensureHeroSlideBackground(")),
).runInNewContext(mediaFallbackRuntime);
const continuePosterImages = [[false, 0], [true, 0], [true, 96]].map(([complete, naturalWidth]) => {
  const image = motionNode();
  image.complete = complete;
  image.naturalWidth = naturalWidth;
  image.parentElement = motionNode({ class: "home-continue-poster" });
  image.listenerCount = 0;
  const addEventListener = image.addEventListener;
  image.addEventListener = (...args) => { image.listenerCount += 1; addEventListener(...args); };
  return image;
});
const continuePosterScope = {
  querySelectorAll(selector) {
    return selector.split(",").some((part) => part.trim() === ".home-continue-poster img") ? continuePosterImages : [];
  },
};
mediaFallbackRuntime.initMediaFallbacks(continuePosterScope);
assert.equal(continuePosterImages[0].hidden, false, "a pending poster must stay visible until it fails");
assert.equal(continuePosterImages[1].hidden, true, "a poster that failed before initialization must be hidden");
continuePosterImages[0].dispatch("error");
for (const image of continuePosterImages.slice(0, 2)) {
  assert.equal(image.hidden, true, "failed continue-watching posters must not show a broken-image icon");
  assert.equal(image.dataset.mediaFallbackState, "missing");
  assert.equal(image.parentElement.classList.contains("is-image-missing"), true);
}
assert.equal(continuePosterImages[2].hidden, false, "healthy posters must remain visible");
assert.equal(continuePosterImages[2].parentElement.classList.contains("is-image-missing"), false);
mediaFallbackRuntime.initMediaFallbacks(continuePosterScope);
assert.deepEqual(continuePosterImages.map((image) => image.listenerCount), [1, 1, 1], "reinitialization must not duplicate error listeners");
const shelfPosterImages = [[false, 0], [false, 0], [true, 0], [true, 270]].map(([complete, naturalWidth]) => {
  const image = motionNode();
  image.complete = complete;
  image.naturalWidth = naturalWidth;
  image.parentElement = motionNode({ class: "home-shelf-poster" });
  return image;
});
const shelfPosterScope = { querySelectorAll: () => shelfPosterImages };
mediaFallbackRuntime.initMediaFallbacks(shelfPosterScope);
for (const image of shelfPosterImages.slice(0, 2)) {
  assert.equal(image.parentElement.classList.contains("is-image-loading"), true, "pending latest posters must have a loading placeholder");
  assert.equal(image.hidden, false, "a loading placeholder must not hide or cancel the pending lazy image");
}
assert.equal(shelfPosterImages[2].hidden, true);
assert.equal(shelfPosterImages[2].parentElement.classList.contains("is-image-loading"), false);
assert.equal(shelfPosterImages[3].hidden, false);
assert.equal(shelfPosterImages[3].parentElement.classList.contains("is-image-loading"), false, "cached healthy posters must never show loading state");
shelfPosterImages[1].dispatch("error");
assert.equal(shelfPosterImages[1].hidden, true);
assert.equal(shelfPosterImages[1].parentElement.classList.contains("is-image-loading"), false, "an error must end the loading state");
assert.equal(shelfPosterImages[1].parentElement.classList.contains("is-image-missing"), true);
for (const image of shelfPosterImages.slice(0, 3)) {
  image.complete = true;
  image.naturalWidth = 270;
  image.dispatch("load");
  assert.equal(image.hidden, false, "late successful posters must become visible");
  assert.equal(image.parentElement.classList.contains("is-image-loading"), false);
  assert.equal(image.parentElement.classList.contains("is-image-missing"), false);
  assert.notEqual(image.dataset.mediaFallbackState, "missing");
}
assert.match(style, /\.home-shelf-poster\.is-image-loading,[\s\S]*?background:\s*radial-gradient/);
assert.match(extractCssRule(style, ".home-shelf-poster.is-image-loading::before"), /content: "海报加载中"/);
assert.match(extractCssRule(style, ".home-shelf-poster.is-image-loading::before"), /pointer-events: none/);
const continueRenderRuntime = { URL, window: { location: { href: "https://example.test/" } }, initMediaFallbacks: (section) => { section.fallbackInitialized = true; } };
new Script(
  appJs.slice(appJs.indexOf("  function safeContinueResource("), appJs.indexOf("  function initHomeContinueWatching("))
  + appJs.slice(appJs.indexOf("  function escapeHtml("), appJs.indexOf('  var timeline = document.querySelector(".history-timeline')),
).runInNewContext(continueRenderRuntime);
const continueRenderList = { innerHTML: "" };
const continueRenderSection = { hidden: true, querySelector: () => continueRenderList };
continueRenderRuntime.renderHomeContinueRecords(continueRenderSection, [
  { id: 1, name: '失效海报 <终章> & "特别版"', pic: "/missing.jpg", url: "/play/1", progress: "第 12 集" },
  { id: 2, name: "正常海报", pic: "/poster.jpg", url: "/play/2" },
  { id: 3, name: "没有海报", pic: "", url: "/play/3" },
]);
assert.equal(continueRenderSection.hidden, false);
assert.equal(continueRenderSection.fallbackInitialized, true, "newly rendered history must receive media fallbacks");
assert.deepEqual([...continueRenderList.innerHTML.matchAll(/href="([^"]+)"/g)].map((match) => match[1]), ["https://example.test/play/1", "https://example.test/play/2", "https://example.test/play/3"]);
assert.match(continueRenderList.innerHTML, /aria-label="继续观看 失效海报 &lt;终章&gt; &amp; &quot;特别版&quot;"/);
assert.match(continueRenderList.innerHTML, /<small>第 12 集<\/small>/);
assert.match(continueRenderList.innerHTML, /<span class="home-continue-poster is-image-missing" aria-hidden="true"><\/span>/);
assert.equal((continueRenderList.innerHTML.match(/<img /g) || []).length, 2, "an empty poster must use the existing placeholder without an image request");
assert.match(style, /\.home-continue-poster\.is-image-missing,[\s\S]*?background:\s*radial-gradient/);
assert.match(readThemeFile("css/ink-wash.css"), /\.home-continue-poster\.is-image-missing[^\{]*\{\s*background: var\(--panel-soft\) url\("\.\.\/images\/ink-wash\/rice-paper\.svg"\) repeat/);
assert.match(style, /\.is-image-missing > img\s*\{[\s\S]*?display: none !important/);
assert.match(preview, /PingFangVideo\?\.initMediaFallbacks\?\.\(app\)/);
assert.match(appJs, /var carouselHasFocus = false/);
assert.match(appJs, /prefersReducedMotion\(\)\s*\|\|\s*carouselHasFocus/);
assert.match(appJs, /carouselHasFocus = event\.target\.matches\(":focus-visible"\)/);
assert.match(appJs, /carousel\.addEventListener\("focusout", function \(event\) \{[\s\S]*carouselHasFocus = false;[\s\S]*start\(\)/);
assert.match(appJs, /carousel\.addEventListener\(\s*"touchstart"/);
assert.match(appJs, /carousel\.addEventListener\(\s*"touchend"/);
assert.match(appJs, /Math\.abs\(deltaX\) > 44/);
assert.match(appJs, /document\.addEventListener\("visibilitychange"/);
assert.match(appJs, /initRandomAvatars/);
assert.match(appJs, /data-avatar-random/);
assert.match(appJs, /data-avatar-name/);
assert.match(appJs, /letter\.textContent = name\.slice\(0, 1\) \|\| "用"/);
assert.match(appJs, /--avatar-bg/);
assert.match(appJs, /fallbackHistoryUrl/);
assert.doesNotMatch(appJs, /javascript:;/);

function renderPreview(query) {
  const code = `
parse_str(${JSON.stringify(query)}, $_GET);
require "server/lib/data.php";
require "server/lib/render.php";
$data = load_data();
echo render_page($data, (string)($_GET["route"] ?? "home"), $_GET);
`;

  return execFileSync("php", ["-r", code], { encoding: "utf8" });
}

const ratingCases = [
  [8, "8.0"], ["8.26", "8.3"], [8.35, "8.4"], [10, "10.0"], [" 8 ", "8.0"], ["8e0", "8.0"], [0.06, "0.1"],
  [0, ""], ["0.0", ""], [0.04, ""], [null, ""], ["", ""], [" ", ""], [-1, ""], [11, ""],
  ["8分", ""], ["0x8", ""], ["Infinity", ""], [true, ""], [false, ""], [[], ""], [{}, ""],
];
const ratingFixture = JSON.parse(readFileSync(path.join(root, "preview/data.json"), "utf8"));
const ratingVideo = { ...ratingFixture.videos[0], title: '当我们在漫长的雨季重逢：最后一个夏天 <终章> & "特别版"', year: String(new Date().getFullYear()), remark: "更新至12集" };
const ratingRuntime = {
  store: { ...ratingFixture, videos: [ratingVideo] },
  app: { innerHTML: "" },
  TextEncoder,
  url: (route, params = {}) => `/preview/index.html?${new URLSearchParams({ route, ...params })}`,
};
new Script(
  preview.slice(preview.indexOf("function escapeHtml("), preview.indexOf("function bannerSlide("))
  + preview.slice(preview.indexOf("function searchClassOptions("), preview.indexOf("function renderPlay(")),
).runInNewContext(ratingRuntime);

const phpRatingResults = JSON.parse(execFileSync("php", ["-r", `
require "server/lib/data.php";
require "server/lib/render.php";
$data = load_data();
$base = json_decode(${JSON.stringify(JSON.stringify(ratingVideo))}, true);
$cases = json_decode(${JSON.stringify(JSON.stringify(ratingCases))}, true);
$results = [];
foreach ($cases as [$value, $expected]) {
    $video = $base;
    $video["score"] = $value;
    $data["videos"] = [$video];
    preg_match('/<a class="rank-item"[\\s\\S]*?<\\/a>/', render_page($data, "home", []), $rank);
    preg_match('/<div class="interaction-panel score-panel[^\"]*"[\\s\\S]*?<\\/div>/', render_page($data, "detail", ["id" => $video["id"]]), $detailScore);
    preg_match('/<a class="list-item"[\\s\\S]*?<\\/a>/', render_page($data, "search", []), $search);
    $results[] = ["card" => render_cards([$video]), "shelf" => render_home_shelf_card($video), "rank" => $rank[0] ?? "", "detail" => $detailScore[0] ?? "", "search" => $search[0] ?? ""];
}
echo json_encode($results, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
`], { encoding: "utf8" }));

for (const [caseIndex, [value, expected]] of ratingCases.entries()) {
  const video = { ...ratingVideo, score: value };
  ratingRuntime.store.videos = [video];
  ratingRuntime.renderDetail(video.id);
  const detailScore = ratingRuntime.app.innerHTML.match(/<div class="interaction-panel score-panel[^"]*"[\s\S]*?<\/div>/)?.[0] || "";
  ratingRuntime.renderSearch("");
  const staticResults = {
    card: ratingRuntime.card(video),
    shelf: ratingRuntime.homeShelfCard(video),
    rank: ratingRuntime.rankItem(video, 0),
    detail: detailScore,
    search: ratingRuntime.app.innerHTML.match(/<a class="list-item"[\s\S]*?<\/a>/)?.[0] || "",
  };
  for (const [surface, results] of [["static", staticResults], ["PHP", phpRatingResults[caseIndex]]]) {
    const context = `${surface} score ${JSON.stringify(value)}`;
    for (const [name, badge] of [["card", "score-badge"], ["shelf", "home-shelf-score score-badge"], ["rank", "rank-score"]]) {
      const scoreText = results[name].match(new RegExp(`<span class="${badge}"[^>]*>([^<]*)<\\/span>`))?.[1] || "";
      assert.equal(scoreText, expected, `${context} on ${name}`);
      assert.equal(results[name].includes(`class="${badge}"`), Boolean(expected), `${context} must omit an unrated badge on ${name}`);
      assert.ok(results[name].includes(`title="${ratingRuntime.escapeHtml(video.title)}"`), `${context} must retain the full title on ${name}`);
    }
    assert.match(results.card, /class="quality-badge">更新至12集<\/em>/, context);
    assert.match(results.shelf, /class="quality-badge">更新至12集<\/em>/, context);
    if (expected) assert.ok(results.shelf.indexOf('class="home-shelf-score score-badge"') < results.shelf.indexOf("</span>"), `${context} score must stay in the poster`);
    assert.match(results.detail, /<span class="interaction-label">评分<\/span>/, context);
    assert.ok(results.detail.includes(`<strong${expected ? "" : ' class="score-unrated"'}>${expected || "暂无评分"}</strong>`) || (!expected && /<strong>暂无评分<\/strong>/.test(results.detail)), `${context} detail score`);
    assert.equal(results.detail.includes("/ 10"), Boolean(expected), `${context} unrated detail must omit the denominator`);
    assert.doesNotMatch(results.detail, /豆瓣|>0\.0</, context);
    assert.equal(results.search.includes(`${expected} 分</span>`), Boolean(expected), `${context} search rating`);
  }
}

for (const value of [undefined, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
  assert.equal(ratingRuntime.formatScore(value), "", "non-finite or missing ratings must not display a score");
}
const missingCardMetadata = { ...ratingVideo, score: null, year: "", remark: " " };
for (const year of ["", null, 0, "0"]) {
  const video = { ...missingCardMetadata, year };
  for (const html of [ratingRuntime.card(video), ratingRuntime.homeShelfCard(video)]) {
    assert.doesNotMatch(html, /quality-badge|score-badge|年份未知| · |<span>0<\/span>/);
    assert.ok(html.includes(ratingVideo.category));
  }
}
const phpMissingCardMetadata = execFileSync("php", ["-r", `
require "server/lib/render.php";
$video = json_decode(${JSON.stringify(JSON.stringify(missingCardMetadata))}, true);
foreach (["", null, 0, "0"] as $year) {
    $video["year"] = $year;
    echo render_cards([$video]) . render_home_shelf_card($video);
}
`], { encoding: "utf8" });
assert.doesNotMatch(phpMissingCardMetadata, /quality-badge|score-badge|年份未知| · |<span>0<\/span>/);
assert.ok(phpMissingCardMetadata.includes(ratingVideo.category));

const heroFallbackCases = JSON.parse(execFileSync("php", ["-r", `
require "server/lib/data.php";
require "server/lib/render.php";
$data = load_data();
$video = $data["videos"][0];
$results = [];
foreach (["", null, $video["backdrop"]] as $backdrop) {
    if ($backdrop === null) unset($video["backdrop"]);
    else $video["backdrop"] = $backdrop;
    $results[] = ["html" => render_hero_carousel($data, [$video]), "image" => $backdrop ?: $video["poster"]];
}
echo json_encode($results, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
`], { encoding: "utf8" }));
for (const [index, { html, image }] of heroFallbackCases.entries()) {
  assert.match(html, new RegExp(`data-banner-layout="${index < 2 ? "poster" : "backdrop"}"`));
  assert.ok(html.includes(`data-banner-bg="${image}"`));
  const firstImage = html.match(/<img class="banner-priority-image"[^>]+>/)?.[0] || "";
  assert.ok(firstImage.includes(`src="${image}"`));
  assert.match(firstImage, /loading="eager"[^>]*fetchpriority="high"[^>]*data-banner-priority-image/);
}

ratingRuntime.store.videos = previewData.videos;
ratingRuntime.renderTopics();
for (const html of [ratingRuntime.app.innerHTML, renderPreview("route=topics")]) {
  assert.match(html, /route=topic(?:&amp;|&)id=1"[\s\S]*回声档案系列[\s\S]*可见 2 部/);
  assert.match(html, /远山计划系列[\s\S]*可见 1 部/);
}
ratingRuntime.renderTopic("1");
for (const html of [ratingRuntime.app.innerHTML, renderPreview("route=topic&id=1")]) {
  assert.deepEqual([...html.matchAll(/class="vod-card" href="[^"]*route=detail(?:&amp;|&)id=(\d+)"/g)].map((match) => match[1]), ["4", "1"]);
  assert.match(html, /route=topics">全部专题/);
}
ratingRuntime.renderDetail("1");
for (const html of [ratingRuntime.app.innerHTML, renderPreview("route=detail&id=1")]) {
  const series = html.match(/同系列影片[\s\S]*?<\/section>/)[0];
  assert.match(series, /route=topic(?:&amp;|&)id=1">回声档案系列/);
  assert.match(series, /午夜档案/);
  assert.doesNotMatch(series, /云端回声/);
}
ratingRuntime.renderDetail("5");
assert.doesNotMatch(ratingRuntime.app.innerHTML + renderPreview("route=detail&id=5"), /同系列影片/);
ratingRuntime.renderTopic("999");
for (const html of [ratingRuntime.app.innerHTML, renderPreview("route=topic&id=999")]) {
  assert.match(html, /可见 0 部[\s\S]*暂无可浏览的影片/);
  assert.doesNotMatch(html, /class="vod-card"/);
}

const videosPreview = renderPreview("route=videos");
const videosPreviewMain = videosPreview.match(/<main>[\s\S]*<\/main>/)?.[0] || "";
assert.match(videosPreview, /<title>影片库 - 平方影视<\/title>/);
assert.match(videosPreview, /<h1>影片库<\/h1>/);
assert.match(videosPreview, /\/index\.php\?route=videos[^"]*sort=hot/);
assert.doesNotMatch(videosPreview, /<title>全部影片 - 平方影视<\/title>/);
assert.doesNotMatch(videosPreview, /<h1>全部影片<\/h1>/);
assert.doesNotMatch(videosPreviewMain, /\/index\.php\?route=category(?:&amp;|")/);
assert.match(videosPreview, /class="wrap page-title filter-page-title page-heading-compact"/);
assert.match(videosPreview, /data-filter-drawer/);
assert.match(videosPreview, /<details class="filter-advanced"><summary>更多筛选<\/summary>/);

const categoryIndexPreview = renderPreview("route=category");
assert.match(categoryIndexPreview, /<title>影片库 - 平方影视<\/title>/);
assert.match(categoryIndexPreview, /<h1>影片库<\/h1>/);
assert.doesNotMatch(categoryIndexPreview, /<title>全部影片 - 平方影视<\/title>/);
assert.doesNotMatch(categoryIndexPreview, /<h1>全部影片<\/h1>/);

const areaFiltered = renderPreview("route=category&area=中国香港");
assert.match(areaFiltered, /午夜档案/);
assert.doesNotMatch(areaFiltered, /云端回声/);

const yearFiltered = renderPreview("route=category&year=2025");
assert.match(yearFiltered, /南城旧事/);
assert.doesNotMatch(yearFiltered, /云端回声/);

const classFiltered = renderPreview("route=category&class=悬疑");
assert.match(classFiltered, /午夜档案/);
assert.doesNotMatch(classFiltered, /远山计划/);

const langFiltered = renderPreview("route=category&lang=粤语");
assert.match(langFiltered, /午夜档案/);
assert.doesNotMatch(langFiltered, /云端回声/);
assert.match(langFiltered, /<details class="filter-advanced" open><summary>更多筛选<\/summary>/);

const letterFiltered = renderPreview("route=category&letter=Y");
assert.match(letterFiltered, /<details class="filter-advanced" open><summary>更多筛选<\/summary>/);
assert.match(letterFiltered, /云端回声/);
assert.match(letterFiltered, /远山计划/);
assert.doesNotMatch(letterFiltered, /暮色航线/);

const letterMFiltered = renderPreview("route=category&letter=M");
assert.match(letterMFiltered, /暮色航线/);
assert.doesNotMatch(letterMFiltered, /云端回声/);

const emptyCategoryPreview = renderPreview("route=category&year=1900");
assert.match(emptyCategoryPreview, /data-empty-container data-empty-item="\.vod-card"/);
assert.match(emptyCategoryPreview, /class="content-empty-state" data-empty-state hidden role="status"/);
assert.match(emptyCategoryPreview, /暂无符合条件的影片/);
assert.doesNotMatch(emptyCategoryPreview, /<div><strong>地区<\/strong>/);

const emptySearchPreview = renderPreview("route=search&wd=不存在的影片关键词");
assert.match(emptySearchPreview, /data-empty-container data-empty-item="\.list-item"/);
assert.match(emptySearchPreview, /没有找到相关影片/);
assert.match(emptySearchPreview, /data-filter-drawer/);

const homePreview = renderPreview("route=home");
const homeShelfImage = homePreview.match(/<span class="home-shelf-poster"><img[^>]+>/)?.[0] || "";
assert.match(homeShelfImage, /\/seed\/pfv\d+\/360\/540/);
assert.doesNotMatch(homeShelfImage, /wide\/1280\/720/);
assert.match(homeShelfImage, /width="300" height="450"/);
assert.match(homePreview, /class="wrap genre-dock" aria-label="频道快捷入口"/);
assert.doesNotMatch(homePreview, /liquid-lens/);
assert.match(homePreview, /data-carousel-autoplay-toggle/);
assert.match(homePreview, /class="banner-priority-image"[^>]*loading="eager"[^>]*fetchpriority="high"[^>]*data-banner-priority-image/);
assert.match(homePreview, /NEW THIS YEAR/);
assert.match(homePreview, /本年最新上线/);
const yearlyHomeContent = homePreview.slice(homePreview.indexOf("data-rank-react-list"), homePreview.indexOf("</main>"));
assert.doesNotMatch(yearlyHomeContent, /南城旧事/);
assert.match(homePreview, /role="tab" aria-selected="true" aria-controls="latest-panel-all" tabindex="0" class="is-active"/);
assert.match(homePreview, /role="tab" aria-selected="false" aria-controls="latest-panel-category-1" tabindex="-1"/);

const playPreview = renderPreview("route=play&id=2&episode=2");
assert.ok(
  playPreview.indexOf('class="player-shell"') < playPreview.indexOf('class="player-toolbar"'),
  "PHP play preview should render the player before controls"
);
assert.match(playPreview, /class="player-shell" role="region" aria-label="视频播放器"/);
assert.match(playPreview, /<video controls preload="metadata" playsinline/);
assert.match(playPreview, /rel="prev">上一集<\/a>/);
assert.match(playPreview, /href="#episodeList" data-episode-drawer-toggle aria-controls="episodeList" aria-expanded="false">选集<\/a>/);
assert.match(playPreview, /rel="next">下一集<\/a>/);
assert.match(playPreview, /id="episodeList" aria-label="选集列表" data-episode-drawer/);
assert.match(playPreview, /data-episode-drawer-close/);
assert.match(playPreview, /class="is-active" aria-current="page"[^>]*>第2集<\/a>/);

const firstEpisodePreview = renderPreview("route=play&id=2&episode=1");
assert.doesNotMatch(firstEpisodePreview, /rel="prev">上一集<\/a>/);
assert.match(firstEpisodePreview, /rel="next">下一集<\/a>/);

const lastEpisodePreview = renderPreview("route=play&id=2&episode=3");
assert.match(lastEpisodePreview, /rel="prev">上一集<\/a>/);
assert.doesNotMatch(lastEpisodePreview, /rel="next">下一集<\/a>/);

const trialPreview = renderPreview("route=player&id=2&episode=2");
assert.ok(
  trialPreview.indexOf('class="player-shell"') < trialPreview.indexOf('class="player-toolbar"'),
  "PHP trial preview should render the player before controls"
);
assert.match(trialPreview, /class="player-shell" role="region" aria-label="试看播放器"/);
assert.match(trialPreview, />完整播放<\/a>/);
assert.doesNotMatch(trialPreview, /id="episodeList"/);


// Every render surface must restore the same theme before its styles are painted.
for (const [surface, markup, bootstrapSource] of [
  ["production", head, include],
  ["static preview", preview, preview],
  ["PHP preview", phpLayoutMarkup, phpRender],
]) {
  assert.equal((markup.match(/data-theme-option="ink-wash"/g) || []).length, 2, `${surface} must offer ink wash on desktop and mobile`);
  const bootstrap = bootstrapSource.match(/<script>\s*([\s\S]*?)<\/script>/)?.[1];
  assert.ok(bootstrap, `${surface} must include theme initialization`);
  for (const storedTheme of ["ink-wash", "pixel-frog", "blue-pink-purple", "immersive-dark", null, "unknown-theme"]) {
    let appliedTheme = null;
    const activatedStyles = [];
    new Script(bootstrap).runInNewContext({
      window: { localStorage: { getItem: () => storedTheme }, location: { search: "?route=home" } },
      URLSearchParams,
      document: {
        querySelector: (selector) => ({
          getAttribute: () => "theme.css",
          setAttribute: (name) => { if (name === "href") activatedStyles.push(selector); },
        }),
        documentElement: {
          setAttribute: (name, value) => { if (name === "data-theme") appliedTheme = value; },
          removeAttribute: () => { appliedTheme = null; },
        },
      },
    });
    assert.equal(appliedTheme, storedTheme === "unknown-theme" ? null : storedTheme, `${surface} should restore ${storedTheme}`);
    assert.deepEqual(activatedStyles, storedTheme === "ink-wash" ? ["[data-ink-theme-stylesheet]"] :
      storedTheme === "blue-pink-purple" ? ["[data-theme-foundation-stylesheet]", "[data-theme-stylesheet]"] :
      storedTheme === "pixel-frog" || storedTheme === "immersive-dark" ? ["[data-theme-stylesheet]"] : [], `${surface} should load only the selected theme styles`);
  }
  assert.doesNotThrow(() => new Script(bootstrap).runInNewContext({
    window: { localStorage: { getItem: () => { throw new Error("Storage unavailable"); } } },
  }), `${surface} should tolerate unavailable local storage`);
}
