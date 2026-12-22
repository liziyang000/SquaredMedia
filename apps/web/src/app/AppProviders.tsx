"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import type { PropsWithChildren } from "react";

import type { AccountSession } from "../api/account";
import { listQuery, contentKey } from "../api/catalogQuery";
import { contentApi, homeApi } from "../api/deferred";
import { ApiError } from "../api/http";
import type { PageBootstrap } from "../server/sessionBootstrap";
import { RoutingProvider } from "./routing";

export function shouldRetryQuery(failureCount: number, error: unknown) {
  if (error instanceof ApiError) {
    if (error.status >= 400 && error.status < 500) return false;
    if (["business", "validation", "configuration", "invalid-response", "aborted"].includes(error.kind)) return false;
  }
  return failureCount < 2;
}

export function AppProviders({ children, bootstrap }: PropsWithChildren<{ bootstrap?: PageBootstrap }>) {
  const [queryClient] = useState(() => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: shouldRetryQuery } }
    });
    if (bootstrap) {
      const options = { updatedAt: bootstrap.updatedAt };
      client.setQueryData(["account", "session"], bootstrap.session, options);
      if (bootstrap.home) client.setQueryData(["home", "v2"], bootstrap.home, options);
      if (bootstrap.history) client.setQueryData(["account", "history", "home", bootstrap.session.user?.id], bootstrap.history, options);
      if (bootstrap.navigation) client.setQueryData(["navigation"], bootstrap.navigation, options);
      if (bootstrap.content) client.setQueryData(contentKey(bootstrap.content.request, bootstrap.session.user?.id), bootstrap.content.data, options);
      if (bootstrap.topics) client.setQueryData(["topics", bootstrap.topics.topicId], bootstrap.topics.data, options);
      if (bootstrap.detail) client.setQueryData(["content-detail", bootstrap.detail.vodId], bootstrap.detail.data, options);
    }
    return client;
  });
  // Start public view data alongside Next's route request, only after a real navigation.
  const prepare = useCallback(
    (to: string) => {
      if (!to.startsWith("/") || to.startsWith("//")) return;
      const url = new URL(to, window.location.origin);
      const request = listQuery(url);
      const detail = /^\/vod\/([A-Za-z0-9_.:-]+)$/.exec(url.pathname);
      const topics = /^\/topics(?:\/([^/]+))?$/.exec(url.pathname);
      if (request) {
        const session = queryClient.getQueryData<AccountSession>(["account", "session"]);
        void queryClient.prefetchQuery({ queryKey: contentKey(request, session?.user?.id), queryFn: () => contentApi.getContent(request), staleTime: 60_000 });
      } else if (detail) {
        void queryClient.prefetchQuery({ queryKey: ["content-detail", detail[1]], queryFn: () => contentApi.getDetail(detail[1]), staleTime: 60_000 });
      } else if (topics) {
        void queryClient.prefetchQuery({ queryKey: ["topics", topics[1]], queryFn: () => contentApi.getTopics(topics[1]), staleTime: 60_000 });
      } else if (url.pathname === "/") {
        void queryClient.prefetchQuery({ queryKey: ["home", "v2"], queryFn: () => homeApi.getHome(), staleTime: 60_000 });
      }
    },
    [queryClient]
  );
  return (
    <QueryClientProvider client={queryClient}>
      <RoutingProvider prepare={prepare}>{children}</RoutingProvider>
    </QueryClientProvider>
  );
}
