import { afterEach, describe, expect, it, vi } from "vitest";

import type { ContentEpisode } from "./api/content";
import type { SourceQualityData, SourceQualitySource } from "./api/sourceQuality";
import { reportPlaybackQoe } from "./playbackQoe";
import {
  consumeAlternatePlaybackResume,
  readSourceQualityPreference,
  selectAutomaticFallback,
  storeAlternatePlaybackResume,
  storeSourceQualityPreference
} from "./sourceQualityPreference";

function qualitySource(sid: number, overrides: Partial<SourceQualitySource> = {}): SourceQualitySource {
  return {
    sid,
    from: `线路 ${sid}`,
    nid: 1,
    episode_name: "测试文本",
    status: "available",
    available: true,
    http_code: 200,
    latency_ms: 200,
    speed_kbps: 4000,
    sample_count: 3,
    tested_width: 1920,
    tested_height: 1080,
    max_width: 1920,
    max_height: 1080,
    resolution_basis: "manifest",
    variant_bandwidth_kbps: 4500,
    variant_codecs: "avc1.640028",
    fallback_used: false,
    quality_rank: null,
    recommended: false,
    message: "检测完成",
    ...overrides
  };
}

function quality(sources: SourceQualitySource[], recommendedSid: number | null = null): SourceQualityData {
  return {
    vod_id: 7,
    nid: 1,
    checked_at: 1_785_280_000,
    cached: false,
    recommended_sid: recommendedSid,
    sources
  };
}

function episode(sourceId: string, id: string, no: number, name = "测试文本"): ContentEpisode {
  return { sourceId, id, no, name };
}

afterEach(() => {
  vi.restoreAllMocks();
  window.sessionStorage.clear();
});

