"use client";

import { useQuery } from "@tanstack/react-query";
import { contentApi } from "../api/deferred";
import { ApiError } from "../api/http";
import { Link, useParams } from "../app/routing";
import { Artwork, EmptyState, PageStatus, VodCard } from "../components/PagePrimitives";
import { useDocumentTitle } from "./ContentSections";

export function TopicsPage() {
  const { topicId } = useParams();
  const query = useQuery({ queryKey: ["topics", topicId], queryFn: () => contentApi.getTopics(topicId), staleTime: 60_000 });
  const topic = query.data?.topic;
  const title = topic?.title ?? (topicId ? "专题详情" : "系列专题");
  useDocumentTitle(title, query.data?.siteName ?? "平方影视");

  if (query.isPending) return <PageStatus title="正在加载专题" description="正在读取系列影片…" loading />;
  if (query.isError && !(query.error instanceof ApiError && query.error.status === 404 && topicId))
    return <PageStatus title="专题加载失败" description={query.error.message} error onRetry={() => void query.refetch()} />;

  return (
    <main id="mainContent" tabIndex={-1}>
      <section className="wrap page-title page-heading-compact">
        <h1>{title}</h1>
        {topic?.description && <p>{topic.description}</p>}
      </section>
      <section className="wrap content-section" aria-label={title}>
        {topic ? (
          <>
            <div className="section-head compact">
              <h2>专题影片 · 可见 {topic.videos.length} 部</h2>
              <Link to="/topics">全部专题</Link>
            </div>
            <div className="vod-grid">
              {topic.videos.map((video) => (
                <VodCard key={video.id} video={video} />
              ))}
            </div>
          </>
        ) : topicId ? (
          <EmptyState title="暂无可浏览的影片" description="该专题不存在或暂不可见。" actionHref="/topics" actionLabel="全部专题" />
        ) : query.data?.topics.length ? (
          <div className="vod-grid">
            {query.data.topics.map((item, index) => (
              <Link className="vod-card" key={item.id} to={"/topics/" + item.id}>
                <Artwork
                  containerClassName="poster"
                  src={item.poster}
                  alt=""
                  width={300}
                  height={450}
                  loading={index === 0 ? "eager" : "lazy"}
                  fetchPriority={index === 0 ? "high" : "auto"}
                  decoding="async"
                />
                <strong>{item.title}</strong>
                <span className="card-meta">可见 {item.total} 部</span>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState title="暂无可浏览的系列专题" description="可以先浏览影片库。" />
        )}
      </section>
    </main>
  );
}
