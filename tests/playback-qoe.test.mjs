import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = process.cwd();
const appScript = readFileSync(path.join(root, "template", "pingfangvideo", "js", "app.js"), "utf8");

function createStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.has(String(key)) ? values.get(String(key)) : null;
    },
    setItem(key, value) {
      values.set(String(key), String(value));
    },
    removeItem(key) {
      values.delete(String(key));
    },
    clear() {
      values.clear();
    },
    entries() {
      return [...values.entries()];
    }
  };
}

function createClassList() {
  return {
    add() {},
    remove() {},
    toggle() {},
    contains() {
      return false;
    }
  };
}

function createElement() {
  return {
    dataset: {},
    style: { setProperty() {}, removeProperty() {} },
    classList: createClassList(),
    appendChild() {},
    addEventListener() {},
    removeEventListener() {},
    setAttribute() {},
    removeAttribute() {},
    getAttribute() {
      return "";
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    matches() {
      return false;
    },
    closest() {
      return null;
    }
  };
}

function createAppRuntime() {
  const pageAttributes = {
    "data-source-quality-vod-id": "42",
    "data-source-quality-sid": "1",
    "data-source-quality-nid": "3"
  };
  const playerPage = {
    getAttribute(name) {
      return pageAttributes[name] || "";
    }
  };
  const sessionStorage = createStorage();
  const localStorage = createStorage();
  const document = {
    cookie: "",
    hidden: false,
    body: createElement(),
    documentElement: createElement(),
    querySelector(selector) {
      return selector === ".player-page[data-source-quality-vod-id]" ? playerPage : null;
    },
    querySelectorAll() {
      return [];
    },
    getElementById() {
      return null;
    },
    createElement,
    addEventListener() {},
    removeEventListener() {}
  };
  const context = {
    URL,
    console,
    document,
    localStorage,
    sessionStorage,
    navigator: { userAgent: "Mozilla/5.0 Chrome/140.0.0.0 Safari/537.36" },
    location: {
      href: "https://ping2video.xyz/vodplay/42-1-3.html",
      origin: "https://ping2video.xyz",
      pathname: "/vodplay/42-1-3.html",
      search: "",
      hash: ""
    },
    history: { replaceState() {} },
    matchMedia() {
      return {
        matches: false,
        addEventListener() {},
        removeEventListener() {}
      };
    },
    addEventListener() {},
    removeEventListener() {},
    getComputedStyle() {
      return {
        getPropertyValue() {
          return "";
        }
      };
    },
    setTimeout() {
      return 1;
    },
    clearTimeout() {},
    requestAnimationFrame() {
      return 1;
    },
    cancelAnimationFrame() {}
  };
  context.window = context;
  context.globalThis = context;
  context.parent = context;
  context.top = context;
  vm.runInNewContext(appScript, context, { filename: "app.js" });
  return { context, pageAttributes, sessionStorage };
}

const runtime = createAppRuntime();
const api = runtime.context.PingFangVideo;

assert.equal(typeof api.reportPlaybackQoe, "function");
assert.equal(typeof api.rankPlaybackSourcesByQoe, "function");

const firstRecord = api.reportPlaybackQoe({
  sessionId: "session-one",
  status: "playing",
  firstFrameMs: 920,
  bufferingCount: 2,
  bufferingMs: 480,
  playedMs: 30_000,
  bandwidthEstimate: 3_200_000,
  currentWidth: 1280,
  currentHeight: 720,
  sourceUrl: "https://cdn.example/video.m3u8?token=secret"
});
assert.equal(firstRecord.vodId, "42");
assert.equal(firstRecord.sid, "1");
assert.equal(firstRecord.firstFrameMs, 920);
assert.equal(firstRecord.currentHeight, 720);
assert.equal("sourceUrl" in firstRecord, false);
assert.doesNotMatch(JSON.stringify(runtime.sessionStorage.entries()), /cdn\.example|token=secret/);

runtime.pageAttributes["data-source-quality-sid"] = "2";
api.reportPlaybackQoe({
  sessionId: "session-two",
  status: "playing",
  firstFrameMs: 410,
  bufferingCount: 0,
  bufferingMs: 0,
  playedMs: 30_000,
  bandwidthEstimate: 7_000_000,
  currentWidth: 1920,
  currentHeight: 1080
});
const lineTwoKey = "pingfang_playback_qoe_v1_42_3_2";
const lineTwoRecord = JSON.parse(runtime.sessionStorage.getItem(lineTwoKey));
lineTwoRecord.switchAttempts = 1;
runtime.sessionStorage.setItem(lineTwoKey, JSON.stringify(lineTwoRecord));
runtime.sessionStorage.setItem(
  "pingfang_pending_playback_switch_v1",
  JSON.stringify({
    version: 1,
    vodId: "42",
    nid: "3",
    targetSid: "2",
    expiresAt: Date.now() + 60_000
  })
);
const switchedRecord = api.reportPlaybackQoe({ sessionId: "session-two", status: "playing", firstFrameMs: 410 });
assert.equal(switchedRecord.switchAttempts, 1);
assert.equal(switchedRecord.switchSuccesses, 1);
assert.equal(runtime.sessionStorage.getItem("pingfang_pending_playback_switch_v1"), null);

runtime.pageAttributes["data-source-quality-sid"] = "1";
api.reportPlaybackQoe({
  sessionId: "session-one",
  status: "failed",
  errorType: "hls_network_error"
});

const sources = [
  { sid: 1, available: true, quality_rank: 1, speed_kbps: 9000, latency_ms: 10 },
  { sid: 2, available: true, quality_rank: 2, speed_kbps: 3000, latency_ms: 80 },
  { sid: 3, available: false, quality_rank: 3, speed_kbps: 12000, latency_ms: 5 }
];
assert.deepEqual(
  api.rankPlaybackSourcesByQoe("42", "3", sources).map((source) => String(source.sid)),
  ["2", "1"],
  "Client playback QoE should rank available lines after the server has filtered broken lines"
);

const cleanRuntime = createAppRuntime();
assert.deepEqual(
  cleanRuntime.context.PingFangVideo.rankPlaybackSourcesByQoe("42", "3", sources).map((source) => String(source.sid)),
  ["1", "2"],
  "Server ordering should remain the fallback until this client has useful playback data"
);

const sortStorage = cleanRuntime.sessionStorage;
const getStored = sortStorage.getItem.bind(sortStorage);
const removeStored = sortStorage.removeItem.bind(sortStorage);
const reads = [];
const removals = [];
sortStorage.getItem = (key) => {
  reads.push(key);
  return getStored(key);
};
sortStorage.removeItem = (key) => {
  removals.push(key);
  removeStored(key);
};
const sortKey = (sid) => "pingfang_playback_qoe_v1_42_3_" + sid;
const rankSources = [1, 2, 3, 4, 5, "01"].map((sid) => ({ sid, available: true, quality_rank: Number(sid) }));
cleanRuntime.context.PingFangVideo.rankPlaybackSourcesByQoe("42", "3", rankSources.slice(0, 1));
assert.deepEqual(reads, [], "a single line has no comparison to make");
sortStorage.setItem(sortKey(2), "{");
sortStorage.setItem(sortKey(3), JSON.stringify({ version: 1, vodId: "42", nid: "3", sid: "3", expiresAt: 1 }));
const rank = () => cleanRuntime.context.PingFangVideo.rankPlaybackSourcesByQoe("42", "3", rankSources);
assert.deepEqual(
  rank().map((source) => source.sid),
  [1, "01", 2, 3, 4, 5]
);
assert.deepEqual(reads.sort(), [1, 2, 3, 4, 5].map(sortKey), "each distinct storage key must be read once per sort, including misses");
assert.deepEqual(removals.sort(), [sortKey(2), sortKey(3)], "only corrupt or expired records need deletion");
sortStorage.setItem(sortKey(5), JSON.stringify({ version: 1, vodId: "42", nid: "3", sid: "5", expiresAt: Date.now() + 60000, status: "playing" }));
reads.length = removals.length = 0;
assert.equal(rank()[0].sid, 5, "the next sort must see new playback observations");
assert.equal(reads.length, 5);
assert.deepEqual(removals, []);

const lineRuntime = createAppRuntime();
const lineApi = lineRuntime.context.PingFangVideo;
function episodeLine(sid, entries) {
  const box = { getAttribute: () => String(sid), querySelectorAll: () => links };
  const links = entries.map(([nid, title]) => ({
    textContent: title,
    href: `https://ping2video.xyz/vodplay/42-${sid}-${nid}.html`,
    closest: () => box,
    getAttribute: () => String(nid)
  }));
  return box;
}
const currentLine = episodeLine(1, [[3, "第3集"]]);
const alternateLine = episodeLine(2, [
  [3, "预告"],
  [9, "EP03"]
]);
const duplicateLine = episodeLine(3, [
  [3, "第3集"],
  [4, "第３集"]
]);
const unrelatedLine = episodeLine(4, [[3, "幕后特辑"]]);
const lineDocument = lineRuntime.context.document;
const getPage = lineDocument.querySelector.bind(lineDocument);
lineDocument.querySelector = (selector) => (selector.includes("#episodeList") ? currentLine.querySelectorAll()[0] : getPage(selector));
lineDocument.querySelectorAll = () => [currentLine, duplicateLine, unrelatedLine];
assert.equal(lineApi.hasAlternatePlaybackLine(), false, "A repeated title or a reused nid alone cannot identify the same episode");
lineDocument.querySelectorAll = () => [currentLine, duplicateLine, unrelatedLine, alternateLine];
assert.equal(lineApi.switchToAlternatePlaybackLine(32), true);
assert.match(lineRuntime.context.location.href, /42-2-9\.html$/);
assert.equal(lineApi.consumeAlternatePlaybackResume(), 32);
assert.equal(lineApi.consumeAlternatePlaybackResume(), 0);
assert.equal(JSON.parse(lineRuntime.sessionStorage.getItem("pingfang_pending_playback_switch_v1")).nid, "9");

// The same episode can have different NIDs when one line has a trailer before it.
const recordedLine = createAppRuntime();
const recordedDoc = recordedLine.context.document;
const recordedApi = recordedLine.context.PingFangVideo;
const getRecordedPage = recordedDoc.querySelector.bind(recordedDoc);
let playingBox = currentLine;
recordedDoc.querySelector = (selector) => (selector.includes("#episodeList") ? playingBox.querySelectorAll().at(-1) : getRecordedPage(selector));
recordedDoc.querySelectorAll = () => [currentLine, alternateLine];
function saveLineObservation(sid, nid, status, playedMs = 40000) {
  const record = {
    version: 1,
    vodId: "42",
    nid: String(nid),
    sid: String(sid),
    status,
    playedMs,
    bufferingMs: 100,
    expiresAt: Date.now() + 60000,
    firstFrameMs: 300
  };
  recordedLine.sessionStorage.setItem(`pingfang_playback_qoe_v1_42_${nid}_${sid}`, JSON.stringify(record));
}
saveLineObservation(2, 3, "playing");
saveLineObservation(2, 9, "failed");
assert.equal(recordedApi.autoSwitchToAlternatePlaybackLine(12), false, "Playback of the trailer cannot override a failed EP03");
saveLineObservation(2, 9, "playing");
recordedLine.sessionStorage.setItem(
  "pingfang_source_quality_preference_v1_42_3",
  JSON.stringify({ version: 1, expiresAt: Date.now() + 60000, rankedSids: [1] })
);
assert.equal(recordedApi.autoSwitchToAlternatePlaybackLine(12), true, "Use the verified same episode on a differently indexed line");
assert.match(recordedLine.context.location.href, /42-2-9\.html$/);
assert.equal(recordedApi.consumeAlternatePlaybackResume(), 12);
playingBox = alternateLine;
recordedLine.pageAttributes["data-source-quality-sid"] = "2";
recordedLine.pageAttributes["data-source-quality-nid"] = "9";
saveLineObservation(1, 3, "playing");
assert.equal(recordedApi.autoSwitchToAlternatePlaybackLine(12), false, "Continue the same chain across different NIDs without returning to the first line");
const failedBox = episodeLine(4, [[9, "第3集"]]);
recordedDoc.querySelectorAll = () => [alternateLine, failedBox];
saveLineObservation(4, 9, "failed");
assert.equal(recordedApi.autoSwitchToAlternatePlaybackLine(12), false, "An observed failed line cannot trigger another navigation");

recordedDoc.querySelectorAll = () => [alternateLine, currentLine, failedBox];
assert.equal(recordedApi.switchToAlternatePlaybackLine(12), true, "Manual sorting also reads the actual episode on each alternate");
assert.match(recordedLine.context.location.href, /42-1-3\.html$/);

const otherLines = [2, 3, 4, 5, 6].map((sid) => episodeLine(sid, [[3, "第3集"]]));
lineDocument.querySelectorAll = () => [currentLine, ...otherLines];
const getLineRecord = lineRuntime.sessionStorage.getItem.bind(lineRuntime.sessionStorage);
const alternateReads = [];
lineRuntime.sessionStorage.getItem = (key) => {
  if (key.startsWith("pingfang_playback_qoe_")) alternateReads.push(key);
  return getLineRecord(key);
};
assert.equal(lineApi.hasAlternatePlaybackLine(), true);
assert.deepEqual(alternateReads.sort(), [2, 3, 4, 5, 6].map(sortKey), "alternate line sorting must also read each candidate once");

lineRuntime.context.MacPlayer = { PlayLinkNext: "stale" };
lineRuntime.context.player_data = { link_next: "stale" };
lineApi.initAutoNextPlayback();
assert.equal(lineRuntime.context.MacPlayer.PlayLinkNext, "stale", "Pages without episode controls own their player configuration");
lineDocument.querySelector = (selector) => selector === "[data-next-play-url]" ? { getAttribute: () => "" } : getPage(selector);
lineApi.initAutoNextPlayback();
assert.equal(lineRuntime.context.MacPlayer.PlayLinkNext, "");
assert.equal(lineRuntime.context.player_data.link_next, "", "The last item on a line must also stop the embedded player's auto-next");
const manualLineNext = "https://ping2video.xyz/vodplay/42-2-10.html";
lineDocument.querySelector = selector => selector === "[data-next-play-url]" ? { getAttribute: () => manualLineNext } : getPage(selector);
lineDocument.querySelectorAll = () => [];
let onEnded;
lineDocument.addEventListener = (name, callback) => { if (name === "ended") onEnded = callback; };
lineApi.initAutoNextPlayback();
assert.equal(lineRuntime.context.MacPlayer.PlayLinkNext, manualLineNext);
assert.equal(lineRuntime.context.player_data.link_next, manualLineNext);
onEnded({ target: { matches: () => true } });
assert.equal(lineRuntime.context.location.href, manualLineNext, "Native auto-next must use the next URL of the viewer's current line");

const packageJson = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
assert.match(packageJson.scripts.test, /tests\/playback-qoe\.test\.mjs/);

console.log("Playback QoE checks passed.");
