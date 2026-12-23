import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

async function blockExternalResources(page: Page) {
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (url.startsWith("http://127.0.0.1:5173/index.php/pingfangdevice/sourceQuality")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: 1,
          msg: "ok",
          data: {
            vod_id: 1,
            nid: 1,
            checked_at: 1_785_280_000,
            cached: false,
            recommended_sid: 1,
            sources: [
              {
                sid: 1,
                from: "测试线路",
                nid: 1,
                episode_name: "正片",
                status: "available",
                available: true,
                http_code: 200,
                latency_ms: 120,
                speed_kbps: 5600,
                sample_count: 3,
                tested_width: 1920,
                tested_height: 1080,
                max_width: 1920,
                max_height: 1080,
                resolution_basis: "manifest",
                variant_bandwidth_kbps: 6200,
                variant_codecs: "avc1.640028",
                fallback_used: false,
                quality_rank: 1,
                recommended: true,
                message: "可用"
              }
            ]
          }
        })
      });
      return;
    }
    if (url.startsWith("http://127.0.0.1:5173") || url.startsWith("data:")) {
      await route.continue();
      return;
    }
    await route.abort("blockedbyclient");
  });
}

function observeBrowserErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("ERR_BLOCKED_BY_CLIENT")) errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function expectNoOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);
}

test("home, catalog, and detail content is visible before JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL: "http://127.0.0.1:5173", locale: "zh-CN" });
  try {
    const page = await context.newPage();
    await blockExternalResources(page);
    for (const [path, selector, title] of [
      ["/", ".hero-carousel .is-active .banner-copy strong", "云端回声"],
      ["/videos", "#mainContent h1", "影片库"],
      ["/categories", "#mainContent h1", "视频分类"],
      ["/category/42", "#mainContent h1", "电影"],
      ["/search?wd=云端", ".vod-list .list-item strong", "云端回声"],
      ["/rankings/yearly", "#mainContent h1", "年度热度榜"],
      ["/topics", "#mainContent h1", "系列专题"],
      ["/topics/1", "#mainContent h1", "回声档案系列"],
      ["/vod/1", ".detail-main h1", "云端回声"],
      ["/vod/1", ".detail-related .vod-card strong", "午夜档案"]
    ]) {
      const response = await page.goto(path, { waitUntil: "domcontentloaded" });
      expect(response?.status()).toBe(200);
      await expect(page.locator(selector)).toBeVisible();
      await expect(page.locator(selector)).toHaveText(title);
    }
    await page.goto("/?from=share");
    await page.getByRole("group", { name: "最新分类" }).getByRole("button", { name: "电影" }).click();
    await expect(page).toHaveURL(/from=share&latest=category-1#latest$/);
    await expect(page.locator("#latest-panel-category-1")).toBeVisible();
    await page.setViewportSize({ width: 412, height: 823 });
    await page.goto("/videos");
    await expect(page.locator(".filter-mobile-toolbar")).toBeHidden();
    await expect(page.getByRole("link", { name: "重置筛选" })).toBeVisible();
    await expectNoOverflow(page);
  } finally {
    await context.close();
  }
});

test("mobile catalog keeps the first film in place during hydration", async ({ page }) => {
  await blockExternalResources(page);
  await page.setViewportSize({ width: 412, height: 823 });
  let resumeScripts!: () => void;
  const scripts = new Promise<void>((resolve) => {
    resumeScripts = resolve;
  });
  await page.route("**/_next/static/**/*.js*", async (route) => {
    await scripts;
    await route.continue();
  });
  const filter = page.getByRole("button", { name: "筛选", exact: true });
  const film = page.locator("#mainContent .vod-card").first();
  const top = () => film.evaluate((card) => card.getBoundingClientRect().top);
  let initialTop: number;
  try {
    await page.goto("/videos", { waitUntil: "commit" });
    await expect(filter).toBeDisabled();
    await expect(film).toBeInViewport();
    await expect(film.locator("img")).toHaveAttribute("fetchpriority", "high");
    await expect(page.locator("#mainContent .vod-card img").nth(1)).toHaveAttribute("loading", "lazy");
    initialTop = await top();
  } finally {
    resumeScripts();
  }
  await expect(filter).toBeEnabled();
  expect(await top()).toBeCloseTo(initialTop, 0);
});

