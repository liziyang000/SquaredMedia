"use client";

import dynamic from "next/dynamic";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "../app/routing";

import { contentApi } from "../api/deferred";
import type { ContentAccessData, ContentApi, ContentEpisode, DownloadsData, PlaybackDescriptor, PlotData } from "../api/content";
import { ApiError } from "../api/http";
import { useAccount } from "../app/AccountContext";
import { EmptyState, PageHeader, PageStatus, useMobileLayout } from "../components/PagePrimitives";
import { readLocalHistory, upsertLocalHistory } from "../localHistory";
import { matchingEpisode, consumeAlternatePlaybackResume, selectAutomaticFallback, storeAlternatePlaybackResume } from "../sourceQualityPreference";
import { EpisodeSections, MissingContentPage, useDocumentTitle, watchHref } from "./ContentSections";
import type { EpisodeGroup } from "./ContentSections";

const MacCmsPlayer = dynamic(() => import("../components/MacCmsPlayer").then((module) => module.MacCmsPlayer));

type ContentPageProps = {
  api?: ContentApi;
};

export type ContentChallengeKind = "confirm" | "detail" | "download" | "playback";

function nativePlayerHref(vodId: string, sourceId = "1", episodeId = "1") {
  return `/index.php/pingfangapi/player/id/${encodeURIComponent(vodId)}/sid/${encodeURIComponent(sourceId)}/nid/${encodeURIComponent(episodeId)}.html`;
}

function DownloadsContent({ content }: { content: DownloadsData }) {
  const video = content.video;
  useDocumentTitle(`${video.title}下载`, content.siteName);

  return (
    <main id="mainContent" tabIndex={-1}>
      <PageHeader eyebrow="下载" title={video.title} description="选择下载线路后，由 MacCMS 在当前会话中继续执行下载权限校验。" />
      <section className="wrap content-section" aria-label={`${video.title}可选剧集`}>
        {!content.access.authorized && content.access.state !== "password" && (
          <div className="system-box" role="status">
            <strong>{content.access.state === "confirm" ? "下载前需要确认权限" : "当前无法下载"}</strong>
            <p>{content.access.message}</p>
            {content.access.points > 0 && <p>所需积分：{content.access.points}</p>}
          </div>
        )}
        {content.sources.map((source, sourceIndex) => (
          <section className="episode-box download-box" key={source.id} aria-labelledby={`download-source-${sourceIndex}`}>
            <div className="section-head compact">
              <h2 id={`download-source-${sourceIndex}`}>{source.name}</h2>
              <span>{source.tip || `${source.items.length} 个资源`}</span>
            </div>
            <div className="download-list">
              {source.items.map((item) => {
                const unlockHref = `/vod/${video.id}/download/unlock?sourceId=${encodeURIComponent(source.id)}&episodeId=${encodeURIComponent(item.id)}`;
                return content.access.passwordRequired ? (
                  <Link key={item.id} to={unlockHref}>
                    <strong>{item.name}</strong>
                    <span>验证下载密码</span>
                  </Link>
                ) : (
                  <a key={item.id} href={item.href}>
                    <strong>{item.name}</strong>
                    <span>点击下载</span>
                  </a>
                );
              })}
            </div>
          </section>
        ))}
        {content.sources.length === 0 && content.access.authorized && (
          <EmptyState title="暂无下载资源" description="当前影片尚未发布下载线路。" actionHref={`/vod/${video.id}`} actionLabel="返回详情" />
        )}
        <div className="detail-actions">
          <Link className="primary-btn" to={`/vod/${video.id}`}>
            返回详情
          </Link>
        </div>
      </section>
    </main>
  );
}

