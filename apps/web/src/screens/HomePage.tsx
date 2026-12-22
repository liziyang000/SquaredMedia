"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "../app/routing";

import { homeApi } from "../api/deferred";
import type { AccountHistoryEntry, HomeApi, HomeCardVideo, HomeCategory, HomeData, HomeHeroVideo } from "../api";
import { useAccount } from "../app/AccountContext";
import { Artwork, artworkSource, ScoreBadge } from "../components/PagePrimitives";
import { DunhuangCaisson } from "../components/DunhuangCaisson";
import { readLocalHistory } from "../localHistory";
import type { LocalHistoryEntry } from "../localHistory";

type BannerImageState = "poster" | "backdrop" | "missing";

// Existing shared home links use the template's fixed slots, even when a category is hidden.
const latestSlots = ["42", "47", "48", "57", "111"];

const channelDetails = new Map([
  ["电影", { code: "FILM", description: "银幕精选" }],
  ["电视剧", { code: "SERIES", description: "追剧现场" }],
  ["剧集", { code: "SERIES", description: "追剧现场" }],
  ["综艺", { code: "SHOW", description: "轻松时刻" }],
  ["动漫", { code: "ANIME", description: "次元放映" }]
]);

function buildHomeView(data: HomeData) {
  const latestByCategory = new Map(data.latestByCategory.map((group) => [group.categoryId, group.videos]));
  const tabs = [
    { id: "all", label: "推荐", videos: data.latest },
    ...data.categories.map((category) => ({
      id: latestSlots.includes(category.id) ? `category-${latestSlots.indexOf(category.id) + 1}` : `type-${category.id}`,
      label: category.name,
      videos: latestByCategory.get(category.id) ?? []
    }))
  ];
  return {
    hero: data.hero,
    rank: data.ranking,
    channels: data.categories.filter((category) => channelDetails.has(category.name)),
    tabs
  };
}

function HomeStatus({ error, onRetry }: { error?: Error; onRetry?: () => void }) {
  return (
    <main className="home-status-shell" aria-live="polite">
      <section className="home-status-panel" role={error ? "alert" : "status"}>
        <span className="brand-emblem" aria-hidden="true" />
        <p className="migration-kicker">SquaredMedia</p>
        <h1>{error ? "首页加载失败" : "正在准备首页"}</h1>
        <p>{error ? error.message : "正在读取影片、分类和观看记录…"}</p>
        {onRetry && (
          <button type="button" onClick={onRetry}>
            重新加载
          </button>
        )}
      </section>
    </main>
  );
}

