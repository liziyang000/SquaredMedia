import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SourceQualityApi, SourceQualityData, SourceQualitySource } from "../api/sourceQuality";
import { SourceQualityPanel } from "./SourceQualityPanel";

const groups = [
  {
    sourceId: "11",
    name: "线路 A",
    tip: "",
    episodes: [
      { id: "112", no: 2, name: "测试文本 2", sourceId: "11" },
      { id: "111", no: 1, name: "测试文本 1", sourceId: "11" }
    ]
  },
  {
    sourceId: "22",
    name: "线路 B",
    tip: "",
    episodes: [
      { id: "221", no: 1, name: "测试文本 1", sourceId: "22" },
      { id: "222", no: 2, name: "测试文本 2", sourceId: "22" }
    ]
  }
];

function qualitySource(sid: number, overrides: Partial<SourceQualitySource> = {}): SourceQualitySource {
  return {
    sid,
    from: sid === 11 ? "线路 A" : "线路 B",
    nid: 1,
    episode_name: "测试文本 1",
    status: "available",
    available: true,
    http_code: 200,
    latency_ms: 180,
    speed_kbps: 5200,
    sample_count: 3,
    tested_width: 1920,
    tested_height: 1080,
    max_width: 1920,
    max_height: 1080,
    resolution_basis: "manifest",
    variant_bandwidth_kbps: 5600,
    variant_codecs: "avc1.640028",
    fallback_used: false,
    quality_rank: null,
    recommended: false,
    message: "检测完成",
    ...overrides
  };
}

const qualityData: SourceQualityData = {
  vod_id: 42,
  nid: 1,
  checked_at: 1_785_280_000,
  cached: true,
  recommended_sid: 22,
  sources: [qualitySource(11, { status: "slow", quality_rank: 2, speed_kbps: 2400 }), qualitySource(22, { quality_rank: 1, recommended: true })]
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function renderPanel(api: SourceQualityApi, lines = groups) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const onViewChange = vi.fn();
  const view = render(
    <QueryClientProvider client={queryClient}>
      <SourceQualityPanel vodId="42" groups={lines} api={api} onViewChange={onViewChange} />
    </QueryClientProvider>
  );
  return { ...view, onViewChange };
}

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