test("old public URLs redirect once and retired outputs return HTTP 410", async ({ request }) => {
  for (const path of ["/index.php/vod/play/id/1/sid/2/nid/3.html", "/vodplay/1-2-3.html"]) {
    for (const method of ["GET", "HEAD"] as const) {
      const legacy = method === "GET" ? await request.get(path, { maxRedirects: 0 }) : await request.head(path, { maxRedirects: 0 });
      expect(legacy.status()).toBe(301);
      expect(new URL(legacy.headers().location, "http://127.0.0.1:5173").pathname).toBe("/watch/1/2/3");
    }
  }

  expect((await request.get("/qixi", { maxRedirects: 0 })).status()).toBe(404);
  for (const [path, target] of [
    ["/index.php/topic/index/page/1.html", "/topics"],
    ["/index.php/topic/detail/id/1.html", "/topics/1"],
    ["/index.php/label/games.html", "/games"],
    ["/index.php/label/game-2048.html", "/games/2048"],
    ["/index.php/label/game-blockrain.html", "/games/blockrain"],
    ["/index.php/label/game-bamboo-cicada.html", "/games/bamboo-cicada"],
    ["/index.php/label/game-gomoku.html?room=abc234", "/games/gomoku?room=ABC234"],
    ["/index.php/label/game-drawguess.html?room=XYZ789", "/games/drawguess?room=XYZ789"]
  ]) {
    const legacy = await request.get(path, { maxRedirects: 0 });
    expect(legacy.status()).toBe(301);
    const location = new URL(legacy.headers().location, "http://127.0.0.1:5173");
    expect(`${location.pathname}${location.search}`).toBe(target);
  }

  const bambooCicada = await request.get("/games/bamboo-cicada", { maxRedirects: 0 });
  expect(bambooCicada.status()).toBe(308);
  expect(bambooCicada.headers().location).toBe("https://imsai.top/");

  const malformedPlayback = await request.get("/vodplay/1-2-%2F%2Fevil%2Eexample.html", { maxRedirects: 0 });
  expect(malformedPlayback.status()).not.toBe(301);
  expect(malformedPlayback.headers().location).toBeUndefined();

  const legacyPlaybackPost = await request.post("/index.php/vod/play/id/1/sid/2/nid/3.html", { maxRedirects: 0 });
  expect(legacyPlaybackPost.status()).toBe(200);
  expect(legacyPlaybackPost.headers()["content-type"]).toContain("text/html");

  for (const path of ["/index.php/actor/detail/id/1.html", "/register", "/forgot-password", "/index.php/user/reg.html", "/index.php/user/findpass.html"]) {
    const retired = await request.get(path, { maxRedirects: 0 });
    expect(retired.status()).toBe(410);
    expect(await retired.text()).toBe("Gone");
  }
});

test("clean content routes refresh and anonymous history stays in the browser", async ({ page }) => {
  await blockExternalResources(page);
  const browserErrors = observeBrowserErrors(page);
  const routes = [
    ["/", "平方影视首页"],
    ["/videos", "影片库"],
    ["/category/42", "电影"],
    ["/search?wd=云端", "云端"],
    ["/vod/1", "云端回声"],
    ["/topics", "系列专题"],
    ["/topics/1", "回声档案系列"],
    ["/watch/1/1/101", "云端回声 正片"],
    ["/trial/1/1/101", "云端回声 正片"],
    ["/history", "本地时间轴"]
  ];

  for (const [path, heading] of routes) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    expect(page.url()).not.toContain("index.php");
  }

  await page.evaluate(() => {
    window.localStorage.setItem(
      "pingfang_history",
      JSON.stringify([
        {
          id: "1",
          name: "云端回声",
          url: "/watch/1/1/101",
          progress: "正片 · 已看到 10:00",
          positionSeconds: 600,
          durationSeconds: 1200,
          time: "2026-07-24T10:00:00Z"
        }
      ])
    );
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "继续观看" })).toBeVisible();
  await expect(page.locator(".home-continue-card").first()).toHaveAttribute("href", "/watch/1/1/101");
  await expect(page.getByRole("progressbar", { name: "云端回声观看进度 50%" })).toHaveAttribute("aria-valuenow", "50");
  await expect(page.getByText("剩余 10 分钟")).toBeVisible();
  expect(browserErrors).toEqual([]);
});

