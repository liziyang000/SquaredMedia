import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AccountProvider } from "../app/AccountContext";
import { contentKey } from "../api/catalogQuery";
import type { ContentApi, ContentData } from "../api/content";
import { ContentBoundary } from "./ContentBoundary";

const content: ContentData = {
  siteName: "平方影视",
  categories: [],
  categoryContext: { current: null, parent: null, children: [] },
  facets: { areas: [], years: [], langs: [], classes: [] },
  videos: [],
  total: 0,
  page: 1,
  totalPages: 0
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe("ContentBoundary", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows progress while data is pending, then renders the result immediately", async () => {
    const response = deferred<ContentData>();
    const api = {
      getContent: vi.fn(() => response.promise)
    } as unknown as ContentApi;
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    queryClient.setQueryData(["account", "session"], { authenticated: false, user: null });
    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <AccountProvider>
          <ContentBoundary api={api} request={{ includeFacets: true }}>
            {(data) => <div>已展示 {data.siteName}</div>}
          </ContentBoundary>
        </AccountProvider>
      </QueryClientProvider>
    );

    expect(screen.getByRole("status")).toHaveTextContent("正在加载内容");
    expect(container.querySelector(".loading-status-shell")).toHaveAttribute("aria-busy", "true");
    expect(container.querySelector(".loading-status-orbit")).toBeInTheDocument();
    expect(screen.getByText("连接片库")).toBeInTheDocument();
    expect(screen.queryByText("已展示 平方影视")).not.toBeInTheDocument();

    response.resolve(content);

    expect(await screen.findByText("已展示 平方影视")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("内容加载完成");
    expect(container.querySelector(".loading-status-shell")).not.toBeInTheDocument();
  });

  it("keeps the last result only until the session changes", async () => {
    const pending = deferred<ContentData>();
    const api = { getContent: vi.fn(() => pending.promise) } as unknown as ContentApi;
    const client = new QueryClient();
    client.setQueryData(["account", "session"], { authenticated: true, user: { id: "1" } });
    client.setQueryData(contentKey({ page: 1 }, "1"), content);
    const view = (page: number) => (
      <QueryClientProvider client={client}>
        <AccountProvider>
          <ContentBoundary request={{ page }} api={api}>
            {(data) => <div>{data.siteName}</div>}
          </ContentBoundary>
        </AccountProvider>
      </QueryClientProvider>
    );
    const { rerender } = render(view(1));
    rerender(view(2));
    expect(screen.getByText(content.siteName)).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("正在更新影片列表");
    act(() => {
      client.setQueryData(["account", "session"], { authenticated: false, user: null });
      void client.resetQueries({ queryKey: ["content"] });
    });
    await screen.findByText("正在加载内容");
    expect(screen.queryByText(content.siteName)).toBeNull();
    pending.resolve({ ...content, siteName: "新会话" });
    await screen.findByText("新会话");
  });

  it("does not insert a second ready state after content resolves", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(
        (query: string) =>
          ({
            matches: query.includes("no-preference"),
            media: query,
            onchange: null,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            addListener: vi.fn(),
            removeListener: vi.fn(),
            dispatchEvent: vi.fn(() => true)
          }) as MediaQueryList
      )
    );

    const api = { getContent: vi.fn(async () => content) } as unknown as ContentApi;
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    queryClient.setQueryData(["account", "session"], { authenticated: false, user: null });
    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <AccountProvider>
          <ContentBoundary api={api}>{(data) => <div>已展示 {data.siteName}</div>}</ContentBoundary>
        </AccountProvider>
      </QueryClientProvider>
    );

    expect(await screen.findByText("已展示 平方影视")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("内容加载完成");
    expect(container.querySelector(".loading-status-panel.is-ready")).not.toBeInTheDocument();
  });
});