export function DownloadsPage({ api = contentApi }: ContentPageProps) {
  const { vodId } = useParams();
  const normalizedVodId = vodId?.trim() ?? "";
  const query = useQuery({
    queryKey: ["downloads", normalizedVodId],
    queryFn: () => api.getDownloads(normalizedVodId),
    enabled: normalizedVodId !== "",
    staleTime: 0
  });

  if (!normalizedVodId) return <MissingContentPage siteName="平方影视" kind="影片" value={vodId} />;
  if (query.isPending) return <PageStatus title="正在加载下载列表" description="正在读取 MacCMS 下载线路…" />;
  if (query.isError) {
    if (query.error instanceof ApiError && (query.error.status === 404 || String(query.error.code) === "404")) {
      return <MissingContentPage siteName="平方影视" kind="影片" value={vodId} />;
    }
    if (query.error instanceof ApiError && (query.error.status === 403 || String(query.error.code) === "403")) {
      return <AccessGatePage api={api} vodId={normalizedVodId} kind="download" />;
    }
    return <PageStatus title="下载列表加载失败" description={query.error.message} error onRetry={() => void query.refetch()} />;
  }
  return <DownloadsContent content={query.data} />;
}

function PlotContent({ content }: { content: PlotData }) {
  const video = content.video;
  useDocumentTitle(`${video.title}分集剧情`, content.siteName);

  return (
    <main id="mainContent" tabIndex={-1}>
      <PageHeader eyebrow="分集剧情" title={video.title} description={video.summary || "查看每一集的剧情概要。"} />
      <section className="wrap content-section" aria-labelledby="plot-list-title">
        <h2 className="sr-only" id="plot-list-title">
          剧情列表
        </h2>
        {content.items.length > 0 ? (
          <div className="plot-list">
            {content.items.map((item, index) => (
              <article className="plot-item" key={`${index}-${item.name}`}>
                <strong>{item.name}</strong>
                <p>{item.detail}</p>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="暂无分集剧情" description="当前影片尚未填写分集剧情。" />
        )}
        <div className="detail-actions">
          <Link className="primary-btn" to={`/vod/${video.id}`}>
            返回详情
          </Link>
        </div>
      </section>
    </main>
  );
}

export function PlotPage({ api = contentApi }: ContentPageProps) {
  const { vodId } = useParams();
  const normalizedVodId = vodId?.trim() ?? "";
  const query = useQuery({
    queryKey: ["plot", normalizedVodId],
    queryFn: () => api.getPlot(normalizedVodId),
    enabled: normalizedVodId !== "",
    staleTime: 60_000
  });

  if (!normalizedVodId) return <MissingContentPage siteName="平方影视" kind="影片" value={vodId} />;
  if (query.isPending) return <PageStatus title="正在加载分集剧情" description="正在读取 MacCMS 分集剧情…" />;
  if (query.isError) {
    if (query.error instanceof ApiError && (query.error.status === 404 || String(query.error.code) === "404")) {
      return <MissingContentPage siteName="平方影视" kind="影片" value={vodId} />;
    }
    if (query.error instanceof ApiError && (query.error.status === 403 || String(query.error.code) === "403")) {
      return <AccessGatePage api={api} vodId={normalizedVodId} kind="detail" />;
    }
    return <PageStatus title="分集剧情加载失败" description={query.error.message} error onRetry={() => void query.refetch()} />;
  }
  return <PlotContent content={query.data} />;
}

function PlayerMedia({
  playback,
  resumePositionSeconds,
  transientResumePositionSeconds,
  onCheckpoint,
  onComplete,
  onFallback
}: {
  playback: PlaybackDescriptor;
  resumePositionSeconds?: number;
  transientResumePositionSeconds?: number;
  onCheckpoint: (element: HTMLVideoElement) => void;
  onComplete: () => void;
  onFallback: (currentTime: number) => boolean;
}) {
  return (
    <MacCmsPlayer
      playback={playback}
      resumePositionSeconds={resumePositionSeconds}
      transientResumePositionSeconds={transientResumePositionSeconds}
      onCheckpoint={onCheckpoint}
      onComplete={onComplete}
      onFallback={onFallback}
    />
  );
}

function AuthorizedPlayer({
  playback,
  groups,
  activeGroup,
  activeIndex,
  activeEpisode,
  trial
}: {
  playback: PlaybackDescriptor;
  groups: EpisodeGroup[];
  activeGroup: EpisodeGroup;
  activeIndex: number;
  activeEpisode: ContentEpisode;
  trial: boolean;
}) {
  const video = { id: playback.vodId, title: playback.title, poster: playback.poster };
  const account = useAccount();
  const navigate = useNavigate();
  const mobile = useMobileLayout();
  const drawer = useRef<HTMLDialogElement>(null);
  const playerShell = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const [autoAdvance, setAutoAdvance] = useState(() => {
    try {
      return window.sessionStorage.getItem("pingfang_auto_next") !== "off";
    } catch {
      return true;
    }
  });
  const savedCheckpointRef = useRef("");
  const checkpointAtRef = useRef(0);
  const isTrial = trial || Boolean(playback.maxPlaybackSeconds);
  const previousEpisode = activeGroup.episodes[activeIndex - 1];
  const nextEpisode = activeGroup.episodes[activeIndex + 1];
  const currentPath = watchHref(video.id, activeEpisode, isTrial);
  const [resumePosition] = useState(() => {
    if (isTrial) return;
    if (account.session.authenticated) return playback.resumePositionSeconds;
    return readLocalHistory(window.localStorage).find((item) => item.url === currentPath)?.positionSeconds;
  });
  const episodes = (
    <EpisodeSections
      vodId={video.id}
      groups={groups}
      activeSourceId={activeEpisode.sourceId}
      activeEpisodeId={activeEpisode.id}
      trial={isTrial}
      onSelect={(group, episode) => {
        if (
          isTrial ||
          group.sourceId === activeGroup.sourceId ||
          !matchingEpisode(activeGroup, activeEpisode) ||
          matchingEpisode(group, activeEpisode) !== episode
        )
          return;
        const position = playerShell.current?.querySelector("video")?.currentTime ?? 0;
        storeAlternatePlaybackResume(window.sessionStorage, watchHref(video.id, episode), position);
      }}
    />
  );
  const [fallbackResumeSeconds] = useState(() => (typeof window === "undefined" ? 0 : consumeAlternatePlaybackResume(window.sessionStorage, currentPath)));

  useDocumentTitle(`${isTrial ? "试看" : "播放"}：${video.title} - ${activeEpisode.name}`, playback.siteName);

  useEffect(() => {
    upsertLocalHistory(window.localStorage, {
      id: video.id,
      name: video.title,
      url: currentPath,
      poster: video.poster,
      progress: activeEpisode.name
    });
  }, [activeEpisode, currentPath, video.id, video.poster, video.title]);

  const checkpoint = (element: HTMLVideoElement) => {
    if (!Number.isFinite(element.currentTime)) return;
    const positionSeconds = Math.floor(Math.max(element.currentTime, 0));
    const durationSeconds = Number.isFinite(element.duration) && element.duration > 0 ? Math.floor(element.duration) : null;
    const minutes = Math.floor(positionSeconds / 60);
    const seconds = positionSeconds % 60;
    upsertLocalHistory(window.localStorage, {
      id: video.id,
      name: video.title,
      url: currentPath,
      poster: video.poster,
      progress: `${activeEpisode.name} · 已看到 ${minutes}:${String(seconds).padStart(2, "0")}`,
      positionSeconds,
      ...(durationSeconds ? { durationSeconds } : {})
    });
    if (isTrial || !account.session.authenticated) return;
    const signature = `${video.id}:${activeEpisode.sourceId}:${activeEpisode.id}:${positionSeconds}:${durationSeconds ?? ""}`;
    if (savedCheckpointRef.current === signature) return;
    savedCheckpointRef.current = signature;
    const checkpointAtMs = Math.max(Date.now(), checkpointAtRef.current + 1);
    checkpointAtRef.current = checkpointAtMs;
    void account.api
      .saveHistory({
        vodId: video.id,
        sourceId: activeEpisode.sourceId,
        episodeId: activeEpisode.id,
        positionSeconds,
        ...(durationSeconds ? { durationSeconds } : {}),
        checkpointAtMs
      })
      .then(() => queryClient.invalidateQueries({ queryKey: ["account", "history"] }))
      .catch(() => {
        if (savedCheckpointRef.current === signature) savedCheckpointRef.current = "";
      });
  };
  const fallback = useCallback(
    (currentTime: number) => {
      if (typeof window === "undefined") return false;
      const episode = selectAutomaticFallback({
        storage: window.sessionStorage,
        vodId: video.id,
        groups,
        activeSourceId: activeGroup.sourceId,
        activeEpisode
      });
      if (!episode) return false;
      const target = watchHref(video.id, episode, isTrial);
      storeAlternatePlaybackResume(window.sessionStorage, target, currentTime);
      void navigate(target);
      return true;
    },
    [activeEpisode, activeGroup.sourceId, groups, isTrial, navigate, video.id]
  );

  return (
    <main id="mainContent" tabIndex={-1}>
      <section className="player-page">
        <div className="wrap">
          <div className="player-head">
            <div>
              <span className="eyebrow">{isTrial ? "试看" : "正在播放"}</span>
              <h1>
                {video.title} <span className="player-episode-name">{activeEpisode.name}</span>
              </h1>
            </div>
            <Link className="ghost-btn" to={`/vod/${video.id}`}>
              返回详情
            </Link>
          </div>
          <div className="player-shell" ref={playerShell} role="region" aria-label={`${video.title} ${activeEpisode.name} 视频播放器`}>
            <PlayerMedia
              playback={playback}
              resumePositionSeconds={resumePosition}
              transientResumePositionSeconds={fallbackResumeSeconds || undefined}
              onCheckpoint={checkpoint}
              onComplete={() => {
                if (autoAdvance && nextEpisode) void navigate(watchHref(video.id, nextEpisode, isTrial));
              }}
              onFallback={fallback}
            />
          </div>
          <div className="player-toolbar" role="group" aria-label="剧集导航">
            <span>
              {video.title} / {activeEpisode.name}
            </span>
            <div className="player-toolbar-actions">
              {previousEpisode && (
                <Link className="ghost-btn player-step-link" rel="prev" to={watchHref(video.id, previousEpisode, isTrial)}>
                  上一集
                </Link>
              )}
              {mobile ? (
                <button className="ghost-btn" type="button" data-episode-drawer-toggle aria-haspopup="dialog" onClick={() => drawer.current!.showModal()}>
                  选集
                </button>
              ) : (
                <a className="ghost-btn" href="#episodeList" data-episode-drawer-toggle>
                  选集
                </a>
              )}
              {nextEpisode && (
                <Link className="ghost-btn player-step-link" rel="next" to={watchHref(video.id, nextEpisode, isTrial)}>
                  下一集
                </Link>
              )}
              <button
                className="ghost-btn"
                type="button"
                aria-pressed={autoAdvance}
                onClick={() => {
                  setAutoAdvance(!autoAdvance);
                  try {
                    window.sessionStorage.setItem("pingfang_auto_next", autoAdvance ? "off" : "on");
                  } catch {
                    // The toggle still applies to this player when browser storage is unavailable.
                  }
                }}
              >
                自动连播：{autoAdvance ? "开" : "关"}
              </button>
              <Link
                className="ghost-btn"
                to={`/report?vodId=${encodeURIComponent(video.id)}&sourceId=${encodeURIComponent(activeEpisode.sourceId)}&episodeId=${encodeURIComponent(activeEpisode.id)}`}
              >
                片源报错
              </Link>
            </div>
          </div>
        </div>
      </section>

      {mobile ? (
        <dialog
          className="wrap content-section player-episodes is-episode-drawer-ready"
          ref={drawer}
          id="episodeList"
          aria-label="播放选集"
          onClick={(event) => {
            if (event.target === event.currentTarget || (event.target as Element).closest("a")) drawer.current!.close();
          }}
        >
          <div className="episode-drawer-head">
            <div>
              <span>{video.title}</span>
              <h2>播放选集</h2>
            </div>
            <button type="button" aria-label="关闭选集" data-episode-drawer-close onClick={() => drawer.current!.close()}>
              ×
            </button>
          </div>
          {episodes}
        </dialog>
      ) : (
        <section className="wrap content-section player-episodes" id="episodeList" aria-label="播放选集">
          {episodes}
        </section>
      )}
    </main>
  );
}

export function PlayerPage({ trial = false, api = contentApi }: ContentPageProps & { trial?: boolean }) {
  const { vodId, sourceId, episodeId } = useParams();
  const normalizedVodId = vodId?.trim() ?? "";
  const normalizedSourceId = sourceId?.trim() ?? "";
  const normalizedEpisodeId = episodeId?.trim() ?? "";
  useEffect(() => {
    // Fetch player code alongside authorization. Media loading stays behind the permission check.
    void Promise.all([import("../components/MacCmsPlayer"), import("artplayer")]).catch(() => undefined);
  }, []);
  const query = useQuery({
    queryKey: ["playback", normalizedVodId, normalizedSourceId, normalizedEpisodeId],
    queryFn: () => api.getPlayback(normalizedVodId, normalizedSourceId, normalizedEpisodeId),
    enabled: normalizedVodId !== "" && normalizedSourceId !== "" && normalizedEpisodeId !== "",
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    staleTime: 0
  });

  if (!normalizedVodId) return <MissingContentPage siteName="平方影视" kind="影片" value={vodId} />;
  if (!normalizedSourceId || !normalizedEpisodeId) return <MissingContentPage siteName="平方影视" kind="剧集" value={episodeId} />;
  if (query.isPending) return <PageStatus title="正在准备播放器" description="正在向 MacCMS 请求当前剧集的授权播放信息…" />;
  if (query.isError) {
    if (query.error instanceof ApiError && (query.error.status === 404 || String(query.error.code) === "404")) {
      return <MissingContentPage siteName="平方影视" kind="剧集" value={episodeId} />;
    }
    if (query.error instanceof ApiError && query.error.status === 403) {
      return <AccessGatePage api={api} vodId={normalizedVodId} kind="playback" sourceId={normalizedSourceId} episodeId={normalizedEpisodeId} />;
    }
    return (
      <PageStatus title="播放信息加载失败" description={query.error.message} error onRetry={() => void query.refetch()}>
        <a className="primary-btn" href={nativePlayerHref(normalizedVodId, normalizedSourceId, normalizedEpisodeId)}>
          使用原站授权播放器
        </a>
      </PageStatus>
    );
  }

  const playback = query.data;
  if (playback.vodId !== normalizedVodId || playback.sourceId !== normalizedSourceId || playback.episodeId !== normalizedEpisodeId) {
    return <PageStatus title="播放信息不匹配" description="MacCMS 返回了其他内容的播放信息，已停止加载媒体。" error />;
  }
  const groups = playback.playSources.map((source) => ({
    sourceId: source.id,
    name: source.name,
    tip: source.tip,
    episodes: [...source.episodes].sort((left, right) => left.no - right.no)
  }));
  const activeGroup = groups.find((group) => group.sourceId === normalizedSourceId);
  const activeIndex = activeGroup?.episodes.findIndex((episode) => episode.id === normalizedEpisodeId) ?? -1;
  const activeEpisode = activeIndex >= 0 ? activeGroup?.episodes[activeIndex] : undefined;
  if (!activeEpisode || !activeGroup) return <MissingContentPage siteName={playback.siteName} kind="剧集" value={episodeId} />;

  return (
    <AuthorizedPlayer
      key={`${playback.vodId}:${playback.sourceId}:${playback.episodeId}`}
      playback={playback}
      groups={groups}
      activeGroup={activeGroup}
      activeIndex={activeIndex}
      activeEpisode={activeEpisode}
      trial={trial}
    />
  );
}

export function TrialPlayerPage(props: ContentPageProps) {
  return <PlayerPage {...props} trial />;
}

function ChallengeContent({
  content,
  kind,
  sourceId,
  episodeId
}: {
  content: ContentAccessData;
  kind: ContentChallengeKind;
  sourceId?: string;
  episodeId?: string;
}) {
  const account = useAccount();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");
  const video = content.video;
  const labels: Record<ContentChallengeKind, { eyebrow: string; title: string }> = {
    confirm: { eyebrow: "点播确认", title: "访问确认" },
    detail: { eyebrow: "访问验证", title: "详情访问验证" },
    download: { eyebrow: "下载验证", title: "下载访问验证" },
    playback: { eyebrow: "播放验证", title: "播放访问验证" }
  };
  const label = labels[kind];

  useDocumentTitle(`${label.title}：${video.title}`, content.siteName);
  const returnHref =
    kind === "playback" && sourceId && episodeId
      ? `/watch/${encodeURIComponent(video.id)}/${encodeURIComponent(sourceId)}/${encodeURIComponent(episodeId)}`
      : kind === "download"
        ? `/vod/${video.id}/download`
        : `/vod/${video.id}`;
  const passwordScope = kind === "playback" ? "playback" : kind === "download" ? "download" : "detail";
  const mutation = useMutation({
    mutationFn: () => account.api.verifyContentPassword({ vodId: video.id, scope: passwordScope, password }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["content-detail", video.id] }),
        queryClient.invalidateQueries({ queryKey: ["topics"] }),
        queryClient.invalidateQueries({ queryKey: ["access", video.id] }),
        queryClient.invalidateQueries({ queryKey: ["downloads", video.id] }),
        queryClient.invalidateQueries({ queryKey: ["playback", video.id] })
      ]);
      void navigate(returnHref);
    }
  });

  if (kind === "confirm") {
    return (
      <main id="mainContent" tabIndex={-1}>
        <section className="wrap system-page">
          <div className="system-box">
            <span className="eyebrow">{label.eyebrow}</span>
            <h1>确认继续</h1>
            <p>{content.message || `当前内容可能需要积分、权限或会员身份。确认后继续访问 ${video.title}。`}</p>
            {content.points > 0 && <p>所需积分：{content.points}</p>}
            <div className="detail-actions">
              <a className="primary-btn" href={nativePlayerHref(video.id, sourceId, episodeId)}>
                确认继续
              </a>
              <Link className="ghost-btn" to="/videos">
                返回影片库
              </Link>
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (!content.passwordRequired) {
    return (
      <main id="mainContent" tabIndex={-1}>
        <section className="wrap system-page">
          <div className="system-box" role="status">
            <span className="eyebrow">{label.eyebrow}</span>
            <h1>{video.title}</h1>
            <p>{content.message}</p>
            <div className="detail-actions">
              {content.authorized && content.state === "trial" && kind === "playback" ? (
                <a className="primary-btn" href={nativePlayerHref(video.id, sourceId, episodeId)}>
                  使用原站授权播放器
                </a>
              ) : (
                content.authorized && (
                  <Link className="primary-btn" to={returnHref}>
                    继续访问
                  </Link>
                )
              )}
              {!content.authorized && content.state === "permission" && (
                <Link className="primary-btn" to={`/login?from=${encodeURIComponent(returnHref)}`}>
                  登录或升级会员
                </Link>
              )}
              <Link className="ghost-btn" to="/videos">
                浏览影片库
              </Link>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main id="mainContent" tabIndex={-1}>
      <section className="wrap system-page">
        <form
          className="system-box verify-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!mutation.isPending) mutation.mutate();
          }}
        >
          <span className="eyebrow">{label.eyebrow}</span>
          <h1>
            {label.title}：{video.title}
          </h1>
          <p>{content.message}</p>
          <label>
            <span>{kind === "playback" ? "播放密码" : kind === "download" ? "下载密码" : "访问密码"}</span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="输入密码"
              value={password}
              onChange={(event) => setPassword(event.currentTarget.value)}
              required
            />
          </label>
          <button className="primary-btn" type="submit" disabled={mutation.isPending || account.isPending || password === ""}>
            {mutation.isPending ? "正在验证…" : "提交验证"}
          </button>
          {mutation.isError && (
            <p className="react-form-message is-error" role="alert">
              {mutation.error.message}
            </p>
          )}
          <div className="detail-actions">
            <Link className="ghost-btn" to={returnHref}>
              返回{kind === "playback" ? "播放页" : kind === "download" ? "下载页" : "详情"}
            </Link>
            <Link className="ghost-btn" to="/videos">
              浏览影片库
            </Link>
          </div>
        </form>
      </section>
    </main>
  );
}