test("series links, mobile filters and episode selection follow the template", async ({ page }) => {
  await blockExternalResources(page);
  await page.goto("/categories");
  await page.locator('.category-tile[href="/topics"]').click();
  await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveText("专题");
  await page.getByRole("link", { name: "回声档案系列 可见 2 部" }).click();
  await expect(page.locator(".vod-card strong")).toHaveText(["午夜档案", "云端回声"]);
  await page.locator('.vod-card[href="/vod/1"]').click();
  const series = page.getByRole("region", { name: "回声档案系列" });
  await expect(series.locator(".vod-card")).toHaveCount(1);
  await expect(series.locator(".vod-card")).toHaveAttribute("href", "/vod/4");
  await series.getByRole("link", { name: "回声档案系列" }).click();
  await expect(page).toHaveURL(/\/topics\/1$/);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoOverflow(page);
  await page.getByRole("button", { name: "展开导航" }).click();
  await expect(page.locator('.mobile-drawer-links [aria-current="page"]')).toHaveText("专题");
  await page.getByRole("link", { name: "专题", exact: true }).click();
  await expect(page.getByRole("heading", { name: "系列专题" })).toBeVisible();
  await expectNoOverflow(page);
  await page.goto("/videos");
  await page.getByRole("button", { name: "筛选", exact: true }).click();
  const filters = page.getByRole("dialog", { name: "筛选内容" });
  await filters.getByText("更多筛选").click();
  await filters.getByRole("link", { name: "Y", exact: true }).click();
  await expect(page).toHaveURL(/letter=Y/);
  await expect(filters).not.toBeVisible();
  await page.getByRole("button", { name: "筛选", exact: true }).click();
  await expect(filters.getByRole("link", { name: "Y", exact: true })).toHaveClass(/is-active/);
  await expect(filters.getByRole("link", { name: "Y", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".filter-mobile-trigger em")).toHaveText("1");
  await expect(page.locator(".filter-mobile-summary")).toHaveText("Y");
  await filters.getByRole("button", { name: "查看结果" }).click();
  await expect(filters).not.toBeVisible();
  await page.getByRole("button", { name: "筛选", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(filters).not.toBeVisible();
  await page.goto("/watch/2/1/201");
  await page.getByRole("button", { name: "自动连播：开" }).click();
  await page.getByRole("button", { name: "选集", exact: true }).click();
  const episodes = page.getByRole("dialog", { name: "播放选集" });
  await expect(episodes.locator('[aria-current="page"]')).toHaveAttribute("href", "/watch/2/1/201");
  await episodes.locator('a[href="/watch/2/1/202"]').click();
  await expect(page).toHaveURL(/\/watch\/2\/1\/202$/);
  await expect(episodes).not.toBeVisible();
  await expect(page.getByRole("button", { name: "自动连播：关" })).toBeVisible();
  await page.goto("/trial/2/1/201");
  await page.getByRole("button", { name: "选集", exact: true }).click();
  await expect(episodes.locator('a[href="/trial/2/1/202"]')).toBeVisible();
  await expectNoOverflow(page);
});

test("immersive dark persists and carousel progress controls autoplay", async ({ page }) => {
  await blockExternalResources(page);
  await page.goto("/");
  await page.getByRole("button", { name: "主题" }).click();
  await page.getByRole("button", { name: "沉浸黑" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "immersive-dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "immersive-dark");
  const ring = page.locator(".banner-countdown circle:last-child");
  await expect(ring).toHaveCSS("animation-play-state", "running");
  await expect(ring).toHaveCSS("animation-duration", "5.2s");
  const current = page.locator(".hero-slide.is-active strong");
  const first = await current.textContent();
  await page.getByRole("button", { name: "暂停自动轮播" }).click();
  await expect(ring).toHaveCSS("animation-play-state", "paused");
  await page.getByRole("button", { name: "继续自动轮播" }).click();
  await expect(ring).toHaveCSS("animation-play-state", "running");
  await ring.evaluate((circle) => circle.getAnimations()[0].finish());
  await expect(current).not.toHaveText(first!);
  await page.getByRole("tablist", { name: "轮播分页" }).getByRole("tab").nth(1).press("Home");
  await expect(current).toHaveText(first!);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("button", { name: "自动轮播已关闭" })).toBeDisabled();
  await expect(ring).toHaveCount(0);
});

test("catalog filters, playback completion and system routes keep their behavior", async ({ page }) => {
  await blockExternalResources(page);
  const browserErrors = observeBrowserErrors(page);

  await page.goto("/videos");
  const sortRow = page.locator(".filter-row").filter({ hasText: "排序" });
  await sortRow.getByRole("link", { name: "最热", exact: true }).click();
  await expect(page).toHaveURL(/\/videos\?sort=hot$/);
  await expect(page.getByText(/按最热排序/)).toBeVisible();

  await page.goto("/watch/2/1/201");
  await expect(page.getByRole("button", { name: "自动连播：开" })).toHaveAttribute("aria-pressed", "true");
  await page.locator(".player-shell video").dispatchEvent("ended");
  await expect(page).toHaveURL(/\/watch\/2\/1\/202$/);

  await expect(page.locator('.player-toolbar a[rel="prev"]')).toHaveAttribute("href", "/watch/2/1/201");
  await expect(page.locator('.player-toolbar a[rel="next"]')).toHaveAttribute("href", "/watch/2/1/203");
  await page.locator(".player-shell video").dispatchEvent("ended");
  await expect(page).toHaveURL(/\/watch\/2\/1\/203$/);
  await expect(page.locator('.player-toolbar a[rel="prev"]')).toHaveAttribute("href", "/watch/2/1/202");
  await expect(page.locator('.player-toolbar a[rel="next"]')).toHaveCount(0);
  await page.locator(".player-shell video").dispatchEvent("ended");
  await expect(page).toHaveURL(/\/watch\/2\/1\/203$/);

  await page.goto("/status?title=安全跳转&to=https%3A%2F%2Fevil.example&delay=2");
  await expect(page.getByRole("heading", { name: "系统提示" })).toBeVisible();
  await expect(page.getByRole("link", { name: "立即前往" })).toHaveAttribute("href", "/");
  await page.getByRole("button", { name: "取消自动跳转" }).click();
  await expect(page.getByText(/秒后安全跳转/)).toHaveCount(0);

  const notFoundResponse = await page.goto("/this-route-does-not-exist");
  expect(notFoundResponse?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "页面不存在" })).toBeVisible();
  expect(browserErrors.filter((error) => !error.includes("status of 404"))).toEqual([]);
});

test("detail poster matches the desktop panel height without manual rating controls", async ({ page }) => {
  await blockExternalResources(page);
  const browserErrors = observeBrowserErrors(page);

  for (const width of [761, 920, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/vod/1");
    await expect(page.getByRole("heading", { name: "云端回声", exact: true })).toBeVisible();
    await page.getByRole("region", { name: "播放选集" }).scrollIntoViewIfNeeded();
    await expect(page.getByText(/检测完成：1\/1 条已检测线路可用；推荐 测试线路/)).toBeVisible();
    await expect(page.locator(".source-quality-result")).toContainText("推荐 · 可用");
    await expect(page.locator(".score-summary")).toContainText("评分8.8");
    await expect(page.locator(".detail-poster")).toHaveClass(/is-image-missing/);
    expect(await page.locator(".detail-poster").evaluate((element) => getComputedStyle(element).backgroundImage)).toMatch(
      /\/_next\/static\/media\/lazyload\.[^"/]+\.webp/
    );
    await expect(page.getByText("我的评分", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "评分", exact: true })).toHaveCount(0);

    const poster = await page.locator(".detail-poster").boundingBox();
    const panel = await page.locator(".detail-panel").boundingBox();
    expect(poster).not.toBeNull();
    expect(panel).not.toBeNull();
    expect(Math.abs((poster?.height ?? 0) - (panel?.height ?? 0))).toBeLessThanOrEqual(1);
    await expectNoOverflow(page);

    if (width === 920) {
      await page.locator(".detail-panel > *").evaluateAll((elements) => elements.forEach((element) => element.setAttribute("hidden", "")));
      const compactPoster = await page.locator(".detail-poster").boundingBox();
      const compactPanel = await page.locator(".detail-panel").boundingBox();
      expect(Math.abs((compactPoster?.height ?? 0) - (compactPanel?.height ?? 0))).toBeLessThanOrEqual(1);
    }
  }

  for (const width of [390, 760]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/vod/1");
    await expect(page.getByRole("heading", { name: "云端回声", exact: true })).toBeVisible();
    const poster = await page.locator(".detail-poster").boundingBox();
    expect(poster).not.toBeNull();
    expect(Math.abs((poster?.height ?? 0) / (poster?.width ?? 1) - 1.5)).toBeLessThanOrEqual(0.01);
    await expectNoOverflow(page);
  }

  expect(browserErrors).toEqual([]);
});

test("master themes and member games keep their React behavior", async ({ page }) => {
  await blockExternalResources(page);
  const browserErrors = observeBrowserErrors(page);

  await page.goto("/");
  await page.getByRole("button", { name: "主题" }).click();
  await page.getByRole("button", { name: "复古终端" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "digital-particles");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "digital-particles");
  await page.getByRole("button", { name: "主题" }).click();
  await page.getByRole("button", { name: "像素蛙" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "pixel-frog");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "pixel-frog");

  await page.goto("/games/gomoku?room=ABC234");
  await expect(page.getByRole("heading", { name: "登录后才能联机对弈" })).toBeVisible();
  await expect(page.getByTitle("联机五子棋游戏区域")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "前往登录" })).toHaveAttribute("href", "/login?from=%2Fgames%2Fgomoku%3Froom%3DABC234");

  await page.goto("/login?from=%2Fgames%2F2048");
  await page.getByLabel("账号").fill("demo");
  await page.locator('input[name="password"]').fill("demo123");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await expect(page).toHaveURL(/\/games\/2048$/);
  await expect(page.getByTitle("2048游戏区域")).toBeVisible();
  await expect(page.locator('iframe[data-game-runtime="2048"]')).toHaveAttribute("sandbox", /allow-scripts/);

  await page.goto("/games");
  await expect(page.getByRole("link", { name: "官方试玩" })).toHaveAttribute("href", "https://imsai.top/");
  await expect(page.getByRole("link", { name: "官方试玩" })).toHaveAttribute("target", "_blank");
  await expect(page.getByRole("link", { name: "官方项目 · GitHub" })).toHaveAttribute("href", "https://github.com/imsai-sh/zhuzhiliao");
  await expect(page.locator('iframe[data-game-runtime="bamboo-cicada"]')).toHaveCount(0);

  expect(browserErrors).toEqual([]);
});

test("detail keeps the selected episode when probing fails and login returns to the same page", async ({ page }) => {
  await blockExternalResources(page);
  await page.route("**/index.php/pingfangdevice/sourceQuality", (route) => route.fulfill({ json: { code: 1004, msg: "线路检测失败", data: null } }));
  await page.goto("/vod/2?entry=library");
  await page.getByRole("region", { name: "播放选集" }).scrollIntoViewIfNeeded();
  await page.getByLabel("测速集数").selectOption("2");
  await expect(page.locator(".source-quality-summary")).toContainText("线路检测失败");
  await expect(page.locator(".detail-actions .primary-btn")).toHaveAttribute("href", "/watch/2/1/202");
  await page.getByRole("link", { name: "登录", exact: true }).click();
  await expect(page).toHaveURL(/\/login\?from=%2Fvod%2F2%3Fentry%3Dlibrary$/);
  await page.getByLabel("账号").fill("demo");
  await page.locator('input[name="password"]').fill("demo123");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await expect(page).toHaveURL(/\/vod\/2\?entry=library$/);
});

test("account writes cover selection, deletion, comments, devices and logout", async ({ page }) => {
  await blockExternalResources(page);
  const browserErrors = observeBrowserErrors(page);

  await page.goto("/login");
  await page.getByLabel("账号").fill("demo");
  await page.locator('input[name="password"]').fill("demo123");
  await page.getByRole("button", { name: "登录", exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);

  await page.goto("/vod/1");
  await page.getByRole("button", { name: "收藏", exact: true }).click();
  await expect(page.getByRole("button", { name: "已收藏", exact: true })).toBeDisabled();
  await page.goto("/account/favorites");
  await page.getByLabel("选择收藏记录 云端回声").check();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "删除选中" }).click();
  await expect(page.getByText("还没有收藏", { exact: true })).toBeVisible();

  const historyResult = await page.evaluate(async () => {
    const session = await fetch("/react-api.php?action=session").then((response) => response.json());
    const response = await fetch("/react-api.php?action=history.save", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CSRF-Token": session.data.csrfToken },
      body: JSON.stringify({
        vodId: "1",
        sourceId: "1",
        episodeId: "101",
        positionSeconds: 42,
        durationSeconds: 120,
        checkpointAtMs: Date.now()
      })
    });
    const playback = await fetch("/react-api.php?action=playback&vod_id=1&source_id=1&episode_id=101").then((result) => result.json());
    return { status: response.status, resumePositionSeconds: playback.data.resumePositionSeconds };
  });
  expect(historyResult).toEqual({ status: 200, resumePositionSeconds: 42 });
  await page.goto("/account/history");
  await page.getByLabel("选择播放记录 云端回声").check();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "删除选中" }).click();
  await expect(page.getByText("暂无播放记录", { exact: true })).toBeVisible();

  await page.goto("/comments/1/1");
  await page.getByLabel("评论内容").fill("React E2E 评论");
  await page.getByRole("button", { name: "提交评论" }).click();
  await expect(page.getByText("React E2E 评论", { exact: true })).toBeVisible();

  await page.goto("/account/devices");
  const revoke = page.getByRole("button", { name: "撤销" });
  await expect(revoke).toHaveCount(1);
  const before = await page.locator(".device-card").count();
  const details = page.locator(".device-card details").first();
  await expect(details).not.toHaveAttribute("open", "");
  await details.getByText("设备详情").click();
  await expect(details.getByText(/客户端：/)).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await revoke.click();
  await expect(page.locator(".device-card")).toHaveCount(before - 1);
  await expect(details.getByText(/客户端：/)).toBeVisible();

  await page.goto("/account");
  await page.getByRole("button", { name: "退出登录" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?from=%2Faccount$/);
  expect(browserErrors).toEqual([]);
});

