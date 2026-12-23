import type { ContentEpisode } from "./api/content";
import type { SourceQualityData } from "./api/sourceQuality";
import { comparePlaybackQoe, markPlaybackLineSwitch, readPlaybackQoe } from "./playbackQoe";
import type { PlaybackQoeRecord } from "./playbackQoe";

const preferencePrefix = "pingfang_source_quality_preference_v1_";
const preferenceMaxAgeMs = 60_000;
const automaticSwitchKey = "pingfang_automatic_line_switch_v1";
const automaticSwitchMaxAgeMs = 30 * 60_000;
const alternateResumeKey = "pingfang_alternate_playback_resume_v1";
const alternateResumeMaxAgeMs = 30 * 60_000;
const alternateResumeMinimumSeconds = 5;

export type SourceQualityPreference = {
  version: 1;
  vodId: string;
  episodeNo: number;
  recommendedSourceId: string;
  rankedSourceIds: string[];
  expiresAt: number;
};

type PlaybackEpisodeGroup = {
  sourceId: string;
  episodes: ContentEpisode[];
};

function positiveIntegerString(value: unknown) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? String(number) : "";
}

function preferenceKey(vodId: string | number, episodeNo: string | number) {
  const normalizedVodId = positiveIntegerString(vodId);
  const normalizedEpisodeNo = positiveIntegerString(episodeNo);
  return normalizedVodId && normalizedEpisodeNo ? `${preferencePrefix}${normalizedVodId}_${normalizedEpisodeNo}` : "";
}

function readJson(storage: Storage, key: string) {
  try {
    return JSON.parse(storage.getItem(key) || "null") as unknown;
  } catch {
    return null;
  }
}

function remove(storage: Storage, key: string) {
  try {
    storage.removeItem(key);
  } catch {
    // Storage is an optional optimization; playback still works without it.
  }
}

function write(storage: Storage, key: string, value: unknown) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is an optional optimization; playback still works without it.
  }
}

export function readSourceQualityPreference(
  storage: Storage,
  vodId: string | number,
  episodeNo: string | number,
  now = Date.now()
): SourceQualityPreference | null {
  const key = preferenceKey(vodId, episodeNo);
  if (!key) return null;
  const value = readJson(storage, key);
  if (
    typeof value !== "object" ||
    value === null ||
    (value as { version?: unknown }).version !== 1 ||
    Number((value as { expiresAt?: unknown }).expiresAt) <= now ||
    !Array.isArray((value as { rankedSourceIds?: unknown }).rankedSourceIds)
  ) {
    remove(storage, key);
    return null;
  }

  const record = value as SourceQualityPreference;
  const requestedVodId = positiveIntegerString(vodId);
  const requestedEpisodeNo = Number(episodeNo);
  const normalizedVodId = positiveIntegerString(record.vodId);
  const episode = Number(record.episodeNo);
  const rankedSourceIds = record.rankedSourceIds.map(positiveIntegerString).filter(Boolean);
  const recommendedSourceId = positiveIntegerString(record.recommendedSourceId);
  if (
    !normalizedVodId ||
    normalizedVodId !== requestedVodId ||
    !Number.isInteger(episode) ||
    episode !== requestedEpisodeNo ||
    episode < 1 ||
    rankedSourceIds.length === 0 ||
    !rankedSourceIds.includes(recommendedSourceId)
  ) {
    remove(storage, key);
    return null;
  }

  return {
    version: 1,
    vodId: normalizedVodId,
    episodeNo: episode,
    recommendedSourceId,
    rankedSourceIds,
    expiresAt: Number(record.expiresAt)
  };
}

export function storeSourceQualityPreference(
  storage: Storage,
  vodId: string | number,
  episodeNo: string | number,
  quality: SourceQualityData | null,
  now = Date.now()
): SourceQualityPreference | null {
  const key = preferenceKey(vodId, episodeNo);
  if (!key) return null;
  const sources = (quality?.sources ?? []).filter((source) => source.available && positiveIntegerString(source.sid));
  if (sources.length > 1) {
    const records = new Map<number, PlaybackQoeRecord | null>();
    for (const { sid } of sources) {
      if (!records.has(sid)) records.set(sid, readPlaybackQoe(storage, { vodId, episodeNo, sourceId: sid }, now));
    }
    sources.sort((left, right) => {
      const qoeDifference = comparePlaybackQoe(records.get(left.sid) ?? null, records.get(right.sid) ?? null);
      if (qoeDifference) return qoeDifference;
      const leftRank = left.quality_rank ?? Number.MAX_SAFE_INTEGER;
      const rightRank = right.quality_rank ?? Number.MAX_SAFE_INTEGER;
      if (leftRank !== rightRank) return leftRank - rightRank;
      if ((left.speed_kbps ?? 0) !== (right.speed_kbps ?? 0)) return (right.speed_kbps ?? 0) - (left.speed_kbps ?? 0);
      return (left.latency_ms ?? Number.MAX_SAFE_INTEGER) - (right.latency_ms ?? Number.MAX_SAFE_INTEGER);
    });
  }
  const rankedSourceIds = sources.map((source) => String(source.sid));
  if (rankedSourceIds.length === 0) {
    remove(storage, key);
    return null;
  }
  const recommendedSourceId = rankedSourceIds[0]!;
  const record: SourceQualityPreference = {
    version: 1,
    vodId: positiveIntegerString(vodId),
    episodeNo: Number(episodeNo),
    recommendedSourceId,
    rankedSourceIds,
    expiresAt: now + preferenceMaxAgeMs
  };
  write(storage, key, record);
  remove(storage, automaticSwitchKey);
  return record;
}