export function AccessGatePage({
  api,
  vodId,
  kind,
  sourceId,
  episodeId
}: {
  api: ContentApi;
  vodId?: string;
  kind: ContentChallengeKind;
  sourceId?: string;
  episodeId?: string;
}) {
  const normalizedVodId = vodId?.trim() ?? "";
  const scope = kind === "playback" ? "playback" : kind === "download" ? "download" : kind;
  const query = useQuery({
    queryKey: ["access", normalizedVodId, scope, sourceId, episodeId],
    queryFn: () => api.getAccess(normalizedVodId, scope, sourceId, episodeId),
    enabled: normalizedVodId !== "",
    staleTime: 0
  });

  if (!normalizedVodId) return <MissingContentPage siteName="平方影视" kind="影片" value={vodId} />;
  if (query.isPending) return <PageStatus title="正在检查访问权限" description="正在向 MacCMS 读取当前访问状态…" />;
  if (query.isError) {
    if (query.error instanceof ApiError && query.error.status === 404) {
      return <MissingContentPage siteName="平方影视" kind={sourceId || episodeId ? "剧集" : "影片"} value={episodeId || vodId} />;
    }
    return <PageStatus title="访问状态加载失败" description={query.error.message} error onRetry={() => void query.refetch()} />;
  }
  return <ChallengeContent content={query.data} kind={kind} sourceId={sourceId} episodeId={episodeId} />;
}