test("responsive boundaries keep navigation usable without horizontal overflow", async ({ page }) => {
  await blockExternalResources(page);
  const browserErrors = observeBrowserErrors(page);
  await page.goto("/");
  await page.evaluate(() => {
    window.localStorage.setItem(
      "pingfang_history",
      JSON.stringify([
        {
          id: "1",
          name: "响应式续播记录",
          url: "/watch/1/1/101",
          progress: "正片 · 已看到 10:00",
          positionSeconds: 600,
          durationSeconds: 1200,
          time: "2026-07-24T10:00:00Z"
        }
      ])
    );
  });

  for (const width of [320, 390, 1100, 1180, 1181, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "平方影视首页" })).toBeVisible();
    await expect(page.getByRole("progressbar", { name: "响应式续播记录观看进度 50%" })).toBeVisible();
    await expectNoOverflow(page);
    await page.goto("/videos");
    await expect(page.getByRole("heading", { name: "影片库" })).toBeVisible();
    await expectNoOverflow(page);

    if (width <= 390) {
      await page.getByRole("button", { name: "展开导航" }).click();
      await expect(page.getByRole("dialog", { name: "分类导航" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("button", { name: "展开导航" })).toHaveAttribute("aria-expanded", "false");
    }
  }

  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/games");
    await expect(page.getByRole("heading", { name: "登录后开启游戏大厅" })).toBeVisible();
    await expectNoOverflow(page);
  }

  expect(browserErrors).toEqual([]);
});