describe("SourceQualityPanel", () => {
  it("waits until the panel enters the viewport before checking lines", async () => {
    let intersect!: IntersectionObserverCallback;
    const disconnect = vi.fn();
    const original = globalThis.IntersectionObserver;
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: IntersectionObserverCallback) {
          intersect = callback;
        }
        observe() {}
        disconnect = disconnect;
      }
    );
    const inspect = vi.fn(async () => qualityData);
    try {
      renderPanel({ inspect });
      expect(inspect).not.toHaveBeenCalled();
      await act(async () => intersect([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver));
      expect(inspect).not.toHaveBeenCalled();
      await act(async () => intersect([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
      await waitFor(() => expect(inspect).toHaveBeenCalledWith("42", 1, expect.any(AbortSignal)));
      expect(disconnect).toHaveBeenCalled();
    } finally {
      vi.stubGlobal("IntersectionObserver", original);
    }
  });

  it("automatically checks the first episode, publishes its recommendation and supports a fresh recheck", async () => {
    const initial = deferred<SourceQualityData>();
    const recheck = deferred<SourceQualityData>();
    const inspect = vi
      .fn()
      .mockImplementationOnce(() => initial.promise)
      .mockImplementationOnce(() => recheck.promise);
    const { onViewChange } = renderPanel({ inspect });

    await waitFor(() => expect(inspect).toHaveBeenCalledWith("42", 1, expect.any(AbortSignal)));
    expect(screen.getByRole("status")).toHaveTextContent("正在检测 测试文本 1 的各条线路");
    expect(screen.getByRole("button", { name: "检测中…" })).toBeDisabled();
    expect(onViewChange).toHaveBeenCalledWith({ episodeNo: 1, status: "loading" });

    await act(async () => initial.resolve(qualityData));

    expect(await screen.findByText("检测完成：2/2 条已检测线路可用；推荐 线路 B（1 分钟内缓存结果）。")).toBeInTheDocument();
    expect(onViewChange).toHaveBeenCalledWith({ episodeNo: 1, status: "ready", data: qualityData });
    expect(JSON.parse(sessionStorage.getItem("pingfang_source_quality_preference_v1_42_1")!)).toMatchObject({
      vodId: "42",
      episodeNo: 1,
      recommendedSourceId: "22",
      rankedSourceIds: ["22", "11"]
    });

    fireEvent.click(screen.getByRole("button", { name: "重新检测" }));
    await waitFor(() => expect(inspect).toHaveBeenCalledTimes(2));
    expect(screen.getByRole("button", { name: "检测中…" })).toBeDisabled();
    expect(onViewChange).toHaveBeenCalledWith({ episodeNo: 1, status: "loading" });

    const refreshed = { ...qualityData, cached: false, checked_at: qualityData.checked_at + 1 };
    await act(async () => recheck.resolve(refreshed));

    expect(await screen.findByText("检测完成：2/2 条已检测线路可用；推荐 线路 B。")).toBeInTheDocument();
    expect(onViewChange).toHaveBeenCalledWith({ episodeNo: 1, status: "ready", data: refreshed });
  });

  it("reports a failed automatic check and clears the recommendation", async () => {
    sessionStorage.setItem("pingfang_source_quality_preference_v1_42_1", JSON.stringify(qualityData));
    const response = deferred<SourceQualityData>();
    const inspect = vi.fn(() => response.promise);
    const { onViewChange } = renderPanel({ inspect });

    await waitFor(() => expect(inspect).toHaveBeenCalledWith("42", 1, expect.any(AbortSignal)));
    await act(async () => response.reject(new Error("线路检测失败")));

    expect(await screen.findByRole("alert")).toHaveTextContent("线路检测失败");
    expect(onViewChange).toHaveBeenCalledWith({ episodeNo: 1, status: "error" });
    expect(sessionStorage.getItem("pingfang_source_quality_preference_v1_42_1")).toBeNull();
    expect(screen.getByRole("button", { name: "重新检测" })).toBeEnabled();
  });

  it("ignores a faster trailer, clears stale recommendations and never ranks an ambiguous episode", async () => {
    const inspect = vi
      .fn()
      .mockResolvedValueOnce({
        ...qualityData,
        sources: [qualityData.sources[0], qualitySource(22, { episode_name: "预告片", quality_rank: 1, recommended: true })]
      })
      .mockResolvedValueOnce({ ...qualityData, sources: [qualitySource(22, { episode_name: "测试文本 2", nid: 2, recommended: true })] });
    const { onViewChange } = renderPanel({ inspect }, [
      groups[0]!,
      {
        ...groups[1]!,
        episodes: [{ id: "220", sourceId: "22", no: 1, name: "预告片" }, groups[1]!.episodes[1]!, { id: "223", sourceId: "22", no: 3, name: "测试文本 2" }]
      }
    ]);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("推荐 线路 A"));
    expect(onViewChange.mock.lastCall?.[0].data.recommended_sid).toBe(11);
    expect(JSON.parse(sessionStorage.getItem("pingfang_source_quality_preference_v1_42_1")!).rankedSourceIds).toEqual(["11"]);
    fireEvent.change(screen.getByLabelText("测速集数"), { target: { value: "2" } });
    await waitFor(() => expect(onViewChange.mock.lastCall?.[0]).toMatchObject({ episodeNo: 2, status: "ready", data: { recommended_sid: null } }));
    expect(screen.getByRole("status")).not.toHaveTextContent("推荐 线路 B");
    expect(sessionStorage.getItem("pingfang_source_quality_preference_v1_42_2")).toBeNull();
  });
});
