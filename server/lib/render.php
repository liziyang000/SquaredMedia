<?php
declare(strict_types=1);

function e(mixed $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function format_score(mixed $value): string
{
    if (!is_numeric($value)) {
        return '';
    }

    $score = (float) $value;
    if (!is_finite($score) || $score <= 0 || $score > 10) {
        return '';
    }

    $formatted = number_format($score, 1, '.', '');
    return (float) $formatted > 0 ? $formatted : '';
}

function path_for(string $route, array $params = []): string
{
    $query = http_build_query(['route' => $route] + $params);
    return '/index.php?' . $query;
}

function render_layout(array $data, string $title, string $content, bool $loadGameStyles = false): string
{
    $themeOptions = file_get_contents(dirname(__DIR__, 2) . '/template/pingfangvideo/html/public/theme_options.html');
    $nav = '<a href="' . e(path_for('home')) . '" data-nav-section="home">首页</a>';
    $nav .= '<a href="' . e(path_for('categories')) . '" data-nav-section="videos">视频</a>';
    $nav .= '<a href="' . e(path_for('topics')) . '" data-nav-section="topics">专题</a>';
    $nav .= '<a href="' . e(path_for('games')) . '" data-nav-section="games">游戏</a>';
    $drawerCategories = implode('', array_map(
        static fn (string $category): string => '<a href="' . e(path_for('category', ['name' => $category])) . '">' . e($category) . '</a>',
        array_slice($data['categories'], 0, 12),
    ));
    $gameStylesheet = $loadGameStyles ? '  <link rel="stylesheet" href="/template/pingfangvideo/css/games.css">' . "\n" : '';

    return '<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#070913">
  <title>' . e($title) . ' - ' . e($data['siteName']) . '</title>
  <link rel="icon" href="/template/pingfangvideo/images/brand/favicon.ico">
  <link rel="icon" type="image/png" sizes="64x64" href="/template/pingfangvideo/images/brand/favicon.png">
  <link rel="stylesheet" href="/template/pingfangvideo/css/base.css">
  <link data-theme-foundation-stylesheet data-href="/template/pingfangvideo/css/themes-foundation.css">
  <link rel="stylesheet" href="/template/pingfangvideo/css/style.css">
  <link data-theme-stylesheet data-href="/template/pingfangvideo/css/themes.css">
' . $gameStylesheet . '  <link rel="stylesheet" href="/template/pingfangvideo/css/responsive.css">
  <link rel="stylesheet" href="/template/pingfangvideo/css/liquid-cinema.css">
' . $gameStylesheet . '  <link data-ink-theme-stylesheet data-href="/template/pingfangvideo/css/ink-wash.css">
  <script>
  (function(){
    try {
      var theme = window.localStorage.getItem("pingfang_theme");
      var validTheme = theme === "blue-pink-purple" || theme === "poster-magazine" || theme === "dunhuang-caisson" || theme === "digital-particles" || theme === "pixel-frog" || theme === "ink-wash" || theme === "immersive-dark";
      var foundationTheme = theme === "blue-pink-purple" || theme === "poster-magazine";
      var activate = function(selector) {
        var stylesheet = document.querySelector(selector);
        if (!stylesheet) return;
        stylesheet.setAttribute("rel", "stylesheet");
        stylesheet.setAttribute("href", stylesheet.getAttribute("data-href"));
      };
      if (validTheme) {
        document.documentElement.setAttribute("data-theme", theme);
        if (foundationTheme) activate("[data-theme-foundation-stylesheet]");
        activate(theme === "ink-wash" ? "[data-ink-theme-stylesheet]" : "[data-theme-stylesheet]");
      } else {
        document.documentElement.removeAttribute("data-theme");
      }
    } catch (error) {}
  })();
  </script>
</head>
<body>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="' . e(path_for('home')) . '" aria-label="' . e($data['siteName']) . '"><span class="brand-emblem" aria-hidden="true"></span><span class="brand-wordmark"><strong>' . e($data['siteName']) . '</strong><small>STREAMING EDITION</small></span></a>
    <button class="mobile-search-toggle" type="button" data-mobile-search-open aria-label="打开站内搜索" aria-expanded="false" aria-controls="mobileDrawer"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="m16 16 4.5 4.5"></path></svg></button>
    <button class="nav-toggle" type="button" aria-label="展开导航" aria-expanded="false" aria-controls="mobileDrawer"><span></span><span></span><span></span></button>
    <nav class="site-nav" aria-label="主导航">' . $nav . '</nav>
    <div class="header-search-wrap">
      <form class="header-search" method="get" action="/index.php">
        <input type="hidden" name="route" value="search">
        <label class="sr-only" for="previewGlobalSearch">站内搜索</label>
        <input id="previewGlobalSearch" type="search" name="wd" placeholder="搜索影片、演员或导演…" autocomplete="off">
        <button type="submit">搜索</button>
      </form>
    </div>
    <div class="theme-switcher" data-theme-switcher>
      <button class="theme-switcher-trigger" type="button" data-theme-switcher-trigger aria-expanded="false" aria-controls="themeSwitcherMenu">主题</button>
      <div class="theme-switcher-menu" id="themeSwitcherMenu" data-theme-switcher-menu hidden>
        <div data-theme-switcher-options>' . $themeOptions . '</div>
      </div>
    </div>
    <a class="history-link" href="' . e(path_for('history')) . '">观看记录</a>
  </div>
</header>
<div class="mobile-drawer-backdrop" data-mobile-nav-close hidden></div>
<aside class="mobile-drawer" id="mobileDrawer" role="dialog" aria-modal="true" aria-labelledby="mobileDrawerTitle" aria-hidden="true" inert>
  <div class="mobile-drawer-head"><strong id="mobileDrawerTitle">分类导航</strong><button class="mobile-drawer-close" type="button" data-mobile-nav-close aria-label="关闭菜单">×</button></div>
  <form class="mobile-drawer-search" method="get" action="/index.php" role="search">
    <input type="hidden" name="route" value="search">
    <label class="sr-only" for="phpMobileSearch">站内搜索</label>
    <input id="phpMobileSearch" type="search" name="wd" placeholder="搜索影片、演员或导演…" autocomplete="off">
    <button type="submit">搜索</button>
  </form>
  <nav class="mobile-drawer-links" aria-label="移动端快捷导航">
    <a href="' . e(path_for('home')) . '" data-nav-section="home">首页</a>
    <a href="' . e(path_for('categories')) . '" data-nav-section="videos">视频</a>
    <a href="' . e(path_for('topics')) . '" data-nav-section="topics">专题</a>
    <a href="' . e(path_for('games')) . '" data-nav-section="games">游戏</a>
  </nav>
  <div class="mobile-drawer-section mobile-drawer-account"><span>账号</span><div class="mobile-drawer-user"><a class="mobile-drawer-login" href="' . e(path_for('login')) . '">登录</a></div></div>
  <div class="mobile-drawer-section mobile-theme-section" data-theme-switcher-mobile>
    <span>主题</span>
    <div class="theme-option-grid">
      ' . $themeOptions . '
    </div>
  </div>
  <div class="mobile-drawer-section"><span>影片分类</span><div class="mobile-drawer-cats">' . $drawerCategories . '</div></div>
</aside>
<main id="mainContent" tabindex="-1">' . $content . '</main>
<script defer src="/template/pingfangvideo/js/app.js" data-pixel-confetti-src="/template/pingfangvideo/js/canvas-confetti.min.js?v=1.9.4" data-dunhuang-two-src="/template/pingfangvideo/js/two.min.js?v=0.8.24" data-liquid-cinema-src="/template/pingfangvideo/js/liquid-cinema.min.js"></script>
</body>
</html>';
}

function render_cards(array $videos): string
{
    return implode('', array_map(static function (array $video): string {
        $score = format_score($video['score'] ?? null);
        $remark = trim((string) ($video['remark'] ?? ''));
        $year = trim((string) ($video['year'] ?? ''));
        $meta = array_filter([$year !== '0' ? $year : '', $video['category'] ?? ''], static fn ($value): bool => trim((string) $value) !== '');
        return '<a class="vod-card" href="' . e(path_for('detail', ['id' => $video['id']])) . '" title="' . e($video['title']) . '">
  <span class="poster"><img src="' . e($video['poster']) . '" alt="' . e($video['title']) . '" loading="lazy" decoding="async" width="300" height="450" sizes="(max-width: 560px) 46vw, (max-width: 920px) 30vw, 180px">' . ($remark !== '' ? '<em class="quality-badge">' . e($remark) . '</em>' : '') . ($score !== '' ? '<span class="score-badge">' . $score . '</span>' : '') . '</span>
  <strong>' . e($video['title']) . '</strong>
  <span class="card-meta">' . implode('', array_map(static fn ($value): string => '<span>' . e($value) . '</span>', $meta)) . '</span>
</a>';
    }, $videos));
}

function render_home_shelf_card(array $video, bool $featured = false): string
{
    $image = $featured ? ($video['backdrop'] ?? $video['poster']) : $video['poster'];
    $cardClass = $featured ? 'home-shelf-card is-featured' : 'home-shelf-card';
    $remark = trim((string) ($video['remark'] ?? ''));
    $score = format_score($video['score'] ?? null);
    $year = trim((string) ($video['year'] ?? ''));
    $meta = implode(' · ', array_filter([$year !== '0' ? $year : '', $video['category'] ?? ''], static fn ($value): bool => trim((string) $value) !== ''));

    return '<a class="' . e($cardClass) . '" href="' . e(path_for('detail', ['id' => $video['id']])) . '" title="' . e($video['title']) . '">
  <span class="home-shelf-poster"><img src="' . e($image) . '" alt="' . e($video['title']) . '" loading="lazy" decoding="async" width="300" height="450" sizes="(max-width: 760px) 50vw, (max-width: 1020px) 33vw, 180px">' . ($remark !== '' ? '<em class="quality-badge">' . e($remark) . '</em>' : '') . ($score !== '' ? '<span class="home-shelf-score score-badge">' . $score . '</span>' : '') . '</span>
  <span class="home-shelf-body"><strong>' . e($video['title']) . '</strong><small>' . e($meta) . '</small></span>
</a>';
}

function render_home_latest_panel(string $tabKey, array $videos, bool $isActive = false): string
{
    $cards = implode('', array_map(
        static fn (array $video): string => render_home_shelf_card($video),
        $videos,
    ));
    $hidden = $isActive ? '' : ' hidden';
    $aria = $isActive ? 'false' : 'true';
    $emptyHidden = $videos === [] ? '' : ' hidden';

    return '<div class="home-shelf-rail" data-home-tab="' . e($tabKey) . '" id="latest-panel-' . e($tabKey) . '" role="tabpanel" aria-hidden="' . $aria . '"' . $hidden . ' data-home-empty-container data-empty-item=".home-shelf-card">' . $cards
        . '<div class="home-empty-state" data-home-empty-state' . $emptyHidden . ' role="status"><strong>本年度暂无新上线内容</strong><span>' . ($tabKey === 'all' ? '有新影片上线后会显示在这里。' : '此频道有新内容后会显示在这里。') . '</span><a href="' . e(path_for('category')) . '">浏览全部影片</a></div></div>';
}

function render_pagination(string $route, array $params, int $currentPage, int $totalPages): string
{
    if ($totalPages <= 1) {
        return '';
    }

    $page = min(max($currentPage, 1), $totalPages);
    $prev = max($page - 1, 1);
    $next = min($page + 1, $totalPages);

    return '<nav class="paging" aria-label="分页">'
        . '<a href="' . e(path_for($route, $params + ['page' => 1])) . '" class="page-link">首页</a>'
        . '<a href="' . e(path_for($route, $params + ['page' => $prev])) . '" class="page-link">上一页</a>'
        . '<span class="page-state">' . $page . ' / ' . $totalPages . '</span>'
        . '<a href="' . e(path_for($route, $params + ['page' => $next])) . '" class="page-link">下一页</a>'
        . '<a href="' . e(path_for($route, $params + ['page' => $totalPages])) . '" class="page-link">尾页</a>'
        . '<form class="page-jump" data-page-jump data-page-template="' . e(path_for($route, $params + ['page' => '__PAGE__'])) . '">'
        . '<input class="page-jump-input" type="number" min="1" max="' . $totalPages . '" value="' . $page . '" aria-label="跳转页码">'
        . '<button class="page-jump-submit" type="submit">跳转</button>'
        . '</form>'
        . '</nav>';
}

function render_hero_carousel(array $data, array $videos): string
{
    $banners = array_slice($videos, 0, 5);
    $slides = '';

    foreach ($banners as $index => $video) {
        $active = $index === 0 ? ' is-active' : '';
        $backdrop = !empty($video['backdrop']) ? $video['backdrop'] : $video['poster'];
        $duration = $video['duration'] ?? '时长待定';
        $version = trim((string) ($video['version'] ?? '')) ?: trim((string) ($video['remark'] ?? ''));
        $priorityImage = $index === 0
            ? '<img class="banner-priority-image" src="' . e($backdrop) . '" alt="" aria-hidden="true" width="1920" height="1080" loading="eager" decoding="async" fetchpriority="high" data-banner-priority-image>'
            : '';
        $priorityClass = $index === 0 ? ' has-priority-image' : '';
        $layout = !empty($video['backdrop']) ? 'backdrop' : 'poster';
        $slides .= '<article class="hero-slide' . $active . $priorityClass . '" data-carousel-slide data-banner-layout="' . $layout . '" data-banner-bg="' . e($backdrop) . '">
  <span class="banner-bg">' . $priorityImage . '</span>
  <span class="banner-content">
    <span class="banner-copy">
      <em class="eyebrow">热播推荐</em>
      <strong>' . e($video['title']) . '</strong>
      <span class="banner-meta"><i>' . e($video['year']) . '</i><i>' . e($video['class'] ?? $video['category']) . '</i><i>' . e($duration) . '</i>' . ($version !== '' ? '<i>' . e($version) . '</i>' : '') . '</span>
      <small>' . e($video['summary']) . '</small>
    </span>
    <span class="banner-actions"><a class="primary-btn" href="' . e(path_for('play', ['id' => $video['id'], 'episode' => 1])) . '">立即播放</a><a class="ghost-btn" href="' . e(path_for('detail', ['id' => $video['id']])) . '">详情介绍</a></span>
  </span>
 </article>';
    }

    return '<section class="hero-carousel" data-carousel aria-label="首页热播轮播">
  <div class="banner-track">' . $slides . '</div>
  <div class="banner-controls">
    <button class="banner-autoplay-toggle" type="button" data-carousel-autoplay-toggle aria-pressed="false" aria-label="暂停自动轮播"><span aria-hidden="true"></span></button>
    <div class="banner-dots" role="tablist" aria-label="轮播分页"></div>
  </div>
</section>';
}

function sort_label(string $sort): string
{
    return match ($sort) {
        'hot' => '最热',
        'score' => '评分',
        default => '最新',
    };
}

function find_episode(array $video, int $episodeNo): array
{
    $episode = $video['episodes'][0];
    foreach ($video['episodes'] as $item) {
        if ((int) $item['no'] === $episodeNo) {
            return $item;
        }
    }

    return $episode;
}

function render_feedback_page(array $data, string $title, string $eyebrow, string $heading, string $description, string $button): string
{
    return render_layout($data, $title, '<section class="wrap system-page">
  <form class="system-box verify-form" method="post" action="' . e(path_for('gbook-save')) . '">
    <span class="eyebrow">' . e($eyebrow) . '</span>
    <h1>' . e($heading) . '</h1>
    <p>' . e($description) . '</p>
    <label><span>称呼</span><input type="text" name="gbook_name" autocomplete="name" placeholder="请输入称呼"></label>
    <label><span>内容</span><textarea name="gbook_content" rows="5" required placeholder="请输入反馈内容"></textarea></label>
    <label><span>验证码</span><input type="text" name="verify" autocomplete="off" placeholder="输入验证码"></label>
    <div class="verify-code">本地预览无需验证码</div>
    <button class="primary-btn" type="submit">' . e($button) . '</button>
  </form>
</section>');
}

function render_player_preview(array $data, array $video, array $episode, string $eyebrow, bool $trial = false): string
{
    $episodeIndex = 0;
    foreach ($video['episodes'] as $index => $item) {
        if ((int) $item['no'] === (int) $episode['no']) {
            $episodeIndex = $index;
            break;
        }
    }

    $playerLabel = $trial ? '试看播放器' : '视频播放器';
    if ($trial) {
        $actions = '<a class="ghost-btn" href="' . e(path_for('play', ['id' => $video['id'], 'episode' => $episode['no']])) . '">完整播放</a>';
        $episodeSection = '';
    } else {
        $previousEpisode = $episodeIndex > 0 ? $video['episodes'][$episodeIndex - 1] : null;
        $nextEpisode = $episodeIndex < count($video['episodes']) - 1 ? $video['episodes'][$episodeIndex + 1] : null;
        $actions = '';
        if ($previousEpisode !== null) {
            $actions .= '<a class="ghost-btn player-step-link" href="' . e(path_for('play', ['id' => $video['id'], 'episode' => $previousEpisode['no']])) . '" rel="prev">上一集</a>';
        }
        $actions .= '<a class="ghost-btn" href="#episodeList" data-episode-drawer-toggle aria-controls="episodeList" aria-expanded="false">选集</a>';
        if ($nextEpisode !== null) {
            $actions .= '<a class="ghost-btn player-step-link" href="' . e(path_for('play', ['id' => $video['id'], 'episode' => $nextEpisode['no']])) . '" rel="next">下一集</a>';
        }

        $episodeLinks = implode('', array_map(static function (array $item) use ($video, $episode): string {
            $active = (int) $item['no'] === (int) $episode['no'] ? ' class="is-active" aria-current="page"' : '';
            return '<a' . $active . ' href="' . e(path_for('play', ['id' => $video['id'], 'episode' => $item['no']])) . '">' . e($item['name']) . '</a>';
        }, $video['episodes']));
        $episodeSection = '<section class="wrap content-section" id="episodeList" aria-label="选集列表" data-episode-drawer><div class="episode-drawer-head"><div><span>正在播放</span><h2 id="episodeDrawerTitle">选择剧集</h2></div><button type="button" data-episode-drawer-close aria-label="关闭选集">×</button></div><div class="episode-box"><div class="section-head compact"><h2>在线播放</h2><span>' . count($video['episodes']) . ' 集</span></div><div class="episode-grid">' . $episodeLinks . '</div></div></section>';
    }

    $content = '<section class="player-page"><div class="wrap"><div class="player-head"><div><span class="eyebrow">' . e($eyebrow) . '</span><h1>' . e($video['title']) . ' <span class="player-episode-name">' . e($episode['name']) . '</span></h1></div><a class="ghost-btn" href="' . e(path_for('detail', ['id' => $video['id']])) . '">返回详情</a></div><div class="player-shell" role="region" aria-label="' . $playerLabel . '"><video controls preload="metadata" playsinline poster="' . e($video['poster']) . '"><source src="' . e($episode['src']) . '" type="video/mp4"></video></div><div class="player-toolbar" role="group" aria-label="播放控制"><span>' . e($video['title']) . ' / ' . e($episode['name']) . '</span><div class="player-toolbar-actions">' . $actions . '</div></div></div></section>' . $episodeSection;

    return render_layout($data, $video['title'], $content);
}

function preview_member_enabled(array $query): bool
{
    return (string) ($query['member'] ?? '') === '1';
}

function render_game_login_gate(string $id, string $title, string $description): string
{
    return '<section class="wrap game-access-page" aria-labelledby="' . e($id) . '">
  <div class="game-login-gate">
    <span class="game-lock-orbit" aria-hidden="true"><i></i></span>
    <span class="eyebrow">MEMBER ONLY</span>
    <h1 id="' . e($id) . '">' . e($title) . '</h1>
    <p>' . e($description) . '</p>
    <div class="detail-actions">
      <a class="primary-btn" href="' . e(path_for('login')) . '">前往登录</a>
      <a class="ghost-btn" href="' . e(path_for('home')) . '">返回首页</a>
    </div>
  </div>
</section>';
}

function render_game_hub_preview(): string
{
    $game2048Href = e(path_for('game-2048', ['member' => 1]));
    $blockrainHref = e(path_for('game-blockrain', ['member' => 1]));
    $bambooCicadaHref = e(path_for('game-bamboo-cicada', ['member' => 1]));
    $gomokuHref = e(path_for('game-gomoku', ['member' => 1]));
    $drawguessHref = e(path_for('game-drawguess', ['member' => 1]));

    return '<section class="wrap game-hub" aria-labelledby="phpGameHubTitle">
  <header class="game-hub-hero">
    <div><span class="eyebrow">MEMBER ARCADE</span><h1 id="phpGameHubTitle">片刻放松，随时开局</h1><p>为观影间隙准备的轻量小游戏，游戏代码本地加载，不额外接入广告或统计模块。</p></div>
    <span class="game-hub-status"><i aria-hidden="true"></i>会员已解锁</span>
  </header>
  <div class="game-grid">
    <article class="game-card game-card-2048">
      <div class="game-card-art game-card-art-2048" aria-hidden="true"><span>2</span><span>0</span><span>4</span><span>8</span></div>
      <div class="game-card-copy"><div class="game-card-meta"><span>数字益智</span><span>键盘 · 滑动</span></div><h2>2048</h2><p>合并相同数字，在有限棋盘里冲击 2048。</p><div class="game-card-actions"><a class="primary-btn" href="' . $game2048Href . '">开始游戏</a><a class="game-source-link" href="https://github.com/gabrielecirulli/2048" target="_blank" rel="noopener noreferrer">MIT · GitHub</a></div></div>
    </article>
    <article class="game-card game-card-blockrain">
      <div class="game-card-art game-card-art-blockrain" aria-hidden="true"><span class="block-shape block-shape-a"></span><span class="block-shape block-shape-b"></span><span class="block-shape block-shape-c"></span><span class="block-floor"></span></div>
      <div class="game-card-copy"><div class="game-card-meta"><span>经典消除</span><span>键盘 · 触控</span></div><h2>俄罗斯方块</h2><p>旋转、移动、快速下落，在节奏加快前完成整行消除。</p><div class="game-card-actions"><a class="primary-btn" href="' . $blockrainHref . '">开始游戏</a><a class="game-source-link" href="https://github.com/Aerolab/blockrain.js" target="_blank" rel="noopener noreferrer">MIT · GitHub</a></div></div>
    </article>
    <article class="game-card game-card-bamboo-cicada">
      <div class="game-card-art game-card-art-bamboo-cicada" aria-hidden="true"><span class="bamboo-card-orbit"></span><span class="bamboo-card-line"></span><span class="bamboo-card-handle"></span><span class="bamboo-card-toy"><i></i><b></b></span></div>
      <div class="game-card-copy"><div class="game-card-meta"><span>传统声响玩具</span><span>拖动 · 体感节奏</span></div><h2>竹知了</h2><p>按住红色手柄绕圈甩动，找到最清亮的转速，让蝉鸣余音不断。</p><div class="game-card-actions"><a class="primary-btn" href="' . $bambooCicadaHref . '">摇响知了</a><span class="game-online-label"><i aria-hidden="true"></i>本地合成声音</span></div></div>
    </article>
    <article class="game-card game-card-gomoku">
      <div class="game-card-art game-card-art-gomoku" aria-hidden="true"><span class="gomoku-art-grid"></span><i class="gomoku-art-piece gomoku-art-piece-black"></i><i class="gomoku-art-piece gomoku-art-piece-white"></i><i class="gomoku-art-piece gomoku-art-piece-win"></i></div>
      <div class="game-card-copy"><div class="game-card-meta"><span>双人对弈</span><span>实时联机</span></div><h2>五子棋</h2><p>创建六位房间码邀请好友，轮流落子，率先连成五子获胜。</p><div class="game-card-actions"><a class="primary-btn" href="' . $gomokuHref . '">创建对局</a><span class="game-online-label"><i aria-hidden="true"></i>2 人联机</span></div></div>
    </article>
    <article class="game-card game-card-drawguess">
      <div class="game-card-art game-card-art-drawguess" aria-hidden="true"><span class="draw-art-paper"><i class="draw-art-sun"></i><i class="draw-art-hill"></i><i class="draw-art-line"></i></span><span class="draw-art-pencil"></span></div>
      <div class="game-card-copy"><div class="game-card-meta"><span>聚会互动</span><span>2–8 人联机</span></div><h2>你画我猜</h2><p>轮流作画、实时猜题，答案仅对当前画手可见。</p><div class="game-card-actions"><a class="primary-btn" href="' . $drawguessHref . '">创建房间</a><span class="game-online-label"><i aria-hidden="true"></i>实时同步</span></div></div>
    </article>
  </div>
  <p class="game-hub-note">单机游戏进度保存在当前浏览器；联机房间仅保留在游戏服务内存中，服务重启后自动结束。</p>
</section>';
}

function render_game_2048_preview(): string
{
    return '<section class="wrap game-play-page game-play-page-2048" data-game-authenticated aria-labelledby="phpGame2048Title">
  <header class="game-play-head"><div><span class="eyebrow">NUMBER PUZZLE</span><h1 id="phpGame2048Title">2048</h1><p>使用方向键或在棋盘上滑动，让相同数字合并。</p></div><a class="ghost-btn" href="' . e(path_for('games', ['member' => 1])) . '">返回游戏大厅</a></header>
  <div class="game-stage-panel">
    <div class="game-2048">
      <div class="game-2048-toolbar"><div class="scores-container" aria-label="游戏分数"><div class="score-container">0</div><div class="best-container">0</div></div><button class="restart-button" type="button">重新开始</button></div>
      <div class="game-container" role="application" aria-label="2048 游戏棋盘">
        <div class="game-message" aria-live="polite"><p></p><div class="lower"><button class="keep-playing-button" type="button">继续挑战</button><button class="retry-button" type="button">再来一局</button></div></div>
        <div class="grid-container" aria-hidden="true">
          <div class="grid-row"><div class="grid-cell"></div><div class="grid-cell"></div><div class="grid-cell"></div><div class="grid-cell"></div></div>
          <div class="grid-row"><div class="grid-cell"></div><div class="grid-cell"></div><div class="grid-cell"></div><div class="grid-cell"></div></div>
          <div class="grid-row"><div class="grid-cell"></div><div class="grid-cell"></div><div class="grid-cell"></div><div class="grid-cell"></div></div>
          <div class="grid-row"><div class="grid-cell"></div><div class="grid-cell"></div><div class="grid-cell"></div><div class="grid-cell"></div></div>
        </div>
        <div class="tile-container" aria-hidden="true"></div>
      </div>
      <p class="game-control-tip"><span>电脑：方向键 / WASD</span><span>手机：在棋盘上滑动</span></p>
      <a class="game-source-link" href="https://github.com/gabrielecirulli/2048" target="_blank" rel="noopener noreferrer">基于 Gabriele Cirulli 的 2048 · MIT License</a>
    </div>
  </div>
</section>
<script src="/template/pingfangvideo/games/2048/js/keyboard_input_manager.js"></script>
<script src="/template/pingfangvideo/games/2048/js/html_actuator.js"></script>
<script src="/template/pingfangvideo/games/2048/js/grid.js"></script>
<script src="/template/pingfangvideo/games/2048/js/tile.js"></script>
<script src="/template/pingfangvideo/games/2048/js/local_storage_manager.js"></script>
<script src="/template/pingfangvideo/games/2048/js/game_manager.js"></script>
<script src="/template/pingfangvideo/games/2048/js/application.js"></script>';
}

function render_game_blockrain_preview(): string
{
    return '<section class="wrap game-play-page game-play-page-blockrain" data-game-authenticated aria-labelledby="phpGameBlockrainTitle">
  <header class="game-play-head"><div><span class="eyebrow">BLOCK PUZZLE</span><h1 id="phpGameBlockrainTitle">俄罗斯方块</h1><p>完成整行即可消除。支持方向键、WASD 和棋盘下方触控按钮。</p></div><a class="ghost-btn" href="' . e(path_for('games', ['member' => 1])) . '">返回游戏大厅</a></header>
  <div class="game-stage-panel game-blockrain-stage">
    <div class="blockrain-shell">
      <div class="blockrain-board-column">
        <div class="blockrain-game" data-blockrain-game role="application" aria-label="俄罗斯方块游戏区域"></div>
        <div class="blockrain-controls" role="group" aria-label="俄罗斯方块触控按钮">
          <button class="blockrain-control" type="button" data-blockrain-action="left"><span aria-hidden="true">←</span><small>左移</small></button>
          <button class="blockrain-control" type="button" data-blockrain-action="rotate-left"><span aria-hidden="true">↶</span><small>左转</small></button>
          <button class="blockrain-control" type="button" data-blockrain-action="drop"><span aria-hidden="true">↓</span><small>下落</small></button>
          <button class="blockrain-control" type="button" data-blockrain-action="rotate-right"><span aria-hidden="true">↷</span><small>右转</small></button>
          <button class="blockrain-control" type="button" data-blockrain-action="right"><span aria-hidden="true">→</span><small>右移</small></button>
        </div>
      </div>
      <aside class="blockrain-next-panel" data-blockrain-next aria-label="下一个方块：准备中">
        <span class="blockrain-next-label">下一个</span>
        <span class="blockrain-next-grid" data-blockrain-next-grid aria-hidden="true"></span>
        <strong data-blockrain-next-name>准备中</strong>
      </aside>
    </div>
    <p class="game-control-tip"><span>电脑：方向键 / WASD</span><span>手机：使用棋盘下方触控按钮</span></p>
    <a class="game-source-link" href="https://github.com/Aerolab/blockrain.js" target="_blank" rel="noopener noreferrer">基于 Aerolab Blockrain.js · MIT License</a>
  </div>
</section>
<script src="/template/pingfangvideo/games/blockrain/jquery-1.11.1.min.js"></script>
<script src="/template/pingfangvideo/games/blockrain/blockrain.jquery.min.js"></script>
<script src="/template/pingfangvideo/games/init.js"></script>';
}

function render_game_bamboo_cicada_preview(): string
{
    return '<section class="wrap game-play-page game-play-page-bamboo-cicada" data-bamboo-cicada-game aria-labelledby="phpBambooCicadaTitle">
  <header class="game-play-head"><div><span class="eyebrow">BAMBOO CICADA · THREE MOVEMENTS</span><h1 id="phpBambooCicadaTitle">竹知了</h1><p>先起鸣，再跟住收缩的共鸣环，最后应对竹风与反向指令。每完成一圈都会判定节拍。</p></div><a class="ghost-btn" href="' . e(path_for('games', ['member' => 1])) . '">返回游戏大厅</a></header>
  <div class="game-stage-panel bamboo-cicada-stage">
    <div class="bamboo-cicada-layout">
      <div class="bamboo-cicada-arena" data-cicada-arena role="application" aria-label="竹知了游玩区域，按住红色手柄绕圈，跟随共鸣环控制速度与方向" tabindex="0">
        <ol class="cicada-phase-rail" aria-label="本轮三阶段"><li data-cicada-phase="awaken" aria-current="step"><span>一</span><strong>起鸣</strong></li><li data-cicada-phase="resonance"><span>二</span><strong>共鸣</strong></li><li data-cicada-phase="challenge"><span>三</span><strong>应变</strong></li></ol>
        <div class="cicada-event" data-cicada-event aria-live="polite" aria-atomic="true"><span data-cicada-event-icon aria-hidden="true">风</span><div><strong data-cicada-event-title>竹风将至</strong><small data-cicada-event-copy>稳住转速</small></div></div><span class="cicada-judgment" data-cicada-judgment aria-hidden="true">准备</span>
        <span class="cicada-orbit cicada-orbit-outer" aria-hidden="true"></span><span class="cicada-orbit cicada-orbit-inner" aria-hidden="true"></span><span class="cicada-beat-ring" data-cicada-beat aria-hidden="true"></span><span class="cicada-resonance" data-cicada-resonance aria-hidden="true"><i></i><i></i><i></i></span><span class="cicada-particles" data-cicada-particles aria-hidden="true"></span>
        <div class="bamboo-cicada-rig" data-cicada-rig aria-hidden="true"><span class="cicada-string"></span><span class="cicada-handle"><i></i></span><span class="cicada-toy" data-cicada-toy><i class="cicada-cap"></i><i class="cicada-eye cicada-eye-left"></i><i class="cicada-eye cicada-eye-right"></i><i class="cicada-body"></i><i class="cicada-wing cicada-wing-left"></i><i class="cicada-wing cicada-wing-right"></i></span></div>
        <p class="cicada-drag-hint"><span>●</span> 按住红色手柄绕圈；共鸣环收紧时完成一圈</p>
      </div>
      <aside class="bamboo-cicada-console" aria-label="竹知了游戏状态">
        <div class="cicada-scoreboard"><div><span>余音</span><strong data-cicada-score>0000</strong></div><div><span>最佳</span><strong data-cicada-best>0000</strong></div></div>
        <div class="cicada-round-row"><div><span>当前乐章</span><strong data-cicada-stage>一 · 起鸣</strong></div><div><span>剩余</span><strong><span data-cicada-time>36.0</span>s</strong></div></div>
        <div class="cicada-speed-panel"><div><span>共鸣转速</span><strong data-cicada-combo>连鸣 ×1</strong></div><div class="cicada-speed-track" aria-label="当前转速与目标区间"><span class="cicada-sweet-zone" data-cicada-target></span><i data-cicada-speed></i></div><div class="cicada-speed-labels"><span>轻</span><span data-cicada-direction>顺逆皆可</span><span>过急</span></div></div>
        <div class="cicada-energy-panel"><div><span>鸣力</span><strong data-cicada-energy-label>25%</strong></div><div class="cicada-energy-track" aria-hidden="true"><i data-cicada-energy></i></div></div><div class="cicada-judgment-counts" aria-label="节拍判定统计"><span><i>准</i><strong data-cicada-perfect>0</strong></span><span><i>稳</i><strong data-cicada-good>0</strong></span><span><i>失</i><strong data-cicada-miss>0</strong></span></div>
        <p class="cicada-feedback" data-cicada-status role="status" aria-live="polite">按下开始，先把竹知了稳稳甩响。</p>
        <div class="cicada-actions"><button class="primary-btn" type="button" data-cicada-start>开始三乐章</button><button class="ghost-btn" type="button" data-cicada-sound aria-pressed="true">声音：开</button></div><p class="cicada-keyboard-tip">键盘：← / → 控制方向，空格沿当前方向加力。</p>
      </aside>
    </div>
    <div class="cicada-result" data-cicada-result hidden role="dialog" aria-modal="true" aria-labelledby="phpCicadaResultTitle"><span class="eyebrow">本轮共鸣评级</span><strong class="cicada-result-grade" data-cicada-result-grade>A</strong><h2 id="phpCicadaResultTitle" data-cicada-result-title>余音绕梁</h2><p class="cicada-result-score"><span data-cicada-result-score>0</span> 分</p><dl class="cicada-result-metrics"><div><dt>力度</dt><dd><span data-cicada-result-power>0</span></dd></div><div><dt>稳定</dt><dd><span data-cicada-result-stability>0</span></dd></div><div><dt>节奏</dt><dd><span data-cicada-result-rhythm>0</span></dd></div><div><dt>反应</dt><dd><span data-cicada-result-response>0</span></dd></div></dl><button class="primary-btn" type="button" data-cicada-retry>再奏一轮</button></div>
  </div>
  <p class="game-control-tip"><span>电脑：拖动 / ← →</span><span>手机：按住红色手柄绕圈</span><span>声音与轻震动在首次操作后启动</span></p>
</section>
<script src="/template/pingfangvideo/games/bamboo-cicada.js"></script>';
}

function render_multiplayer_room_panel(string $prefix, bool $drawGame): string
{
    $title = $drawGame ? '召集你的朋友' : '创建或加入房间';
    $description = $drawGame ? '房主分享邀请链接，至少两人即可开始；同一账号也可多页面测试。' : '每个房间最多两人，同一账号的不同标签页也可分别加入。';
    $start = $drawGame ? '<button class="primary-btn online-start-button" type="button" data-draw-start hidden>开始游戏</button>' : '';

    return '<aside class="online-room-panel" aria-label="联机房间">
  <div class="online-connection" data-game-connection data-state="connecting"><i aria-hidden="true"></i><span>正在连接</span></div>
  <div class="online-room-entry" data-room-entry>
    <span class="online-kicker">开始联机</span><h2>' . e($title) . '</h2><p>' . e($description) . '</p>
    <button class="primary-btn online-create-button" type="button" data-room-create disabled>创建新房间</button><span class="online-divider">或</span>
    <form class="online-join-form" data-room-join-form><label for="' . e($prefix) . 'RoomCode">输入房间码</label><div><input id="' . e($prefix) . 'RoomCode" type="text" maxlength="6" autocomplete="off" placeholder="ABC234" data-room-code-input><button class="ghost-btn" type="submit" disabled data-room-join>加入</button></div></form>
  </div>
  <div class="online-room-details" data-room-details hidden><span class="online-kicker">当前房间</span><div class="online-room-code"><strong data-room-code>------</strong><button type="button" data-room-copy>复制邀请链接</button></div><ul class="online-player-list" data-player-list aria-label="房间玩家"></ul>' . $start . '<button class="ghost-btn online-leave-button" type="button" data-room-leave>离开房间</button></div>
  <button class="ghost-btn online-reconnect-button" type="button" data-game-reconnect hidden>重新连接</button><p class="online-error" data-game-message role="alert" aria-live="polite"></p>
</aside>';
}

function render_game_gomoku_preview(): string
{
    return '<section class="wrap game-play-page multiplayer-page multiplayer-page-gomoku" data-multiplayer-game data-game-type="gomoku" data-game-ticket-endpoint="/preview/game-ticket.json" aria-labelledby="phpGomokuTitle">
  <header class="game-play-head"><div><span class="eyebrow">LIVE BOARD</span><h1 id="phpGomokuTitle">联机五子棋</h1><p>创建房间后把六位房间码发给好友，黑方先手，胜负由房间服务统一判定。</p></div><a class="ghost-btn" href="' . e(path_for('games', ['member' => 1])) . '">返回游戏大厅</a></header>
  <div class="multiplayer-layout">
    <main class="online-game-surface gomoku-surface"><div class="online-game-toolbar"><div><span class="online-kicker">对局状态</span><strong data-game-round-status>正在连接联机服务…</strong></div><span class="online-turn-badge" data-gomoku-turn>等待开局</span></div><div class="gomoku-board" data-gomoku-board role="grid" aria-label="十五路五子棋棋盘"></div><div class="online-game-actions"><button class="primary-btn" type="button" data-gomoku-rematch hidden>申请再来一局</button><span class="online-game-tip">最后一手会以光环标记</span></div></main>
    ' . render_multiplayer_room_panel('phpGomoku', false) . '
  </div>
</section>
<script src="/template/pingfangvideo/js/multiplayer-games.js"></script>';
}

function render_game_drawguess_preview(): string
{
    return '<section class="wrap game-play-page multiplayer-page multiplayer-page-drawguess" data-multiplayer-game data-game-type="drawguess" data-game-ticket-endpoint="/preview/game-ticket.json" aria-labelledby="phpDrawGuessTitle">
  <header class="game-play-head"><div><span class="eyebrow">DRAW TOGETHER</span><h1 id="phpDrawGuessTitle">联机你画我猜</h1><p>2–8 人轮流作画，每人一轮；答案只发送给当前画手，猜中越快得分越高。</p></div><a class="ghost-btn" href="' . e(path_for('games', ['member' => 1])) . '">返回游戏大厅</a></header>
  <div class="multiplayer-layout multiplayer-layout-draw">
    <main class="online-game-surface drawguess-surface">
      <div class="drawguess-heading"><div><span class="online-kicker">本轮题目</span><strong data-draw-word>等待开局</strong></div><time class="drawguess-timer" data-draw-timer>--</time></div>
      <div class="drawguess-canvas-frame"><canvas data-draw-canvas width="960" height="600" aria-label="你画我猜画布"></canvas><span class="drawguess-canvas-lock" data-draw-canvas-lock>等待画手开始</span></div>
      <div class="drawguess-tools" data-draw-tools><div class="drawguess-colors"><button class="is-selected" type="button" data-draw-color="#111111"></button><button type="button" data-draw-color="#ef4444"></button><button type="button" data-draw-color="#2563eb"></button><button type="button" data-draw-color="#16a34a"></button><button type="button" data-draw-color="#f59e0b"></button><button type="button" data-draw-color="#7c3aed"></button></div><label>粗细 <input type="range" min="2" max="18" value="4" data-draw-width></label><button class="ghost-btn" type="button" data-draw-clear>清空画布</button></div>
      <div class="drawguess-guess-panel"><ol class="drawguess-feed" data-draw-feed></ol><form class="drawguess-guess-form" data-draw-guess-form><label for="phpDrawGuessInput">输入你的答案</label><div><input id="phpDrawGuessInput" type="text" maxlength="40" placeholder="看懂了就快猜…" data-draw-guess-input><button class="primary-btn" type="submit" data-draw-guess>发送答案</button></div></form></div>
    </main>
    ' . render_multiplayer_room_panel('phpDrawGuess', true) . '
  </div>
</section>
<script src="/template/pingfangvideo/js/multiplayer-games.js"></script>';
}

function series_topics(array $data): array
{
    $videos = array_column($data['videos'], null, 'id');
    $topics = [];
    foreach ($data['topics'] ?? [] as $topic) {
        $members = array_filter(array_map(static fn ($id) => $videos[$id] ?? null, $topic['videoIds']));
        if ($members) {
            $topic['videos'] = array_values($members);
            $topics[$topic['id']] = $topic;
        }
    }
    return $topics;
}

function render_page(array $data, string $route, array $query): string
{
    if ($route === 'login') {
        return render_layout($data, '登录', '<section class="login-page" aria-labelledby="phpLoginTitle">
  <form class="login-panel verify-form" method="post" action="' . e(path_for('login')) . '" data-login-glass>
    <span class="login-edge-glow" aria-hidden="true"></span>
    <span class="login-glass-highlight" aria-hidden="true"></span>
    <div class="login-pixel-pass" aria-hidden="true">
      <span class="login-pixel-avatar"></span>
      <span class="login-pixel-pass-copy"><b>PFV ACCESS</b><small>MEMBER TERMINAL / 01</small></span>
      <span class="login-pixel-ready">READY</span>
    </div>
    <div class="login-heading">
      <span class="login-kicker">MEMBER LOGIN</span>
      <h1 id="phpLoginTitle">欢迎回来</h1>
      <p id="phpLoginSubtitle">登录账号以继续享受精彩内容</p>
    </div>
    <div class="login-fields" aria-describedby="phpLoginSubtitle">
      <div class="login-field">
        <label class="login-label" for="phpLoginAccount">账号</label>
        <span class="login-control">
          <svg class="login-field-icon login-icon-user" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7 8a7 7 0 0 0-14 0"></path></svg>
          <input id="phpLoginAccount" type="text" name="user_name" autocomplete="username" placeholder="用户名或邮箱" required>
        </span>
      </div>
      <div class="login-field">
        <label class="login-label" for="phpLoginPassword">密码</label>
        <span class="login-control">
          <svg class="login-field-icon login-icon-lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V8a5 5 0 0 1 10 0v2m-11 0h12a1 1 0 0 1 1 1v9H5v-9a1 1 0 0 1 1-1Zm6 4v3"></path></svg>
          <input id="phpLoginPassword" type="password" name="user_pwd" autocomplete="current-password" placeholder="登录密码" required>
          <button class="login-password-toggle" type="button" data-password-toggle aria-controls="phpLoginPassword" aria-label="显示密码" aria-pressed="false"><svg class="login-icon-eye" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"></path><circle cx="12" cy="12" r="2.5"></circle></svg></button>
        </span>
      </div>
      <div class="login-field">
        <label class="login-label" for="phpLoginVerify">验证码</label>
        <div class="login-captcha-row">
          <span class="login-control">
            <svg class="login-field-icon login-icon-shield" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 7 3v5c0 4.6-2.9 8-7 10-4.1-2-7-5.4-7-10V6l7-3Zm0 6v4m0 3h.01"></path></svg>
            <input id="phpLoginVerify" type="text" name="verify" autocomplete="off" placeholder="输入验证码" required>
          </span>
          <span class="login-captcha-preview" aria-label="验证码 6 B 8 Y">6B8Y</span>
          <button class="login-captcha-refresh" type="button" data-verify-refresh aria-label="换一张验证码"><svg class="login-icon-refresh" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5m9.2-3A7 7 0 0 0 6.7 6.4L4 9m16 6-2.7 2.6A7 7 0 0 1 5.8 15"></path></svg><span>换一张</span></button>
        </div>
      </div>
    </div>
    <div class="login-options"><span>安全登录 · 设备保护已启用</span><a href="' . e(path_for('login')) . '">忘记密码？</a></div>
    <button class="primary-btn login-submit" type="button">登录</button>
    <div class="login-register"><span>还没有账号？</span><a href="' . e(path_for('login')) . '">注册会员</a></div>
  </form>
</section>');
    }

    if ($route === 'gbook' || $route === 'book') {
        return render_feedback_page($data, '留言反馈', '反馈', '留言反馈', '欢迎提交意见、片源问题或合作信息，我们会尽快处理。', '提交留言');
    }

    if ($route === 'report') {
        return render_feedback_page($data, '报错反馈', '报错反馈', '片源报错', '请填写无法播放、集数错误、画质异常或字幕问题。', '提交报错');
    }

    if ($route === 'history') {
        $groups = [];
        foreach ($data['history'] as $entry) {
            $video = find_video($data, (int) $entry['videoId']);
            $episode = find_episode($video, (int) $entry['episode']);
            $date = substr((string) $entry['watchedAt'], 0, 10);
            $groups[$date][] = ['entry' => $entry, 'video' => $video, 'episode' => $episode, 'time' => substr((string) $entry['watchedAt'], 11)];
        }

        $timeline = '';
        foreach ($groups as $date => $items) {
            $timeline .= '<div class="timeline-date">' . e($date) . '</div>';
            foreach ($items as $item) {
                $timeline .= '<article class="timeline-item"><span class="timeline-dot"></span><div class="timeline-time">' . e($item['time']) . '</div><a class="timeline-card" href="' . e(path_for('play', ['id' => $item['video']['id'], 'episode' => $item['episode']['no']])) . '"><img src="' . e($item['video']['poster']) . '" alt="' . e($item['video']['title']) . '" loading="lazy" decoding="async" width="76" height="114" sizes="76px"><span><strong>' . e($item['video']['title']) . ' - ' . e($item['episode']['name']) . '</strong><small>' . e($item['video']['category']) . ' / ' . e($item['video']['year']) . '</small><em>' . e($item['entry']['progress']) . '</em></span></a></article>';
            }
        }

        return render_layout($data, '观看记录', '<section class="wrap page-title"><span class="eyebrow">观看记录</span><h1>时间轴</h1><p>按最近观看时间倒序整理，方便继续播放上次内容。</p></section><section class="wrap history-timeline">' . $timeline . '</section>');
    }

    if ($route === 'categories') {
        $categoryPageSize = 12;
        $totalPages = (int) ceil(count($data['categories']) / $categoryPageSize);
        $page = min(max((int) ($query['page'] ?? 1), 1), max($totalPages, 1));
        $categories = array_slice($data['categories'], ($page - 1) * $categoryPageSize, $categoryPageSize);
        $tiles = implode('', array_map(static function (string $category) use ($data): string {
            $count = count(filter_videos($data, $category));
            $href = e(path_for('category', ['name' => $category]));
            $latestHref = e(path_for('category', ['name' => $category, 'sort' => 'latest']));
            $hotHref = e(path_for('category', ['name' => $category, 'sort' => 'hot']));
            $scoreHref = e(path_for('category', ['name' => $category, 'sort' => 'score']));
            return '<article class="category-tile"><a class="category-hit" href="' . $href . '" aria-label="进入' . e($category) . '"></a><div class="category-main"><span>' . e($category) . '</span><em>' . $count . ' 部</em></div><div class="category-children"><a class="category-sort sort-latest" href="' . $latestHref . '">最新</a><a class="category-sort sort-hot" href="' . $hotHref . '">最热</a><a class="category-sort sort-score" href="' . $scoreHref . '">评分</a></div></article>';
        }, $categories));

        $topicTile = '<a class="category-tile" href="' . e(path_for('topics')) . '"><span class="category-main"><span>专题</span><em>查看全部</em></span><span class="category-children card-meta">系列电影与多季剧集</span></a>';
        return render_layout($data, '视频分类', '<section class="wrap page-title"><span class="eyebrow">视频</span><h1>视频分类</h1><p>从这里进入当前站点的全部视频分类。</p></section><section class="wrap category-index">' . $topicTile . $tiles . '</section>' . render_pagination('categories', [], $page, $totalPages));
    }

    if ($route === 'topics') {
        $cards = '';
        foreach (series_topics($data) as $topic) {
            $loading = $cards === '' ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
            $cards .= '<a class="vod-card" href="' . e(path_for('topic', ['id' => $topic['id']])) . '">'
                . '<span class="poster"><img src="' . e($topic['videos'][0]['poster']) . '" alt="" width="300" height="450" ' . $loading . ' decoding="async"></span>'
                . '<strong>' . e($topic['title']) . '</strong><span class="card-meta">可见 ' . count($topic['videos']) . ' 部</span></a>';
        }
        $list = $cards ? '<div class="vod-grid">' . $cards . '</div>'
            : '<div class="content-empty-state" role="status"><strong>暂无可浏览的系列专题</strong><a href="' . e(path_for('videos')) . '">浏览影片库</a></div>';
        return render_layout($data, '专题', '<section class="wrap page-title page-heading-compact"><h1 id="topicsTitle">系列专题</h1></section>'
            . '<section class="wrap content-section" aria-labelledby="topicsTitle">' . $list . '</section>');
    }

    if ($route === 'topic') {
        $topic = series_topics($data)[$query['id'] ?? 0] ?? ['title' => '专题详情', 'videos' => []];
        $blurb = !empty($topic['blurb']) ? '<p>' . e($topic['blurb']) . '</p>' : '';
        $list = $topic['videos'] ? '<div class="vod-grid">' . render_cards($topic['videos']) . '</div>'
            : '<div class="content-empty-state" role="status"><strong>暂无可浏览的影片</strong></div>';
        return render_layout($data, $topic['title'], '<section class="wrap page-title page-heading-compact"><h1>' . e($topic['title']) . '</h1>' . $blurb . '</section>'
            . '<section class="wrap content-section" aria-labelledby="topicMembers"><div class="section-head compact"><h2 id="topicMembers">专题影片 · 可见 ' . count($topic['videos']) . ' 部</h2>'
            . '<a href="' . e(path_for('topics')) . '">全部专题</a></div>' . $list . '</section>');
    }

    if ($route === 'games') {
        $content = preview_member_enabled($query)
            ? render_game_hub_preview()
            : render_game_login_gate('phpGameLoginTitle', '登录后开启游戏大厅', '小游戏仅向已登录会员开放。本地预览可在地址后加入 member=1 查看登录状态。');
        return render_layout($data, '游戏大厅', $content, true);
    }

    if ($route === 'game-2048') {
        $content = preview_member_enabled($query)
            ? render_game_2048_preview()
            : render_game_login_gate('phpGame2048LoginTitle', '登录后才能开始游戏', '登录会员账号后即可进入 2048，未登录状态不会加载游戏脚本。');
        return render_layout($data, '2048', $content, true);
    }

    if ($route === 'game-blockrain') {
        $content = preview_member_enabled($query)
            ? render_game_blockrain_preview()
            : render_game_login_gate('phpGameBlockrainLoginTitle', '登录后才能开始游戏', '登录会员账号后即可进入俄罗斯方块，未登录状态不会加载游戏脚本。');
        return render_layout($data, '俄罗斯方块', $content, true);
    }

    if ($route === 'game-bamboo-cicada') {
        $content = preview_member_enabled($query)
            ? render_game_bamboo_cicada_preview()
            : render_game_login_gate('phpBambooCicadaLoginTitle', '登录后才能摇响竹知了', '登录会员账号后即可游玩竹知了，未登录状态不会加载游戏脚本或声音模块。');
        return render_layout($data, '竹知了', $content, true);
    }

    if ($route === 'game-gomoku') {
        $content = preview_member_enabled($query)
            ? render_game_gomoku_preview()
            : render_game_login_gate('phpGomokuLoginTitle', '登录后才能联机对弈', '五子棋房间仅向已登录会员开放，未登录状态不会请求联机票据或加载游戏脚本。');
        return render_layout($data, '联机五子棋', $content, true);
    }

    if ($route === 'game-drawguess') {
        $content = preview_member_enabled($query)
            ? render_game_drawguess_preview()
            : render_game_login_gate('phpDrawGuessLoginTitle', '登录后才能加入画室', '你画我猜房间仅向已登录会员开放，未登录状态不会请求联机票据或加载游戏脚本。');
        return render_layout($data, '联机你画我猜', $content, true);
    }

    if ($route === 'comics') {
        return render_layout($data, '漫画', '<section class="wrap system-page"><div class="system-box module-fallback"><span class="eyebrow">漫画</span><h1>漫画入口维护中</h1><p>漫画模块暂未启用，请先浏览影片内容。</p><div class="detail-actions"><a class="primary-btn" href="' . e(path_for('videos')) . '">浏览影片库</a><a class="ghost-btn" href="' . e(path_for('home')) . '">返回首页</a></div></div></section>');
    }

    if ($route === 'articles') {
        return render_layout($data, '文章', '<section class="wrap system-page"><div class="system-box module-fallback"><span class="eyebrow">文章</span><h1>文章入口维护中</h1><p>文章模块暂未启用，请先浏览影片内容。</p><div class="detail-actions"><a class="primary-btn" href="' . e(path_for('videos')) . '">浏览影片库</a><a class="ghost-btn" href="' . e(path_for('home')) . '">返回首页</a></div></div></section>');
    }

    if ($route === 'category' || $route === 'videos') {
        $routeName = $route === 'videos' ? 'videos' : 'category';
        $defaultTitle = '影片库';
        $name = (string) ($query['name'] ?? '');
        $area = (string) ($query['area'] ?? '');
        $year = (string) ($query['year'] ?? '');
        $class = (string) ($query['class'] ?? '');
        $lang = (string) ($query['lang'] ?? '');
        $letter = (string) ($query['letter'] ?? '');
        $requestedSort = (string) ($query['sort'] ?? 'latest');
        $sort = in_array($requestedSort, ['latest', 'hot', 'score'], true) ? $requestedSort : 'latest';
        $videos = sort_videos(filter_videos($data, $name !== '' ? $name : null, null, $area, $year, $class, $lang, $letter), $sort);
        $totalCount = count($videos);
        $categoryPageSize = 4;
        $totalPages = (int) ceil($totalCount / $categoryPageSize);
        $page = min(max((int) ($query['page'] ?? 1), 1), max($totalPages, 1));
        $pagedVideos = array_slice($videos, ($page - 1) * $categoryPageSize, $categoryPageSize);
        $areas = ['中国大陆', '中国香港', '中国台湾', '美国', '韩国', '日本'];
        $years = ['2026', '2025', '2024', '2023', '2022', '2021'];
        $langs = ['国语', '粤语', '英语', '韩语', '日语'];
        $letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', '0~9'];
        $channelTitle = $name !== '' ? $name : '影片库';
        $channelSearch = '<div class="filter-row filter-search-row"><strong>搜索</strong><form class="channel-search" method="get" action="/index.php"><input type="hidden" name="route" value="search"><input type="hidden" name="type" value="' . e($name) . '"><label class="sr-only" for="phpCategorySearch">在' . e($channelTitle) . '中搜索</label><input id="phpCategorySearch" type="search" name="wd" placeholder="在' . e($channelTitle) . '中搜索…" autocomplete="off"><button type="submit">搜索</button></form></div>';
        $typeLinks = '<a' . ($name === '' ? ' class="is-active"' : '') . ' href="' . e(path_for($routeName, ['area' => $area, 'year' => $year, 'class' => $class, 'lang' => $lang, 'letter' => $letter, 'sort' => $sort])) . '">全部</a>';
        $typeLinks .= implode('', array_map(static function (string $category) use ($routeName, $name, $area, $year, $class, $lang, $letter, $sort): string {
            $active = $category === $name ? ' class="is-active"' : '';
            return '<a' . $active . ' href="' . e(path_for($routeName, ['name' => $category, 'area' => $area, 'year' => $year, 'class' => $class, 'lang' => $lang, 'letter' => $letter, 'sort' => $sort])) . '">' . e($category) . '</a>';
        }, $data['categories']));
        $areaLinks = '<a' . ($area === '' ? ' class="is-active"' : '') . ' href="' . e(path_for($routeName, ['name' => $name, 'year' => $year, 'class' => $class, 'lang' => $lang, 'letter' => $letter, 'sort' => $sort])) . '">全部</a>';
        $areaLinks .= implode('', array_map(static function (string $item) use ($routeName, $name, $area, $year, $class, $lang, $letter, $sort): string {
            $active = $item === $area ? ' class="is-active"' : '';
            return '<a' . $active . ' href="' . e(path_for($routeName, ['name' => $name, 'area' => $item, 'year' => $year, 'class' => $class, 'lang' => $lang, 'letter' => $letter, 'sort' => $sort])) . '">' . e($item) . '</a>';
        }, $areas));
        $yearLinks = '<a' . ($year === '' ? ' class="is-active"' : '') . ' href="' . e(path_for($routeName, ['name' => $name, 'area' => $area, 'class' => $class, 'lang' => $lang, 'letter' => $letter, 'sort' => $sort])) . '">全部</a>';
        $yearLinks .= implode('', array_map(static function (string $item) use ($routeName, $name, $area, $year, $class, $lang, $letter, $sort): string {
            $active = $item === $year ? ' class="is-active"' : '';
            return '<a' . $active . ' href="' . e(path_for($routeName, ['name' => $name, 'area' => $area, 'year' => $item, 'class' => $class, 'lang' => $lang, 'letter' => $letter, 'sort' => $sort])) . '">' . e($item) . '</a>';
        }, $years));
        $langLinks = '<a' . ($lang === '' ? ' class="is-active"' : '') . ' href="' . e(path_for($routeName, ['name' => $name, 'area' => $area, 'year' => $year, 'class' => $class, 'letter' => $letter, 'sort' => $sort])) . '">全部</a>';
        $langLinks .= implode('', array_map(static function (string $item) use ($routeName, $name, $area, $year, $class, $lang, $letter, $sort): string {
            $active = $item === $lang ? ' class="is-active"' : '';
            return '<a' . $active . ' href="' . e(path_for($routeName, ['name' => $name, 'area' => $area, 'year' => $year, 'class' => $class, 'lang' => $item, 'letter' => $letter, 'sort' => $sort])) . '">' . e($item) . '</a>';
        }, $langs));
        $letterLinks = '<a' . ($letter === '' ? ' class="is-active"' : '') . ' href="' . e(path_for($routeName, ['name' => $name, 'area' => $area, 'year' => $year, 'class' => $class, 'lang' => $lang, 'sort' => $sort])) . '">全部</a>';
        $letterLinks .= implode('', array_map(static function (string $item) use ($routeName, $name, $area, $year, $class, $lang, $letter, $sort): string {
            $active = $item === $letter ? ' class="is-active"' : '';
            return '<a' . $active . ' href="' . e(path_for($routeName, ['name' => $name, 'area' => $area, 'year' => $year, 'class' => $class, 'lang' => $lang, 'letter' => $item, 'sort' => $sort])) . '">' . e($item) . '</a>';
        }, $letters));
        $sortLinks = '<a' . ($sort === 'latest' ? ' class="is-active"' : '') . ' href="' . e(path_for($routeName, ['name' => $name, 'area' => $area, 'year' => $year, 'class' => $class, 'lang' => $lang, 'letter' => $letter, 'sort' => 'latest'])) . '">最新</a>';
        $sortLinks .= '<a' . ($sort === 'hot' ? ' class="is-active"' : '') . ' href="' . e(path_for($routeName, ['name' => $name, 'area' => $area, 'year' => $year, 'class' => $class, 'lang' => $lang, 'letter' => $letter, 'sort' => 'hot'])) . '">最热</a>';
        $sortLinks .= '<a' . ($sort === 'score' ? ' class="is-active"' : '') . ' href="' . e(path_for($routeName, ['name' => $name, 'area' => $area, 'year' => $year, 'class' => $class, 'lang' => $lang, 'letter' => $letter, 'sort' => 'score'])) . '">评分</a>';
        $filter = '<section class="wrap filter-panel category-filter" data-filter-drawer>' . $channelSearch
            . '<div class="filter-row"><strong>类型</strong><div class="filter-options">' . $typeLinks . '</div></div>'
            . '<div class="filter-row" data-filter-kind="area"><strong>地区</strong><div class="filter-options">' . $areaLinks . '</div></div>'
            . '<div class="filter-row" data-filter-kind="year"><strong>年份</strong><div class="filter-options">' . $yearLinks . '</div></div>'
            . '<div class="filter-row"><strong>排序</strong><div class="filter-options">' . $sortLinks . '</div></div>'
            . '<details class="filter-advanced"' . ($lang !== '' || $letter !== '' ? ' open' : '') . '><summary>更多筛选</summary>'
            . '<div class="filter-row"><strong>语言</strong><div class="filter-options">' . $langLinks . '</div></div>'
            . '<div class="filter-row"><strong>字母</strong><div class="filter-options letter-options">' . $letterLinks . '</div></div></details>'
            . '<div class="filter-actions"><a class="filter-reset" href="' . e(path_for($routeName, $name !== '' ? ['name' => $name] : [])) . '">重置筛选</a></div>'
            . '</section>';
        $pagination = render_pagination($routeName, ['name' => $name, 'area' => $area, 'year' => $year, 'class' => $class, 'lang' => $lang, 'letter' => $letter, 'sort' => $sort], $page, $totalPages);
        $pageTitle = $name !== '' ? $name : $defaultTitle;
        $emptyState = '<div class="content-empty-state" data-empty-state hidden role="status"><strong>暂无符合条件的影片</strong><span>试试清除筛选条件，或浏览其他频道。</span><a href="' . e(path_for($routeName, $name !== '' ? ['name' => $name] : [])) . '">重置筛选</a></div>';
        return render_layout($data, $pageTitle, '<section class="wrap page-title filter-page-title page-heading-compact"><span class="eyebrow">分类浏览</span><h1>' . e($pageTitle) . '</h1><p>按' . e(sort_label($sort)) . '排序，共 ' . $totalCount . ' 部内容。</p></section>' . $filter . '<section class="wrap content-section"><div class="vod-grid" data-empty-container data-empty-item=".vod-card">' . render_cards($pagedVideos) . $emptyState . '</div>' . $pagination . '</section>');
    }

    if ($route === 'search') {
        $keyword = trim((string) ($query['wd'] ?? ''));
        $type = trim((string) ($query['type'] ?? ''));
        $class = trim((string) ($query['class'] ?? ''));
        $baseVideos = filter_videos($data, null, $keyword);
        $searchClasses = $type !== ''
            ? array_values(array_unique(array_filter(array_map(static fn (array $video): string => (string) ($video['class'] ?? ''), filter_videos($data, $type)))))
            : [];
        $videos = array_values(array_filter($baseVideos, static function (array $video) use ($type, $class): bool {
            if ($type !== '' && (string) $video['category'] !== $type) {
                return false;
            }

            if ($class !== '' && (string) ($video['class'] ?? '') !== $class) {
                return false;
            }

            return true;
        }));
        $filterLinks = '<a' . ($type === '' ? ' class="is-active"' : '') . ' href="' . e(path_for('search', ['wd' => $keyword])) . '">全部</a>';
        $filterLinks .= implode('', array_map(static function (string $category) use ($keyword, $type): string {
            $active = $category === $type ? ' class="is-active"' : '';
            return '<a' . $active . ' href="' . e(path_for('search', ['wd' => $keyword, 'type' => $category])) . '">' . e($category) . '</a>';
        }, $data['categories']));
        $filter = '<section class="wrap filter-panel category-filter search-filter-panel" data-filter-drawer><div class="filter-row"><strong>频道</strong><div class="filter-options">' . $filterLinks . '</div></div>';
        if ($type !== '' && $searchClasses !== []) {
            $classFilterLinks = '<a' . ($class === '' ? ' class="is-active"' : '') . ' href="' . e(path_for('search', ['wd' => $keyword, 'type' => $type])) . '">全部</a>';
            $classFilterLinks .= implode('', array_map(static function (string $item) use ($keyword, $type, $class): string {
                $active = $item === $class ? ' class="is-active"' : '';
                return '<a' . $active . ' href="' . e(path_for('search', ['wd' => $keyword, 'type' => $type, 'class' => $item])) . '">' . e($item) . '</a>';
            }, $searchClasses));
            $filter .= '<div class="filter-row"><strong>类型</strong><div class="filter-options">' . $classFilterLinks . '</div></div>';
        }
        $filter .= '</section>';
        $list = implode('', array_map(static function (array $video): string {
            $score = format_score($video['score'] ?? null);
            $year = trim((string) ($video['year'] ?? ''));
            $meta = array_filter([$year !== '0' ? $year : '', $video['category'] ?? ''], static fn ($value): bool => trim((string) $value) !== '');
            return '<a class="list-item" href="' . e(path_for('detail', ['id' => $video['id']])) . '" title="' . e($video['title']) . '"><img src="' . e($video['poster']) . '" alt="' . e($video['title']) . '" loading="lazy" decoding="async" width="96" height="144" sizes="96px"><span><strong>' . e($video['title']) . '</strong><small>' . e($video['actor']) . '</small><span class="card-meta">' . implode('', array_map(static fn ($value): string => '<span>' . e($value) . '</span>', $meta)) . ($score !== '' ? '<span>' . $score . ' 分</span>' : '') . '</span><em>' . e($video['summary']) . '</em></span></a>';
        }, $videos));
        $sectionHead = $type !== '' ? '<div class="section-head compact"><h2>' . e($type) . '</h2><span>搜索结果</span></div>' : '';
        $emptyState = '<div class="content-empty-state" data-empty-state hidden role="status"><strong>没有找到相关影片</strong><span>换个关键词或清除频道筛选后再试。</span><a href="' . e(path_for('videos')) . '">浏览影片库</a></div>';
        return render_layout($data, '搜索', '<section class="wrap page-title filter-page-title"><span class="eyebrow">搜索结果</span><h1>' . e($keyword !== '' ? $keyword : '全部内容') . '</h1><p>找到 ' . count($videos) . ' 条相关内容。</p></section>' . $filter . '<section class="wrap content-section">' . $sectionHead . '<div class="vod-list" data-empty-container data-empty-item=".list-item">' . $list . $emptyState . '</div></section>');
    }

    if ($route === 'detail') {
        $video = find_video($data, (int) ($query['id'] ?? 1));
        $score = format_score($video['score'] ?? null);
        $remark = trim((string) ($video['remark'] ?? ''));
        $episodes = implode('', array_map(static function (array $episode) use ($video): string {
            return '<a href="' . e(path_for('play', ['id' => $video['id'], 'episode' => $episode['no']])) . '">' . e($episode['name']) . '</a>';
        }, $video['episodes']));

        $actor = (string) ($video['actor'] ?? '') ?: '待更新';
        $actorDetail = strlen($actor) > 90
            ? '<details class="detail-cast"><summary aria-label="展开或收起主演名单"><span class="detail-cast-preview">' . e($actor) . '</span><span class="detail-cast-toggle" aria-hidden="true"></span></summary><p>' . e($actor) . '</p></details>'
            : e($actor);
        $detailHero = '<section class="detail-hero">'
            . '<span class="detail-backdrop" aria-hidden="true"><img src="' . e($video['poster']) . '" alt="" width="380" height="570" decoding="async"></span>'
            . '<div class="wrap detail-grid">'
            . '<div class="detail-poster"><img src="' . e($video['poster']) . '" alt="' . e($video['title']) . '" width="380" height="570" loading="eager" decoding="async" fetchpriority="high" sizes="(max-width: 760px) 116px, 250px">' . ($remark !== '' ? '<span>' . e($remark) . '</span>' : '') . '</div>'
            . '<div class="detail-main detail-panel"><div class="detail-primary">'
            . '<span class="eyebrow">' . e($video['category']) . '</span>'
            . '<h1>' . e($video['title']) . '</h1>'
            . '<p class="detail-meta" aria-label="影片信息"><span>' . e($video['year'] ?: '年份未知') . '</span><span>' . e($video['area']) . '</span><span>' . e($video['class']) . '</span><span>' . e($video['lang']) . '</span></p>'
            . '<div class="detail-actions"><a class="primary-btn" href="' . e(path_for('play', ['id' => $video['id'], 'episode' => 1])) . '">立即播放</a><a class="ghost-btn" href="' . e(path_for('down', ['id' => $video['id']])) . '">下载</a><a class="ghost-btn" href="' . e(path_for('report', ['id' => $video['id']])) . '">报错</a><a class="ghost-btn" href="' . e(path_for('category', ['name' => $video['category']])) . '">同类影片</a></div></div>'
            . '<p class="summary">' . e($video['summary']) . '</p>'
            . '<div class="detail-interactions" aria-label="评分与反馈"><div class="interaction-panel score-panel"><span class="interaction-label">评分</span><strong' . ($score !== '' ? '' : ' class="score-unrated"') . '>' . ($score !== '' ? $score : '暂无评分') . '</strong>' . ($score !== '' ? '<em>/ 10</em>' : '') . '</div><div class="interaction-panel digg-panel"><span class="interaction-label">影片反馈</span><button class="ghost-btn" type="button">顶 <em aria-live="polite">' . e($video['up'] ?? 0) . '</em></button><button class="ghost-btn" type="button">踩 <em aria-live="polite">' . e($video['down'] ?? 0) . '</em></button></div></div>'
            . '<dl class="detail-data"><div><dt>导演</dt><dd>' . e($video['director']) . '</dd></div><div class="detail-data-cast"><dt>主演</dt><dd>' . $actorDetail . '</dd></div><div><dt>热度</dt><dd>' . e($video['hits']) . ' 次</dd></div><div><dt>更新</dt><dd>' . e($video['updated']) . '</dd></div></dl>'
            . '</div></div></section>';
        $episodeSection = '<section class="wrap content-section"><div class="episode-box"><div class="section-head compact"><h2>在线播放</h2><span>' . count($video['episodes']) . ' 集</span></div><div class="episode-grid">' . $episodes . '</div></div></section>';

        $series = '';
        foreach (series_topics($data) as $topic) {
            if (count($topic['videos']) < 2 || !in_array($video['id'], $topic['videoIds'], true)) {
                continue;
            }
            $siblings = array_filter($topic['videos'], static fn ($item) => $item['id'] !== $video['id']);
            $heading = 'series-' . $topic['id'];
            $series .= '<section class="wrap content-section detail-related" aria-labelledby="' . e($heading) . '">'
                . '<div class="section-head"><h2 id="' . e($heading) . '">同系列影片</h2><a href="' . e(path_for('topic', ['id' => $topic['id']])) . '">' . e($topic['title']) . '</a></div>'
                . '<div class="vod-grid compact-grid">' . render_cards($siblings) . '</div></section>';
        }
        return render_layout($data, $video['title'], $detailHero . $episodeSection . $series);
    }

    if ($route === 'copyright') {
        $video = find_video($data, (int) ($query['id'] ?? 1));
        return render_layout($data, '版权提示', '<section class="wrap system-page"><div class="system-box copyright-box"><span class="eyebrow">版权限制</span><h1>当前内容暂不可播放</h1><p>由于版权或地区限制，该内容暂时无法提供播放。你可以返回详情页查看其他信息，或继续浏览片库。</p><div class="detail-actions"><a class="primary-btn" href="' . e(path_for('detail', ['id' => $video['id']])) . '">返回详情</a><a class="ghost-btn" href="' . e(path_for('category')) . '">浏览影片库</a></div></div></section>');
    }

    if ($route === 'down') {
        $video = find_video($data, (int) ($query['id'] ?? 1));
        $downloads = implode('', array_map(static function (array $episode) use ($video): string {
            return '<a href="' . e(path_for('play', ['id' => $video['id'], 'episode' => $episode['no']])) . '"><strong>' . e($episode['name']) . '</strong><span>点击下载</span></a>';
        }, $video['episodes']));

        return render_layout($data, $video['title'] . ' 下载', '<section class="wrap page-title"><span class="eyebrow">下载</span><h1>' . e($video['title']) . '</h1><p>选择下载线路后请按站点提示完成保存。</p></section><section class="wrap content-section"><div class="episode-box download-box"><div class="section-head compact"><h2>本地预览-下载</h2><span>' . count($video['episodes']) . ' 个文件</span></div><div class="download-list">' . $downloads . '</div></div></section>');
    }

    if ($route === 'play') {
        $video = find_video($data, (int) ($query['id'] ?? 1));
        $episodeNo = (int) ($query['episode'] ?? 1);
        $episode = find_episode($video, $episodeNo);

        return render_player_preview($data, $video, $episode, '正在播放');
    }

    if ($route === 'player') {
        $video = find_video($data, (int) ($query['id'] ?? 1));
        $episodeNo = (int) ($query['episode'] ?? 1);
        $episode = find_episode($video, $episodeNo);

        return render_player_preview($data, $video, $episode, '试看播放', true);
    }

    $hot = sort_videos($data['videos'], 'hot');
    $currentYear = date('Y');
    $currentYearVideos = filter_videos($data, null, null, null, $currentYear);
    $currentYearData = $data;
    $currentYearData['videos'] = $currentYearVideos;
    $rankVideos = array_slice(sort_videos($currentYearVideos, 'hot'), 0, 5);
    $rank = implode('', array_map(static function (array $video, int $index): string {
        $score = format_score($video['score'] ?? null);
        $year = trim((string) ($video['year'] ?? ''));
        $meta = implode(' · ', array_filter([$year !== '0' ? $year : '', $video['category'] ?? ''], static fn ($value): bool => trim((string) $value) !== ''));
        return '<a class="rank-item" href="' . e(path_for('detail', ['id' => $video['id']])) . '" title="' . e($video['title']) . '" data-rank-item data-rank-title="' . e($video['title']) . '" data-rank-meta="' . e($meta) . '" data-rank-score="' . $score . '" data-rank-pic="' . e($video['poster']) . '"><span class="rank-thumb"><img src="' . e($video['poster']) . '" alt="' . e($video['title']) . '" width="112" height="84" loading="lazy" decoding="async" sizes="72px"><span class="rank-index">' . ($index + 1) . '</span></span><span class="rank-body"><strong>' . e($video['title']) . '</strong><em class="rank-meta">' . e($meta) . '</em></span>' . ($score !== '' ? '<span class="rank-score">' . $score . '</span>' : '') . '</a>';
    }, $rankVideos, array_keys($rankVideos)));

    $preferredTabs = ['电影', '剧集', '电视剧', '综艺', '动漫', '纪录', '纪录片', '直播'];
    $homeTabs = [
        ['key' => 'all', 'label' => '推荐', 'videos' => array_slice(sort_videos($currentYearVideos, 'latest'), 0, 6)],
    ];
    $tabIndex = 0;

    foreach ($preferredTabs as $category) {
        if (!in_array($category, $data['categories'], true)) {
            continue;
        }

        $tabIndex += 1;
        $homeTabs[] = [
            'key' => 'category-' . $tabIndex,
            'label' => $category,
            'videos' => array_slice(sort_videos(filter_videos($currentYearData, $category), 'latest'), 0, 6),
        ];
    }

    $tabLinks = '<nav class="home-shelf-tabs" role="tablist" aria-label="最新分类">';
    $tabRails = '';
    foreach ($homeTabs as $index => $tab) {
        $active = $index === 0 ? ' class="is-active"' : '';
        $selected = $index === 0 ? 'true' : 'false';
        $tabIndexValue = $index === 0 ? '0' : '-1';
        $tabLinks .= '<button type="button" data-home-tab="' . e($tab['key']) . '" role="tab" aria-selected="' . $selected . '" aria-controls="latest-panel-' . e($tab['key']) . '" tabindex="' . $tabIndexValue . '"' . $active . '>' . e($tab['label']) . '</button>';
        $tabRails .= render_home_latest_panel($tab['key'], $tab['videos'], $index === 0);
    }
    $tabLinks .= '</nav>';

    $latestShelf = '<section class="wrap home-shelf home-shelf-latest" aria-label="本年最新上线"><div class="home-shelf-head"><span class="shelf-title"><small>NEW THIS YEAR</small><h2>本年最新上线</h2></span>' . $tabLinks . '<a class="home-shelf-more" href="' . e(path_for('category')) . '">全部影片</a></div>' . $tabRails . '</section>';
    $hotUrl = path_for('category', ['sort' => 'hot']);
    $channelCategories = array_slice(array_values(array_filter($preferredTabs, static fn (string $category): bool => in_array($category, $data['categories'], true))), 0, 4);
    $channelCodes = ['FILM', 'SERIES', 'SHOW', 'ANIME'];
    $channelDescriptions = ['银幕精选', '追剧现场', '轻松时刻', '次元放映'];
    $genreDock = '<nav class="wrap genre-dock" aria-label="频道快捷入口"><a class="genre-chip genre-chip-featured" data-channel="TOP" href="' . e($hotUrl) . '"><span>热播榜</span><small>全站热度</small></a>';
    foreach ($channelCategories as $index => $category) {
        $genreDock .= '<a class="genre-chip" data-channel="' . e($channelCodes[$index]) . '" href="' . e(path_for('category', ['name' => $category])) . '"><span>' . e($category) . '</span><small>' . e($channelDescriptions[$index]) . '</small></a>';
    }
    $genreDock .= '<a class="genre-chip" data-channel="NEW" href="' . e(path_for('category')) . '"><span>今日更新</span><small>刚刚上线</small></a></nav>';
    $rankEmptyHidden = $rankVideos === [] ? '' : ' hidden';
    $continueShelf = '<section class="wrap home-shelf home-continue" data-home-continue hidden aria-labelledby="homeContinueTitle"><div class="home-shelf-head"><span class="shelf-title"><small>KEEP WATCHING</small><h2 id="homeContinueTitle">继续观看</h2></span><a class="home-shelf-more" href="' . e(path_for('history')) . '">全部记录</a></div><div class="home-continue-rail" data-home-continue-list aria-live="polite"></div></section>';
    $rankEmpty = '<div class="home-empty-state home-rank-empty" data-home-empty-state' . $rankEmptyHidden . ' role="status"><strong>本年度暂无上榜内容</strong><span>新内容产生热度后会显示在这里。</span><a href="' . e(path_for('category')) . '">浏览全部影片</a></div>';
    $content = '<h1 class="sr-only">' . e($data['siteName']) . '首页</h1><section class="hero" data-home-gsap-src="/template/pingfangvideo/js/gsap.min.js?v=3.15.0"><div class="wrap hero-grid">' . render_hero_carousel($data, $hot) . '<div class="hero-rank" data-rank-react-root data-rank-more-url="' . e($hotUrl) . '"><div class="section-head compact"><span class="rank-heading"><small>TOP 05</small><h2>年度热度榜</h2></span><a class="rank-refresh" href="' . e($hotUrl) . '">查看更多</a></div><div class="rank-list" data-rank-react-list data-home-empty-container data-empty-item=".rank-item">' . $rank . $rankEmpty . '</div></div></div></section>' . $genreDock . $continueShelf . $latestShelf;

    return render_layout($data, '首页', $content);
}