test("slow filters keep the current grid and header search navigates without a document reload", async ({ page }) => {
  await blockExternalResources(page);
  const errors = observeBrowserErrors(page);
  await page.goto("/videos");
  const firstFilm = page.locator(".vod-grid .vod-card strong").first();
  const previous = await firstFilm.innerText();
  let resume!: () => void;
  const pending = new Promise<void>((resolve) => {
    resume = resolve;
  });
  let requests = 0;
  await page.route("**/react-api.php*", async (route) => {
    const params = new URL(route.request().url()).searchParams;
    if (params.get("action") === "content" && params.get("sort") === "hot") {
      requests++;
      await pending;
    }
    await route.continue();
  });
  try {
    await page.getByRole("link", { name: "最热", exact: true }).first().click();
    await expect(page.locator(".content-boundary-result")).toHaveAttribute("aria-busy", "true");
    await expect(firstFilm).toHaveText(previous);
    await expect(firstFilm).toBeVisible();
  } finally {
    resume();
  }
  await expect(page.locator(".content-boundary-result")).toHaveAttribute("aria-busy", "false");
  expect(requests).toBe(1);
  const header = await page.locator(".site-header").elementHandle();
  await page.locator("#reactGlobalSearch").fill("   ");
  await page.locator("#reactGlobalSearch").press("Enter");
  await expect(page.locator("#reactGlobalSearch")).toHaveAttribute("aria-invalid", "true");
  await page.locator("#reactGlobalSearch").fill("  云端  ");
  await page.locator("#reactGlobalSearch").press("Enter");
  await expect(page.locator(".vod-list .list-item strong")).toHaveText("云端回声");
  expect(new URL(page.url()).searchParams.get("wd")).toBe("云端");
  await expect(page.locator("#reactGlobalSearch")).toHaveValue("云端");
  expect(await header!.evaluate((element) => element.isConnected)).toBe(true);
  await page.goBack();
  await expect(page).toHaveURL(/sort=hot/);
  await expect(page.locator(".vod-grid")).toBeVisible();
  expect(errors).toEqual([]);
});