export function ContentChallengePage({ kind = "detail", api = contentApi }: ContentPageProps & { kind?: ContentChallengeKind }) {
  const { vodId, sourceId: routeSourceId, episodeId: routeEpisodeId } = useParams();
  const [params] = useSearchParams();
  const sourceId = routeSourceId ?? params.get("sourceId") ?? undefined;
  const episodeId = routeEpisodeId ?? params.get("episodeId") ?? undefined;

  return <AccessGatePage api={api} vodId={vodId} kind={kind} sourceId={sourceId} episodeId={episodeId} />;
}

function UnavailableContent({ content, reason }: { content: ContentAccessData; reason: string }) {
  const video = content.video;
  useDocumentTitle(`${video.title}暂不可用`, content.siteName);

  return (
    <main id="mainContent" tabIndex={-1}>
      <section className="wrap system-page">
        <div className="system-box copyright-box" role="status">
          <span className="eyebrow">内容限制</span>
          <h1>{video.title} 暂不可播放</h1>
          <p>{reason}</p>
          <div className="detail-actions">
            <Link className="primary-btn" to={`/vod/${video.id}`}>
              返回详情
            </Link>
            <Link className="ghost-btn" to="/videos">
              浏览影片库
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export function UnavailablePage({
  api = contentApi,
  reason = "由于版权、地区或当前授权限制，该内容暂时无法提供播放。"
}: ContentPageProps & { reason?: string }) {
  const { vodId } = useParams();
  const normalizedVodId = vodId?.trim() ?? "";
  const query = useQuery({
    queryKey: ["access", normalizedVodId, "unavailable"],
    queryFn: () => api.getAccess(normalizedVodId, "unavailable"),
    enabled: normalizedVodId !== "",
    staleTime: 0
  });

  if (!normalizedVodId) return <MissingContentPage siteName="平方影视" kind="影片" value={vodId} />;
  if (query.isPending) return <PageStatus title="正在检查内容状态" description="正在向 MacCMS 读取当前限制状态…" />;
  if (query.isError) return <PageStatus title="内容状态加载失败" description={query.error.message} error onRetry={() => void query.refetch()} />;
  return <UnavailableContent content={query.data} reason={query.data.message || reason} />;
}