describe("source quality preference", () => {
  it("reads each QoE key once per sort, including misses, and refreshes on the next sort", () => {
    const storage = window.sessionStorage;
    const sources = [1, 2, 3, 4, 5].map((sid) => qualitySource(sid, { quality_rank: sid }));
    const reads = vi.spyOn(Object.getPrototypeOf(storage) as Storage, "getItem");
    const removals = vi.spyOn(Object.getPrototypeOf(storage) as Storage, "removeItem");
    const key = (sid: number) => `pingfang_playback_qoe_v1_7_1_${sid}`;
    storeSourceQualityPreference(storage, 7, 1, quality(sources.slice(0, 1)));
    expect(reads).not.toHaveBeenCalled();
    storage.setItem(key(2), "{");
    const rank = () => storeSourceQualityPreference(storage, 7, 1, quality(sources), 1000);
    expect(rank()?.recommendedSourceId).toBe("1");
    expect(reads.mock.calls.flat().sort()).toEqual([1, 2, 3, 4, 5].map(key));
    expect(removals.mock.calls.flat().filter((k) => k.startsWith("pingfang_playback_qoe_"))).toEqual([key(2)]);
    storage.setItem(key(5), JSON.stringify({ version: 1, vodId: "7", episodeNo: 1, sourceId: "5", expiresAt: 5000, status: "playing" }));
    expect(rank()?.recommendedSourceId).toBe("5");
  });

  it("switches to a unique normalized episode at its own index and never cycles back", () => {
    const storage = window.sessionStorage;
    const active = episode("1", "103", 3, "第３集");
    const target = episode("2", "209", 9, "EP03");
    const groups = [
      { sourceId: "1", episodes: [active] },
      { sourceId: "2", episodes: [episode("2", "203", 3, "预告"), target] }
    ];
    const fallback = (current: ContentEpisode) =>
      selectAutomaticFallback({ storage, vodId: "7", groups, activeSourceId: current.sourceId, activeEpisode: current, now: 1000 });
    const reads = vi.spyOn(Object.getPrototypeOf(storage) as Storage, "getItem");
    expect(fallback(active)).toEqual(target);
    expect(reads.mock.calls.flat().filter((k) => k.startsWith("pingfang_playback_qoe_"))).toEqual(["pingfang_playback_qoe_v1_7_9_2"]);
    expect(JSON.parse(storage.getItem("pingfang_pending_playback_switch_v1")!)).toMatchObject({ episodeNo: 9, targetSourceId: "2" });
    expect(fallback(target)).toBeNull();
  });

  it("does not rank a shifted episode using the trailer's probe or playback record", () => {
    const storage = window.sessionStorage;
    const active = episode("1", "101", 1, "第1集");
    const shifted = episode("2", "209", 9, "EP01");
    const aligned = episode("3", "301", 1, "01");
    const groups = [
      { sourceId: "1", episodes: [active] },
      { sourceId: "2", episodes: [episode("2", "201", 1, "预告"), shifted] },
      { sourceId: "3", episodes: [aligned] }
    ];
    const fallback = () => selectAutomaticFallback({ storage, vodId: "7", groups, activeSourceId: "1", activeEpisode: active, now: 2000 });
    const probe = () =>
      storeSourceQualityPreference(storage, 7, 1, quality([qualitySource(2, { quality_rank: 1 }), qualitySource(3, { quality_rank: 2 })]), 1000);
    const playing = { version: 1, vodId: "7", sourceId: "2", status: "playing", expiresAt: 5000 };
    storage.setItem("pingfang_playback_qoe_v1_7_1_2", JSON.stringify({ ...playing, episodeNo: 1 }));
    probe();
    expect(fallback()).toEqual(aligned);
    storage.setItem("pingfang_playback_qoe_v1_7_9_2", JSON.stringify({ ...playing, episodeNo: 9 }));
    probe();
    expect(fallback()).toEqual(shifted);
  });

  it("skips mismatched, ambiguous and failed episodes even if their source has the same number", () => {
    const storage = window.sessionStorage;
    const active = episode("1", "103", 3, "第3集");
    const groups = [
      { sourceId: "1", episodes: [active] },
      { sourceId: "2", episodes: [episode("2", "203", 3, "第3集"), episode("2", "204", 4, "EP03")] },
      { sourceId: "3", episodes: [episode("3", "303", 3, "幕后特辑")] },
      { sourceId: "4", episodes: [episode("4", "409", 9, "03")] }
    ];
    const fallback = () => selectAutomaticFallback({ storage, vodId: "7", groups, activeSourceId: "1", activeEpisode: active, now: 1000 });
    const key = "pingfang_playback_qoe_v1_7_9_4";
    storage.setItem(key, JSON.stringify({ version: 1, vodId: "7", episodeNo: 9, sourceId: "4", status: "failed", expiresAt: 5000 }));
    expect(fallback()).toBeNull();
    storage.removeItem(key);
    groups[0]!.episodes.push(episode("1", "104", 4, "Episode 3"));
    expect(fallback()).toBeNull();
  });

  it("stores only available sources in measured order", () => {
    window.sessionStorage.setItem("pingfang_automatic_line_switch_v1", JSON.stringify({ stale: true }));

    const stored = storeSourceQualityPreference(
      window.sessionStorage,
      7,
      1,
      quality(
        [
          qualitySource(1, { quality_rank: 2, speed_kbps: 5000 }),
          qualitySource(2, { quality_rank: 1, speed_kbps: 3000 }),
          qualitySource(3, { speed_kbps: 6000, latency_ms: 300 }),
          qualitySource(4, { status: "failed", available: false, quality_rank: 3 })
        ],
        1
      ),
      1000
    );

    expect(stored).toEqual({
      version: 1,
      vodId: "7",
      episodeNo: 1,
      recommendedSourceId: "2",
      rankedSourceIds: ["2", "1", "3"],
      expiresAt: 61_000
    });
    expect(readSourceQualityPreference(window.sessionStorage, 7, 1, 2000)).toEqual(stored);
    expect(window.sessionStorage.getItem("pingfang_automatic_line_switch_v1")).toBeNull();
  });

  it("uses recent playback QoE ahead of server quality when ranking fallbacks", () => {
    reportPlaybackQoe(
      window.sessionStorage,
      { vodId: 7, episodeNo: 1, sourceId: 2 },
      {
        sessionId: "failed-source",
        status: "failed",
        firstFrameMs: 0,
        bufferingCount: 0,
        bufferingMs: 0,
        playedMs: 0,
        bandwidthEstimate: 0,
        currentLevel: -1,
        currentWidth: 0,
        currentHeight: 0,
        errorType: "startup_timeout"
      },
      1000
    );
    reportPlaybackQoe(
      window.sessionStorage,
      { vodId: 7, episodeNo: 1, sourceId: 3 },
      {
        sessionId: "playing-source",
        status: "playing",
        firstFrameMs: 600,
        bufferingCount: 0,
        bufferingMs: 0,
        playedMs: 20_000,
        bandwidthEstimate: 4_000_000,
        currentLevel: 1,
        currentWidth: 1920,
        currentHeight: 1080
      },
      1000
    );

    const stored = storeSourceQualityPreference(
      window.sessionStorage,
      7,
      1,
      quality([qualitySource(2, { quality_rank: 1 }), qualitySource(3, { quality_rank: 2 })], 2),
      2000
    );

    expect(stored?.rankedSourceIds).toEqual(["3", "2"]);
    expect(stored?.recommendedSourceId).toBe("3");
  });

  it("falls back to the highest-ranked source and removes expired or invalid preferences", () => {
    const stored = storeSourceQualityPreference(
      window.sessionStorage,
      7,
      1,
      quality([qualitySource(1, { quality_rank: 2 }), qualitySource(2, { quality_rank: 1 })], 99),
      1000
    );
    expect(stored?.recommendedSourceId).toBe("2");
    expect(readSourceQualityPreference(window.sessionStorage, 7, 1, 61_000)).toBeNull();

    window.sessionStorage.setItem(
      "pingfang_source_quality_preference_v1_7_1",
      JSON.stringify({
        version: 1,
        vodId: "7",
        episodeNo: 1,
        recommendedSourceId: "9",
        rankedSourceIds: ["2"],
        expiresAt: 70_000
      })
    );
    expect(readSourceQualityPreference(window.sessionStorage, 7, 1, 2000)).toBeNull();
    expect(window.sessionStorage.getItem("pingfang_source_quality_preference_v1_7_1")).toBeNull();
  });

  it("uses ranked matching episodes once each before reporting that no fallback remains", () => {
    storeSourceQualityPreference(
      window.sessionStorage,
      7,
      1,
      quality([qualitySource(3, { quality_rank: 1 }), qualitySource(2, { quality_rank: 2 }), qualitySource(1, { quality_rank: 3 })]),
      1000
    );
    const activeEpisode = episode("1", "101", 1);
    const groups = [
      { sourceId: "1", episodes: [activeEpisode] },
      { sourceId: "2", episodes: [episode("2", "201", 1)] },
      { sourceId: "3", episodes: [episode("3", "301", 1, "  测试文本  ")] }
    ];

    expect(
      selectAutomaticFallback({
        storage: window.sessionStorage,
        vodId: "7",
        groups,
        activeSourceId: "1",
        activeEpisode,
        now: 2000
      })
    ).toEqual(groups[2]?.episodes[0]);
    expect(
      selectAutomaticFallback({
        storage: window.sessionStorage,
        vodId: "7",
        groups,
        activeSourceId: "1",
        activeEpisode,
        now: 3000
      })
    ).toEqual(groups[1]?.episodes[0]);
    expect(
      selectAutomaticFallback({
        storage: window.sessionStorage,
        vodId: "7",
        groups,
        activeSourceId: "1",
        activeEpisode,
        now: 4000
      })
    ).toBeNull();
  });

  it("returns no automatic fallback when no alternate group has the same episode", () => {
    const activeEpisode = episode("1", "101", 1);

    expect(
      selectAutomaticFallback({
        storage: window.sessionStorage,
        vodId: "7",
        groups: [
          { sourceId: "1", episodes: [activeEpisode] },
          { sourceId: "2", episodes: [episode("2", "202", 2, "其他测试文本")] }
        ],
        activeSourceId: "1",
        activeEpisode
      })
    ).toBeNull();
  });

  it("stores a safe alternate-line resume point and consumes it only once", () => {
    storeAlternatePlaybackResume(window.sessionStorage, "/watch/7/2/201", 12.34, 1000);

    expect(consumeAlternatePlaybackResume(window.sessionStorage, "/watch/7/2/201", 2000)).toBe(12.3);
    expect(consumeAlternatePlaybackResume(window.sessionStorage, "/watch/7/2/201", 2000)).toBe(0);

    storeAlternatePlaybackResume(window.sessionStorage, "/watch/7/2/201", 4.9, 1000);
    expect(consumeAlternatePlaybackResume(window.sessionStorage, "/watch/7/2/201", 2000)).toBe(0);

    storeAlternatePlaybackResume(window.sessionStorage, "//external.example/watch", 12, 1000);
    expect(consumeAlternatePlaybackResume(window.sessionStorage, "//external.example/watch", 2000)).toBe(0);
  });
});