test("the next banner loads before switching and a late image cannot undo a newer selection", async ({ page }) => {
  await blockExternalResources(page);
  let resume!: () => void;
  const pending = new Promise<void>((resolve) => {
    resume = resolve;
  });
  const images: string[] = [];
  await page.route("**/*wide/1280/720", async (route) => {
    images.push(route.request().url());
    if (images.length === 2) await pending;
    await route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="800"><rect width="400" height="800" fill="navy"/></svg>'
    });
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const carousel = page.locator(".hero-carousel");
  const tabs = carousel.getByRole("tab");
  try {
    await expect.poll(() => images.length).toBe(2);
    // A vertical fallback for a wide asset must not change the layout chosen in the HTML.
    await expect(carousel.locator(".hero-slide").first()).toHaveAttribute("data-banner-layout", "backdrop");
    await page.getByRole("button", { name: "暂停自动轮播" }).click();
    await tabs.nth(1).click();
    await expect(carousel).toHaveAttribute("aria-busy", "true");
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
    await tabs.nth(2).click();
    await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
  } finally {
    resume();
  }
  await expect(page.locator(".hero-slide").nth(1)).toHaveAttribute("data-banner-bg-ready", "true");
  await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".hero-slide.is-active .banner-priority-image")).toBeVisible();
});