function HeroCarousel({ todayUpdated, videos }: { todayUpdated: number; videos: HomeHeroVideo[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [target, setTarget] = useState({ index: 0, direction: 1 });
  const [preload, setPreload] = useState<number>();
  const [images, setImages] = useState<Record<number, BannerImageState>>({});
  const [paused, setPaused] = useState(false);

  const carousel = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touch, setTouch] = useState<{ clientX: number; clientY: number } | null>(null);
  const count = videos.length;
  const stopped = paused || reducedMotion;
  const running = visible && !stopped && !hovered && !focused && !touch;

  useEffect(() => {
    if (count < 2) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(motion.matches);
    let inView = false;
    const syncVisibility = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncVisibility();
    });
    observer.observe(carousel.current!);
    syncMotion();
    motion.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, [count]);

  const select = (index: number, direction = index < activeIndex ? -1 : 1) => setTarget({ index, direction });
  const move = (step: number) => select((target.index + step + count) % count, step);
  const ready = useCallback((index: number, state: BannerImageState) => {
    setImages((previous) => (previous[index] === state ? previous : { ...previous, [index]: state }));
  }, []);
  const loaded = useCallback(
    async (index: number, image: HTMLImageElement) => {
      // The first image can finish before React attaches its load handler.
      if (!image.complete) return;
      if (!image.naturalWidth) return ready(index, "missing");
      if (image.decode) await image.decode().catch(() => undefined);
      ready(index, image.naturalWidth < image.naturalHeight ? "poster" : "backdrop");
    },
    [ready]
  );
  useEffect(() => {
    const first = carousel.current?.querySelector<HTMLImageElement>(".banner-priority-image");
    if (first) void loaded(0, first);
  }, [loaded]);

  const targetReady = images[target.index];
  useEffect(() => {
    if (target.index === activeIndex) return;
    if (targetReady) {
      setActiveIndex(target.index);
      return;
    }
    // Keep the previous slide while decoding. A stalled CDN still leaves usable links.
    const timer = window.setTimeout(() => ready(target.index, "missing"), 8000);
    return () => window.clearTimeout(timer);
  }, [activeIndex, target.index, targetReady, ready]);

  useEffect(() => {
    if (count < 2 || !visible || stopped || !targetReady || target.index !== activeIndex) return;
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const next = () => setPreload((activeIndex + 1) % count);
    if (window.requestIdleCallback) {
      const idle = window.requestIdleCallback(next, { timeout: 1500 });
      return () => window.cancelIdleCallback(idle);
    }
    const timer = window.setTimeout(next, 500);
    return () => window.clearTimeout(timer);
  }, [activeIndex, count, visible, stopped, target.index, targetReady]);

  if (videos.length === 0) {
    return (
      <section className="hero-carousel home-hero-empty" aria-label="首页热播轮播">
        <div className="home-empty-state" role="status">
          <strong>暂无热播内容</strong>
          <span>后台添加影片后会显示在这里。</span>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={carousel}
      data-carousel-hidden={count > 1 && !visible ? "" : undefined}
      data-banner-iridescence="true"
      data-direction={target.direction < 0 ? "previous" : "next"}
      data-playing={running}
      aria-busy={target.index !== activeIndex}
      className="hero-carousel"
      aria-label="首页热播轮播"
      onPointerEnter={(event) => setHovered(event.pointerType === "mouse")}
      onPointerLeave={() => setHovered(false)}
      onFocus={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
      onTouchStart={(event) => setTouch(event.touches[0])}
      onTouchCancel={() => setTouch(null)}
      onTouchEnd={(event) => {
        if (!touch) return;
        const dx = event.changedTouches[0].clientX - touch.clientX;
        const dy = event.changedTouches[0].clientY - touch.clientY;
        if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.2) move(dx < 0 ? 1 : -1);
        setTouch(null);
      }}
    >
      <div className="banner-track">
        {videos.map((video, index) => {
          const firstEpisode = video.episodes[0];
          const state = images[index];
          const renderImage = index === 0 || index === target.index || index === preload || Boolean(state);
          return (
            <article
              className={`hero-slide${index === activeIndex ? " is-active" : ""}${state === "missing" ? " has-missing-background" : " has-priority-image"}`}
              key={video.id}
              data-banner-layout={video.layout ?? (state === "poster" ? "poster" : "backdrop")}
              data-banner-bg-ready={state ? "true" : undefined}
              aria-hidden={index !== activeIndex}
              inert={index !== activeIndex}
            >
              <span className="banner-bg">
                {renderImage && (
                  <img
                    className="banner-priority-image"
                    src={artworkSource(video.backdrop)}
                    alt=""
                    aria-hidden="true"
                    width={1920}
                    height={1080}
                    loading="eager"
                    decoding="async"
                    fetchPriority={index === target.index ? "high" : "low"}
                    hidden={state === "missing"}
                    onLoad={(event) => void loaded(index, event.currentTarget)}
                    onError={() => ready(index, "missing")}
                  />
                )}
              </span>
              <span className="banner-content">
                <span className="banner-copy">
                  <em className="eyebrow">热播推荐 · 今日更新 {todayUpdated} 部</em>
                  <strong>{video.title}</strong>
                  <span className="banner-meta">
                    <i>{video.year}</i>
                    <i>{video.class}</i>
                    <i>{video.duration}</i>
                    {video.version && <i>{video.version}</i>}
                  </span>
                  <small>{video.summary}</small>
                </span>
                <span className="banner-actions">
                  <Link className="primary-btn" to={`/watch/${video.id}/${firstEpisode.sourceId}/${firstEpisode.id}`}>
                    立即播放
                  </Link>
                  <Link className="ghost-btn" to={`/vod/${video.id}`}>
                    详情介绍
                  </Link>
                </span>
              </span>
            </article>
          );
        })}
      </div>
      <DunhuangCaisson />
      {count > 1 && (
        <div className="banner-controls">
          <button
            className={`banner-autoplay-toggle${stopped ? " is-paused" : ""}`}
            type="button"
            disabled={reducedMotion}
            aria-pressed={stopped}
            aria-label={reducedMotion ? "自动轮播已关闭" : paused ? "继续自动轮播" : "暂停自动轮播"}
            onClick={() => {
              setPaused(!paused);
              setHovered(false);
              setFocused(false);
            }}
          >
            {!reducedMotion && (
              <svg className="banner-countdown" viewBox="0 0 36 36" aria-hidden="true" focusable="false">
                <circle cx="18" cy="18" r="16" opacity="0.22" />
                <circle
                  key={activeIndex}
                  cx="18"
                  cy="18"
                  r="16"
                  pathLength="1"
                  strokeDasharray="1"
                  style={{ animationPlayState: running ? "running" : "paused" }}
                  onAnimationEnd={() => {
                    if (running && activeIndex === target.index) move(1);
                  }}
                />
              </svg>
            )}
            <span aria-hidden="true" />
          </button>
          <div className="banner-dots" role="tablist" aria-label="轮播分页">
            {videos.map((video, index) => (
              <button
                className={`banner-dot${index === activeIndex ? " is-active" : ""}`}
                key={video.id}
                type="button"
                role="tab"
                aria-label={`查看 ${video.title}`}
                aria-selected={index === activeIndex}
                tabIndex={index === activeIndex ? 0 : -1}
                onClick={() => select(index)}
                onKeyDown={(event) => {
                  const keys: Record<string, number> = {
                    ArrowLeft: index - 1,
                    ArrowUp: index - 1,
                    ArrowRight: index + 1,
                    ArrowDown: index + 1,
                    Home: 0,
                    End: count - 1
                  };
                  const target = keys[event.key];
                  if (target === undefined) return;
                  event.preventDefault();
                  const next = (target + count) % count;
                  select(next, target - index);
                  (event.currentTarget.parentElement!.children[next] as HTMLButtonElement).focus();
                }}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function cardMeta(video: HomeCardVideo) {
  return [video.year !== "0" && video.year, video.typeName || video.class].filter(Boolean).join(" · ");
}

function RankList({ videos }: { videos: HomeCardVideo[] }) {
  return (
    <div className="hero-rank">
      <div className="section-head compact">
        <span className="rank-heading">
          <small>TOP 05</small>
          <h2>年度热度榜</h2>
        </span>
        <Link className="rank-refresh" to="/rankings/yearly">
          查看更多
        </Link>
      </div>
      <div className={`rank-list${videos.length === 0 ? " is-empty" : ""}`}>
        {videos.map((video, index) => (
          <Link className="rank-item" title={video.title} aria-label={"查看" + video.title + "详情"} key={video.id} to={`/vod/${video.id}`}>
            <Artwork containerClassName="rank-thumb" src={video.poster} alt={video.title} width={112} height={84} loading="lazy" decoding="async" sizes="72px">
              <span className="rank-index">{index + 1}</span>
            </Artwork>
            <span className="rank-body">
              <strong>{video.title}</strong>
              <em className="rank-meta">{cardMeta(video)}</em>
            </span>
            <ScoreBadge className="rank-score" score={video.score} />
          </Link>
        ))}
        {videos.length === 0 && (
          <div className="home-empty-state home-rank-empty" role="status">
            <strong>本年度暂无上榜内容</strong>
            <span>新内容产生热度后会显示在这里。</span>
            <Link to="/videos">浏览全部影片</Link>
          </div>
        )}
      </div>
    </div>
  );
}

function GenreDock({ categories }: { categories: HomeCategory[] }) {
  return (
    <nav className="wrap genre-dock" aria-label="频道快捷入口">
      <Link className="genre-chip genre-chip-featured" data-channel="TOP" to="/rankings/yearly">
        <span>热播榜</span>
        <small>全站热度</small>
      </Link>
      {categories.map((category) => {
        const detail = channelDetails.get(category.name)!;
        return (
          <Link className="genre-chip" data-channel={detail.code} key={category.id} to={`/category/${category.id}`}>
            <span>{category.name}</span>
            <small>{detail.description}</small>
          </Link>
        );
      })}
      <Link className="genre-chip" data-channel="NEW" to="/videos?sort=latest">
        <span>今日更新</span>
        <small>刚刚上线</small>
      </Link>
    </nav>
  );
}

type ContinueItem = {
  key: string;
  name: string;
  url: string;
  poster?: string;
  meta: string;
  progress: string;
  positionSeconds?: number;
  durationSeconds?: number | null;
  completed: boolean;
};

function localContinueItem(entry: LocalHistoryEntry): ContinueItem {
  const completed = entry.positionSeconds !== undefined && entry.durationSeconds !== undefined && entry.positionSeconds / entry.durationSeconds >= 0.95;
  return {
    key: `local-${entry.id}-${entry.url}`,
    name: entry.name,
    url: entry.url,
    poster: entry.poster,
    meta: entry.watchedAt || "当前浏览器",
    progress: entry.progress,
    positionSeconds: entry.positionSeconds,
    durationSeconds: entry.durationSeconds,
    completed
  };
}

function accountContinueItem(entry: AccountHistoryEntry): ContinueItem {
  return {
    key: `account-${entry.vodId}-${entry.sourceId}-${entry.episodeId}`,
    name: entry.title,
    url: `/watch/${entry.vodId}/${entry.sourceId}/${entry.episodeId}`,
    poster: entry.poster,
    meta: `${entry.episodeName} · ${entry.watchedAt}`,
    progress: entry.progress,
    positionSeconds: entry.positionSeconds,
    durationSeconds: entry.durationSeconds,
    completed: entry.completed
  };
}

function progressDetails(item: ContinueItem) {
  if (item.positionSeconds === undefined || !item.durationSeconds) return null;
  const percent = Math.min(100, Math.max(0, Math.floor((item.positionSeconds / item.durationSeconds) * 100)));
  const remainingMinutes = Math.max(1, Math.ceil(Math.max(item.durationSeconds - item.positionSeconds, 0) / 60));
  const hours = Math.floor(remainingMinutes / 60);
  const minutes = remainingMinutes % 60;
  const remaining = hours === 0 ? `剩余 ${remainingMinutes} 分钟` : minutes === 0 ? `剩余 ${hours} 小时` : `剩余 ${hours} 小时 ${minutes} 分钟`;
  return { percent, remaining };
}

function isCompleted(item: ContinueItem) {
  const { positionSeconds, durationSeconds } = item;
  return (
    item.completed || (positionSeconds !== undefined && typeof durationSeconds === "number" && durationSeconds > 0 && positionSeconds / durationSeconds >= 0.95)
  );
}

function ContinueWatching({ items, historyHref, pending }: { items: ContinueItem[]; historyHref: string; pending: boolean }) {
  if (!pending && items.length === 0) return null;

  return (
    <section
      className={pending ? "wrap home-continue" : "wrap home-shelf home-continue"}
      aria-labelledby="homeContinueTitle"
      data-local-pending={pending || undefined}
    >
      <div className="home-shelf-head">
        <span className="shelf-title">
          <small>KEEP WATCHING</small>
          <h2 id="homeContinueTitle">继续观看</h2>
        </span>
        <Link className="home-shelf-more" to={historyHref}>
          全部记录
        </Link>
      </div>
      <div className="home-continue-rail" aria-live="polite">
        {pending && (
          <span className="home-continue-card" aria-hidden="true">
            <span className="home-continue-poster" />
          </span>
        )}
        {items.map((item) => {
          const details = progressDetails(item);
          return (
            <Link className="home-continue-card" key={item.key} to={item.url}>
              <Artwork containerClassName="home-continue-poster" src={item.poster} alt={item.name} loading="lazy" />
              <span className="home-continue-body">
                <strong>{item.name}</strong>
                <small>{item.meta}</small>
                <span className="home-continue-status">
                  <em>{item.progress}</em>
                  {details && <span className="home-continue-remaining">{details.remaining}</span>}
                </span>
                {details && (
                  <span
                    className="home-continue-progress"
                    role="progressbar"
                    aria-label={`${item.name}观看进度 ${details.percent}%`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={details.percent}
                    aria-valuetext={details.remaining}
                  >
                    <span style={{ width: `${details.percent}%` }} />
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function ShelfCard({ video }: { video: HomeCardVideo }) {
  return (
    <Link className="home-shelf-card" aria-label={"查看" + video.title + "详情"} to={`/vod/${video.id}`} title={video.title}>
      <Artwork
        containerClassName="home-shelf-poster"
        src={video.poster}
        alt={video.title}
        loading="lazy"
        decoding="async"
        width={300}
        height={450}
        sizes="(max-width: 760px) 50vw, (max-width: 1020px) 33vw, 180px"
      >
        {video.remark.trim() && <em className="quality-badge">{video.remark}</em>}
        <ScoreBadge className="home-shelf-score score-badge" score={video.score} />
      </Artwork>
      <span className="home-shelf-body">
        <strong>{video.title}</strong>
        <small>{cardMeta(video)}</small>
      </span>
    </Link>
  );
}

function LatestShelf({ tabs }: { tabs: ReturnType<typeof buildHomeView>["tabs"] }) {
  const [params] = useSearchParams();
  const activeTab = params.get("latest");
  // Provide native GET controls until the tab keyboard handlers are attached.
  const [interactive, setInteractive] = useState(false);
  useEffect(() => setInteractive(true), []);
  const shelf = useRef<HTMLElement>(null);
  const previous = useRef<{ height: number; index: number } | null>(null);
  const tabRefs = useRef(new Map<string, HTMLButtonElement>());
  const currentTab = tabs.find((tab) => tab.id === activeTab) ?? tabs[0];

  useLayoutEffect(() => {
    const element = shelf.current!;
    const panel = element.querySelector<HTMLElement>(".home-shelf-rail:not([hidden])")!;
    const last = previous.current;
    const index = tabs.indexOf(currentTab);
    const height = element.offsetHeight;
    previous.current = { height, index };
    if (!last || index === last.index || !panel.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timing = { duration: 180, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };
    const slide = panel.animate(
      [
        { opacity: 0.35, translate: index > last.index ? "12px" : "-12px" },
        { opacity: 1, translate: "0px" }
      ],
      timing
    );
    const resize =
      last.height === height
        ? undefined
        : element.animate(
            [
              { height: `${last.height}px`, overflow: "clip" },
              { height: `${height}px`, overflow: "clip" }
            ],
            timing
          );
    return () => {
      slide.cancel();
      resize?.cancel();
    };
  }, [currentTab, tabs]);

  const selectTab = (index: number) => {
    const tab = tabs[(index + tabs.length) % tabs.length];
    if (tab !== currentTab) {
      const url = new URL(window.location.href);
      if (tab === tabs[0]) url.searchParams.delete("latest");
      else url.searchParams.set("latest", tab.id);
      window.history.pushState(null, "", url);
    }
    tabRefs.current.get(tab.id)?.focus();
  };

  return (
    <section ref={shelf} id="latest" className="wrap home-shelf home-shelf-latest" aria-label="本年最新上线">
      {!interactive && (
        <form id="latest-switch" action="#latest" method="get" hidden>
          {Array.from(params).map(([name, value], index) => (name === "latest" ? null : <input key={index} type="hidden" name={name} value={value} />))}
        </form>
      )}
      <div className="home-shelf-head">
        <span className="shelf-title">
          <small>NEW THIS YEAR</small>
          <h2>本年最新上线</h2>
        </span>
        <div className="home-shelf-tabs" role={interactive ? "tablist" : "group"} aria-label="最新分类">
          {tabs.map((tab, currentIndex) => (
            <button
              className={tab.id === currentTab.id ? "is-active" : undefined}
              key={tab.id}
              id={`latest-tab-${tab.id}`}
              data-home-tab={tab.id}
              ref={(node) => {
                if (node) tabRefs.current.set(tab.id, node);
                else tabRefs.current.delete(tab.id);
              }}
              type={interactive ? "button" : "submit"}
              form={interactive ? undefined : "latest-switch"}
              name="latest"
              value={tab.id}
              role={interactive ? "tab" : undefined}
              aria-selected={interactive ? tab.id === currentTab.id : undefined}
              aria-current={!interactive && tab === currentTab ? "page" : undefined}
              aria-controls={`latest-panel-${tab.id}`}
              tabIndex={!interactive || tab === currentTab ? 0 : -1}
              onClick={(event) => {
                event.preventDefault();
                selectTab(currentIndex);
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowRight") {
                  event.preventDefault();
                  selectTab(currentIndex + 1);
                } else if (event.key === "ArrowLeft") {
                  event.preventDefault();
                  selectTab(currentIndex - 1);
                } else if (event.key === "Home") {
                  event.preventDefault();
                  selectTab(0);
                } else if (event.key === "End") {
                  event.preventDefault();
                  selectTab(tabs.length - 1);
                }
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <Link className="home-shelf-more" to="/videos">
          全部影片
        </Link>
      </div>
      {tabs.map((tab) => (
        <div
          className={`home-shelf-rail${tab.videos.length === 0 ? " is-empty" : ""}`}
          id={`latest-panel-${tab.id}`}
          key={tab.id}
          role={interactive ? "tabpanel" : "region"}
          aria-labelledby={`latest-tab-${tab.id}`}
          hidden={tab.id !== currentTab.id}
        >
          {tab.videos.map((video) => (
            <ShelfCard key={video.id} video={video} />
          ))}
          {tab.videos.length === 0 && (
            <div className="home-empty-state" role="status">
              <strong>本年度暂无新上线内容</strong>
              <span>{tab.id === "all" ? "有新影片上线后会显示在这里。" : "此频道有新内容后会显示在这里。"}</span>
              <Link to="/videos">浏览全部影片</Link>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}

export function HomePage({ api = homeApi }: { api?: Pick<HomeApi, "getHome"> }) {
  const account = useAccount();
  const [localHistory, setLocalHistory] = useState<LocalHistoryEntry[]>();
  const query = useQuery({
    queryKey: ["home", "v2"],
    queryFn: () => api.getHome(),
    staleTime: 60_000
  });
  const accountHistoryQuery = useQuery({
    queryKey: ["account", "history", "home", account.session.user?.id],
    queryFn: () => account.api.getHistory(12),
    enabled: account.session.authenticated,
    staleTime: 15_000
  });
  const view = useMemo(() => (query.data ? buildHomeView(query.data) : null), [query.data]);
  const continueItems = useMemo(() => {
    if (account.isPending) return [];
    const candidates = account.session.authenticated ? (accountHistoryQuery.data ?? []).map(accountContinueItem) : (localHistory ?? []).map(localContinueItem);
    const seen = new Set<string>();
    return candidates
      .filter((item) => !isCompleted(item))
      .filter((item) => {
        if (seen.has(item.url)) return false;
        seen.add(item.url);
        return true;
      })
      .slice(0, 4);
  }, [account.isPending, account.session.authenticated, accountHistoryQuery.data, localHistory]);

  useEffect(() => {
    if (query.data) document.title = `${query.data.siteName} · 首页`;
  }, [query.data]);

  useEffect(() => {
    setLocalHistory(readLocalHistory(window.localStorage));
    const refresh = (event: StorageEvent) => {
      if (!event.key || event.key === "pingfang_history" || event.key === "mac_history") setLocalHistory(readLocalHistory(window.localStorage));
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  if (query.isPending) return <HomeStatus />;
  if (query.isError) return <HomeStatus error={query.error} onRetry={() => void query.refetch()} />;
  if (!view) return <HomeStatus error={new Error("首页数据不可用")} onRetry={() => void query.refetch()} />;

  return (
    <div className="react-home">
      <main id="mainContent" tabIndex={-1}>
        <h1 className="sr-only">{query.data.siteName}首页</h1>
        <section className="hero">
          <div className="wrap hero-grid">
            <HeroCarousel key={view.hero.map((video) => video.id + video.backdrop).join(",")} todayUpdated={query.data.todayUpdated} videos={view.hero} />
            <RankList videos={view.rank} />
          </div>
        </section>
        <GenreDock categories={view.channels} />
        <ContinueWatching
          pending={!account.session.authenticated && !localHistory}
          items={continueItems}
          historyHref={account.session.authenticated ? "/account/history" : "/history"}
        />
        <LatestShelf tabs={view.tabs} />
      </main>
    </div>
  );
}