export function normalizeEpisodeName(value: string) {
  const label = value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  if (label === "备用正片") return "正片";
  const number = label.match(/^(?:第\s*(\d+)\s*集|(?:ep(?:isode)?\.?\s*)?(\d+))$/);
  return number ? "ep" + Number(number[1] || number[2]) : label;
}

export function matchingEpisode(group: PlaybackEpisodeGroup, activeEpisode: ContentEpisode) {
  const activeName = normalizeEpisodeName(activeEpisode.name);
  if (!activeName) return undefined;
  const byName = group.episodes.filter((episode) => normalizeEpisodeName(episode.name) === activeName);
  return byName.length === 1 ? byName[0] : undefined;
}

type AutomaticSwitchState = {
  version: 1;
  vodId: string;
  episodeLabel: string;
  visitedSourceIds: string[];
  expiresAt: number;
};

function readAutomaticSwitchState(storage: Storage, vodId: string, episodeLabel: string, now: number): AutomaticSwitchState {
  const value = readJson(storage, automaticSwitchKey);
  if (
    typeof value === "object" &&
    value !== null &&
    (value as { version?: unknown }).version === 1 &&
    (value as { vodId?: unknown }).vodId === vodId &&
    (value as { episodeLabel?: unknown }).episodeLabel === episodeLabel &&
    Number((value as { expiresAt?: unknown }).expiresAt) > now &&
    Array.isArray((value as { visitedSourceIds?: unknown }).visitedSourceIds)
  ) {
    return {
      version: 1,
      vodId,
      episodeLabel,
      visitedSourceIds: (value as AutomaticSwitchState).visitedSourceIds.map(positiveIntegerString).filter(Boolean),
      expiresAt: Number((value as AutomaticSwitchState).expiresAt)
    };
  }
  return { version: 1, vodId, episodeLabel, visitedSourceIds: [], expiresAt: now + automaticSwitchMaxAgeMs };
}

export function selectAutomaticFallback({
  storage,
  vodId,
  groups,
  activeSourceId,
  activeEpisode,
  now = Date.now()
}: {
  storage: Storage;
  vodId: string;
  groups: PlaybackEpisodeGroup[];
  activeSourceId: string;
  activeEpisode: ContentEpisode;
  now?: number;
}): ContentEpisode | null {
  if (groups.length < 2) return null;
  const currentIndex = groups.findIndex((group) => group.sourceId === activeSourceId);
  const current = groups[currentIndex];
  if (!current || !matchingEpisode(current, activeEpisode)) return null;
  const state = readAutomaticSwitchState(storage, vodId, normalizeEpisodeName(activeEpisode.name), now);
  const visited = new Set(state.visitedSourceIds).add(activeSourceId);
  const preference = readSourceQualityPreference(storage, vodId, activeEpisode.no, now);
  const ranks = preference && new Map(preference.rankedSourceIds.map((id, index) => [id, index]));
  const candidates = [];
  for (const group of groups.slice(currentIndex + 1).concat(groups.slice(0, currentIndex))) {
    if (visited.has(group.sourceId)) continue;
    const episode = matchingEpisode(group, activeEpisode);
    if (!episode) continue;
    // A probe at the old index may describe a trailer on this source.
    const sameIndex = episode.no === activeEpisode.no;
    const rank = sameIndex ? ranks?.get(group.sourceId) : undefined;
    if (sameIndex && ranks && rank === undefined) continue;
    const target = { vodId, episodeNo: episode.no, sourceId: group.sourceId };
    const record = readPlaybackQoe(storage, target, now);
    if (record?.status === "failed") continue;
    candidates.push({ episode, target, record, rank: rank ?? Number.MAX_SAFE_INTEGER });
  }

  candidates.sort((left, right) => comparePlaybackQoe(left.record, right.record) || left.rank - right.rank);
  const candidate = candidates[0];
  if (!candidate) return null;
  state.visitedSourceIds = [...visited, candidate.target.sourceId];
  state.expiresAt = now + automaticSwitchMaxAgeMs;
  write(storage, automaticSwitchKey, state);
  markPlaybackLineSwitch(storage, candidate.target, now, candidate.record);
  return candidate.episode;
}

export function storeAlternatePlaybackResume(storage: Storage, target: string, seconds: number, now = Date.now()) {
  if (!target.startsWith("/") || target.startsWith("//") || target.includes("\\") || !Number.isFinite(seconds) || seconds < alternateResumeMinimumSeconds) {
    remove(storage, alternateResumeKey);
    return;
  }
  write(storage, alternateResumeKey, {
    version: 1,
    target,
    seconds: Math.round(seconds * 10) / 10,
    expiresAt: now + alternateResumeMaxAgeMs
  });
}

export function consumeAlternatePlaybackResume(storage: Storage, target: string, now = Date.now()) {
  const value = readJson(storage, alternateResumeKey);
  remove(storage, alternateResumeKey);
  if (
    typeof value !== "object" ||
    value === null ||
    (value as { version?: unknown }).version !== 1 ||
    (value as { target?: unknown }).target !== target ||
    Number((value as { expiresAt?: unknown }).expiresAt) <= now
  ) {
    return 0;
  }
  const seconds = Number((value as { seconds?: unknown }).seconds);
  return Number.isFinite(seconds) && seconds >= alternateResumeMinimumSeconds ? seconds : 0;
}