test("touch highlights follow the contact and respect reduced motion", async ({ page }) => {
  await blockExternalResources(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/videos");
  const trigger = page.locator(".filter-mobile-trigger");
  await expect(trigger).toBeEnabled();
  const touch = { pointerType: "touch", isPrimary: true, clientX: 56, clientY: 220 };
  await trigger.dispatchEvent("pointerdown", touch);
  await expect(page.locator(".touch-glass")).toBeVisible();
  await trigger.dispatchEvent("pointercancel", touch);
  await expect(page.locator(".touch-glass")).toBeHidden();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await trigger.dispatchEvent("pointerdown", touch);
  await expect(page.locator(".touch-glass")).toBeHidden();
  await expect(page.locator(".header-inner")).toHaveCSS("animation-name", "none");
});

test("legacy home tab links, keyboard navigation and browser history agree", async ({ page }) => {
  await blockExternalResources(page);
  let resume!: () => void;
  const scripts = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.route("**/_next/static/**/*.js*", async (route) => {
    await scripts;
    await route.continue();
  });
  try {
    await page.goto("/?latest=category-1&from=share", { waitUntil: "commit" });
    await expect(page.getByRole("group", { name: "最新分类" }).getByRole("button", { name: "电影" })).toHaveAttribute("aria-current", "page");
  } finally {
    resume();
  }
  const tabs = page.getByRole("tablist", { name: "最新分类" });
  const movie = tabs.getByRole("tab", { name: "电影" });
  await expect(movie).toHaveAttribute("aria-selected", "true");
  await movie.press("Home");
  await expect(tabs.getByRole("tab", { name: "推荐" })).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/\?from=share$/);
  await movie.click();
  await expect(movie).toHaveAttribute("aria-selected", "true");
  await page.goBack();
  await expect(tabs.getByRole("tab", { name: "推荐" })).toHaveAttribute("aria-selected", "true");
  await page.goBack();
  await expect(movie).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#latest-panel-category-1")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 680 });
  await page.evaluate(() => window.scrollTo({ top: 220, behavior: "instant" }));
  await expect(page.locator(".site-header")).toHaveClass(/is-compact/);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(page.locator(".site-header")).not.toHaveClass(/is-compact/);
});
