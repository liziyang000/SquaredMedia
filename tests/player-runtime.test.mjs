import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = process.cwd();
const playerHtml = readFileSync(path.join(root, "maccms-player", "static", "player", "artplayer.html"), "utf8");
const playerScript = readFileSync(path.join(root, "maccms-player", "static", "player", "artplayer", "pingfang-player-1.0.0.js"), "utf8");
const nativePlaylistScript = readFileSync(path.join(root, "maccms-player", "static", "player", "artplayer", "native-verified-playlist.js"), "utf8");

assert.match(playerHtml, /artplayer-5\.4\.0\.min\.js/);
assert.doesNotMatch(playerHtml, /<script[^>]+src="[^"]*hls-[^"]+"/, "Native playback should not download the HLS engine");
assert.match(playerHtml, /pingfang-player-1\.0\.0\.js/);
assert.match(playerHtml, /pingfang-player-1\.0\.0\.js\?v=1\.2\.3/);
assert.deepEqual(
  [...playerHtml.matchAll(/<script defer[^>]* src="\.\/artplayer\/([^"?]+)/g)].map((match) => match[1]),
  ["pingfang-player-1.0.0.js", "artplayer-5.4.0.min.js"]
);
assert.match(playerHtml, /pingfang-player-1\.0\.0\.css/);
assert.doesNotMatch(playerHtml, /<script[^>]+src=["']https?:/i, "Player engines should be served locally");
assert.doesNotMatch(playerHtml, /jquery|crypto-js|flv|danmuku|plugin-ads|api\.php/i, "Optional legacy features must stay out of the critical playback path");
assert.doesNotMatch(playerHtml, /name=["']referrer["']/i, "Third-party streams should keep the browser's default referrer policy");

function createRuntime({
  alternateAvailable = false,
  resumeTime = 0,
  videoCurrentTime = 0,
  videoDuration = 180,
  lineList = null,
  lineToggle = null,
  preloadHlsScripts = true,
  beforeStart
} = {}) {
  const status = { hidden: true };
  const statusMessage = { textContent: "" };
  const buttons = new Map();
  const links = [];
  const lineSwitches = [];
  const autoLineSwitches = [];
  const qoeReports = [];
  const playerHandlers = new Map();
  const timers = new Map();
  const settings = new Map();
  let monotonicTime = 1000;
  const fakeVideo = {
    currentTime: videoCurrentTime,
    duration: videoDuration,
    paused: false,
    readyState: 4,
    videoWidth: 1280,
    videoHeight: 720
  };
  const fakeArt = {
    hls: null,
    video: fakeVideo,
    notice: { show: "" },
    setting: {
      add(option) {
        settings.set(option.name, option);
        return this;
      },
      update(option) {
        settings.set(option.name, { ...(settings.get(option.name) || {}), ...option });
        return this;
      },
      find(name) {
        return settings.get(name);
      }
    },
    on(event, handler) {
      const handlers = playerHandlers.get(event) || [];
      handlers.push(handler);
      playerHandlers.set(event, handlers);
    },
    once(event, handler) {
      const onceHandler = (...args) => {
        this.off(event, onceHandler);
        handler(...args);
      };
      this.on(event, onceHandler);
    },
    off(event, handler) {
      playerHandlers.set(
        event,
        (playerHandlers.get(event) || []).filter((candidate) => candidate !== handler)
      );
    },
    emit(event, ...args) {
      for (const handler of [...(playerHandlers.get(event) || [])]) handler(...args);
    }
  };

  function FakeArtplayer(options) {
    FakeArtplayer.options = options;
    return fakeArt;
  }

  FakeArtplayer.version = "5.4.0";
  FakeArtplayer.FULLSCREEN_WEB_IN_BODY = true;

  class FakeHls {
    static Events = { ERROR: "error", MEDIA_ATTACHED: "mediaAttached", MANIFEST_PARSED: "manifestParsed", LEVEL_SWITCHED: "levelSwitched" };
    static ErrorTypes = { MEDIA_ERROR: "mediaError", NETWORK_ERROR: "networkError" };
    static instances = [];

    static isSupported() {
      return true;
    }

    constructor(config) {
      this.config = config;
      this.handlers = new Map();
      this.destroyed = false;
      this.recoveries = 0;
      this.sourceLoads = 0;
      this.levels = [];
      this.currentLevel = -1;
      this.manualLevel = -1;
      this.autoLevelEnabled = true;
      this.bandwidthEstimate = 0;
      this._nextLevel = -1;
      FakeHls.instances.push(this);
    }

    set nextLevel(level) {
      this._nextLevel = level;
      this.manualLevel = level;
      this.autoLevelEnabled = level === -1;
    }

    get nextLevel() {
      return this._nextLevel;
    }

    on(event, handler) {
      this.handlers.set(event, handler);
    }

    once(event, handler) {
      this.on(event, (...args) => {
        this.handlers.delete(event);
        handler(...args);
      });
    }

    emit(event, data) {
      this.handlers.get(event)?.(event, data);
    }

    loadSource(url) {
      assert.ok(this.video, "HLS should only begin consuming the playlist once the media is attached");
      this.sourceLoads++;
      this.source = url;
    }

    attachMedia(video) {
      this.video = video;
      this.emit(FakeHls.Events.MEDIA_ATTACHED);
    }

    recoverMediaError() {
      this.recoveries += 1;
    }

    destroy() {
      this.destroyed = true;
    }
  }

  function button(action) {
    if (!buttons.has(action)) {
      buttons.set(action, {
        textContent: "",
        addEventListener(event, handler) {
          this[event] = handler;
        }
      });
    }
    return buttons.get(action);
  }

  let nextTimer = 1;
  const context = {
    URL,
    console,
    navigator: {
      userAgent: "Mozilla/5.0 Chrome/140.0.0.0 Safari/537.36"
    },
    location: {
      href: "https://ping2video.xyz/static/player/artplayer.html?url=https%3A%2F%2Fquery.example%2Fquery.m3u8",
      origin: "https://ping2video.xyz",
      search: "?url=https%3A%2F%2Fquery.example%2Fquery.m3u8",
      reload() {}
    },
    parent: {
      MacPlayer: {
        PlayUrl: "https://cdn.example/video/index.m3u8?token=a+b&expires=2"
      },
      PingFangVideo: {
        hasAlternatePlaybackLine() {
          return alternateAvailable;
        },
        switchToAlternatePlaybackLine(currentTime) {
          lineSwitches.push(currentTime);
          return alternateAvailable;
        },
        autoSwitchToAlternatePlaybackLine(currentTime) {
          autoLineSwitches.push(currentTime);
          return alternateAvailable;
        },
        consumeAlternatePlaybackResume() {
          return resumeTime;
        },
        reportPlaybackQoe(payload) {
          qoeReports.push(payload);
          return payload;
        }
      },
      location: {
        pathname: "/vodplay/42-1-3.html",
        href: "https://ping2video.xyz/vodplay/42-1-3.html"
      },
      document: {
        querySelector(selector) {
          return selector === "[data-episode-drawer-toggle]" ? lineToggle : null;
        },
        getElementById(id) {
          return id === "episodeList" ? lineList : null;
        }
      }
    },
    document: {
      readyState: "complete",
      head: {
        appendChild(node) {
          links.push(node);
        }
      },
      getElementById(id) {
        if (id === "playerStatus") return status;
        if (id === "playerStatusMessage") return statusMessage;
        return null;
      },
      querySelector(selector) {
        if (selector.includes('"retry"')) return button("retry");
        if (selector.includes('"lines"')) return button("lines");
        return null;
      },
      createElement() {
        return {};
      }
    },
    Artplayer: FakeArtplayer,
    performance: {
      now() {
        return monotonicTime;
      }
    },
    setTimeout(handler, delay) {
      const timer = nextTimer++;
      timers.set(timer, { handler, delay });
      return timer;
    },
    clearTimeout(timer) {
      timers.delete(timer);
    }
  };

  context.window = context;
  context.top = context.parent;
  context.globalThis = context;
  if (preloadHlsScripts) {
    context.Hls = FakeHls;
    vm.runInNewContext(nativePlaylistScript, context);
  }
  if (beforeStart) beforeStart(context);
  vm.runInNewContext(playerScript, context, { filename: "pingfang-player-1.0.0.js" });

  return {
    context,
    status,
    statusMessage,
    links,
    lineSwitches,
    autoLineSwitches,
    qoeReports,
    timers,
    settings,
    fakeArt,
    fakeVideo,
    buttons,
    FakeArtplayer,
    FakeHls,
    advanceTime(milliseconds) {
      monotonicTime += milliseconds;
    }
  };
}

function runTimer(runtime, delay) {
  const entry = [...runtime.timers.entries()].find(([, timer]) => timer.delay === delay);
  assert.ok(entry, `Expected a ${delay}ms timer`);
  runtime.timers.delete(entry[0]);
  entry[1].handler();
}

const runtime = createRuntime();
const api = runtime.context.PingfangPlayer;

const packageJson = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
assert.match(packageJson.scripts.test, /tests\/player-runtime\.test\.mjs/);
assert.equal(api.version, "1.2.3");
assert.equal(
  api.sourceFromSearch("?url=https://cdn.example/video.m3u8?token=a+b&expires=2"),
  "https://cdn.example/video.m3u8?token=a+b&expires=2",
  "Unescaped source query parameters and plus signs should not be truncated"
);
assert.equal(
  api.sourceFromSearch("?url=https://cdn.example/video.m3u8?token=a%26b%23c&expires=2"),
  "https://cdn.example/video.m3u8?token=a%26b%23c&expires=2",
  "Escapes inside an already-raw signed URL should not be decoded again"
);
assert.equal(
  api.sourceFromSearch("?url=https%3A%2F%2Fcdn.example%2Fvideo.m3u8%3Ftoken%3Da%26expires%3D2"),
  "https://cdn.example/video.m3u8?token=a&expires=2",
  "Escaped source URLs should be decoded once"
);
assert.equal(api.normalizeSource("javascript:alert(1)", runtime.context.location.href), "");
assert.equal(api.normalizeSource("//cdn.example/video.m3u8", runtime.context.location.href), "https://cdn.example/video.m3u8");
assert.equal(api.resolveSourceUrl(), "https://cdn.example/video/index.m3u8?token=a+b&expires=2");
runtime.context.parent.MacPlayer.PlayUrl = "https%3A%2F%2Fcdn.example%2Fencoded.m3u8%3Ftoken%3Da%2526b";
assert.equal(api.resolveSourceUrl(), "https://cdn.example/encoded.m3u8?token=a%26b");
runtime.context.parent.MacPlayer.PlayUrl = "https://cdn.example/video/index.m3u8?token=a+b&expires=2";
assert.equal(api.playbackId("https://cdn.example/video/index.m3u8"), "pingfang:/vodplay/42-1-3.html");
assert.equal(api.sourceType("https://cdn.example/video.mp4?token=1"), "native");
assert.equal(api.sourceType("https://cdn.example/play?id=1"), "m3u8");
assert.equal(
  api.prefersNativeHls(
    {
      canPlayType() {
        return "maybe";
      }
    },
    "Mozilla/5.0 Version/18.5 Safari/605.1.15"
  ),
  true
);
assert.equal(
  api.prefersNativeHls(
    {
      canPlayType() {
        return "maybe";
      }
    },
    "Mozilla/5.0 Chrome/140.0.0.0 Safari/537.36"
  ),
  false
);
assert.equal(
  api.prefersNativeHls(
    {
      canPlayType() {
        return "maybe";
      }
    },
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 CriOS/140.0.0.0 Mobile/15E148 Safari/604.1",
    5
  ),
  true
);
assert.equal(
  api.prefersNativeHls(
    {
      canPlayType() {
        return "maybe";
      }
    },
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.5 Safari/605.1.15",
    5
  ),
  true
);
assert.deepEqual(JSON.parse(JSON.stringify(api.hlsConfig)), {
  enableWorker: true,
  capLevelToPlayerSize: true,
  abrEwmaFastVoD: 2,
  maxBufferLength: 30,
  maxMaxBufferLength: 60,
  backBufferLength: 30
});

assert.equal(runtime.FakeArtplayer.FULLSCREEN_WEB_IN_BODY, false, "ArtPlayer 5.4 should retain the previous iframe web-fullscreen behavior");
assert.equal(runtime.FakeArtplayer.options.autoPlayback, true);
assert.equal(runtime.FakeArtplayer.options.moreVideoAttr.preload, "auto");
assert.equal(runtime.FakeArtplayer.options.type, "m3u8");
assert.equal(runtime.links[0].href, "https://cdn.example");

function coldStart(sourceUrl, userAgent, nativeHls) {
  let domReady;
  const runtime = createRuntime({
    preloadHlsScripts: false,
    beforeStart(context) {
      context.MediaSource = class MediaSource {};
      context.parent.MacPlayer.PlayUrl = sourceUrl;
      context.navigator.userAgent = userAgent;
      context.document.createElement = (tag) => (tag === "video" ? { canPlayType: () => (nativeHls ? "maybe" : "") } : {});
      context.document.readyState = "interactive";
      context.document.addEventListener = (name, handler) => {
        if (name === "DOMContentLoaded") domReady = handler;
      };
    }
  });
  return { runtime, domReady };
}

for (const [url, agent, nativeHls] of [
  ["https://cdn.example/native.m3u8", "iPhone Safari", true],
  ["https://cdn.example/native.mp4", "Chrome", false]
]) {
  const { runtime: native, domReady } = coldStart(url, agent, nativeHls);
  const assets = native.links.slice(1);
  assert.deepEqual(assets.map((node) => node.src), nativeHls ? ["./artplayer/native-verified-playlist.js"] : []);
  assert.equal(native.links[0].href, "https://cdn.example");
  assert.equal(native.links[0].crossOrigin, undefined, "Native media should use the credentialed connection pool");
  domReady();
  for (const asset of assets) asset.onload();
  await new Promise(setImmediate);
  assert.equal(native.FakeArtplayer.options.url, url, "Native playback should start as soon as the page and ArtPlayer are ready");
}

const signedManifest = "https://cdn.example/stream.m3u8?sig=A+B%26C%23D&expires=7";
const cold = coldStart(signedManifest, "Chrome", false);
assert.equal(cold.runtime.links[0].href, "https://cdn.example");
assert.equal(cold.runtime.links[0].crossOrigin, "anonymous");
const preload = cold.runtime.links[1];
assert.deepEqual([preload.rel, preload.as, preload.crossOrigin, preload.href], ["preload", "fetch", "anonymous", signedManifest]);
assert.deepEqual(cold.runtime.links.slice(2).map((node) => node.src), [
  "./artplayer/hls-1.6.16.min.js", "./artplayer/verified-ad-segments.js", "./artplayer/verified-ad-playback.js"
]);
cold.domReady();
assert.equal(cold.runtime.FakeArtplayer.options, undefined, "MSE playback must wait for the requested engine");
cold.runtime.context.Hls = cold.runtime.FakeHls;
for (const asset of cold.runtime.links.slice(2)) asset.onload();
await new Promise(setImmediate);
assert.equal(cold.runtime.FakeArtplayer.options.type, "m3u8");

const failedEngine = coldStart("https://cdn.example/stream.m3u8", "Chrome", true);
failedEngine.runtime.links[2].onerror();
for (const asset of failedEngine.runtime.links.slice(3)) asset.onload();
failedEngine.domReady();
await new Promise(setImmediate);
assert.equal(failedEngine.runtime.links.at(-1).src, "./artplayer/native-verified-playlist.js");
failedEngine.runtime.links.at(-1).onload();
await new Promise(setImmediate);
const fallbackVideo = { canPlayType: () => "maybe" };
failedEngine.runtime.FakeArtplayer.options.customType.m3u8(fallbackVideo, "https://cdn.example/stream.m3u8", failedEngine.runtime.fakeArt);
assert.equal(fallbackVideo.src, "https://cdn.example/stream.m3u8", "Engine download errors should still allow native playback");

const video = {
  canPlayType() {
    return "";
  }
};
const playM3u8 = runtime.FakeArtplayer.options.customType.m3u8;
playM3u8(video, "https://cdn.example/first.m3u8", runtime.fakeArt);
const firstHls = runtime.FakeHls.instances[0];
assert.equal(firstHls.source, "https://cdn.example/first.m3u8");
assert.equal(firstHls.video, video);
firstHls.emit(runtime.FakeHls.Events.MEDIA_ATTACHED);
assert.equal(firstHls.sourceLoads, 1, "Reattaching after media recovery must keep the existing source and playback position");

playM3u8(video, "https://cdn.example/second.m3u8", runtime.fakeArt);
const secondHls = runtime.FakeHls.instances[1];
assert.equal(firstHls.destroyed, true, "Switching a URL should destroy the previous HLS instance");
assert.equal(runtime.fakeArt.hls, secondHls);

secondHls.emit(runtime.FakeHls.Events.ERROR, {
  fatal: true,
  type: runtime.FakeHls.ErrorTypes.MEDIA_ERROR
});
assert.equal(secondHls.recoveries, 1, "The first fatal media error should use bounded HLS recovery");

secondHls.emit(runtime.FakeHls.Events.ERROR, {
  fatal: true,
  type: runtime.FakeHls.ErrorTypes.NETWORK_ERROR
});
assert.equal(runtime.status.hidden, false);
assert.match(runtime.statusMessage.textContent, /线路连接失败/);

runtime.fakeArt.emit("destroy");
assert.equal(secondHls.destroyed, true, "Destroying ArtPlayer should destroy the active HLS instance");

const alternateRuntime = createRuntime({
  alternateAvailable: true,
  videoCurrentTime: 37.5
});
assert.equal(alternateRuntime.buttons.get("lines").textContent, "切换备用线路");
alternateRuntime.buttons.get("lines").click();
assert.deepEqual(alternateRuntime.lineSwitches, [37.5], "A manual line switch should carry the current playback position");

const startupFailoverRuntime = createRuntime({
  alternateAvailable: true,
  videoCurrentTime: 0
});
runTimer(startupFailoverRuntime, 12000);
assert.deepEqual(startupFailoverRuntime.autoLineSwitches, [0], "A startup timeout should automatically switch to a healthy alternate");

let canRetryOriginal = true;
const nativeTimeout = createRuntime({
  alternateAvailable: true,
  beforeStart(context) {
    context.PingFangNativePlaylist = {
      recover() {
        const retry = canRetryOriginal;
        canRetryOriginal = false;
        return retry;
      }
    };
  }
});
runTimer(nativeTimeout, 12000);
assert.equal(nativeTimeout.autoLineSwitches.length, 0, "A slow verified playlist first retries the original URL on this line");
runTimer(nativeTimeout, 12000);
assert.deepEqual(nativeTimeout.autoLineSwitches, [0], "A second timeout resumes normal line recovery");

const stallFailoverRuntime = createRuntime({
  alternateAvailable: true,
  videoCurrentTime: 48
});
stallFailoverRuntime.fakeArt.emit("video:playing");
stallFailoverRuntime.fakeArt.emit("video:waiting");
runTimer(stallFailoverRuntime, 8000);
assert.deepEqual(stallFailoverRuntime.autoLineSwitches, [48], "A sustained playback stall should automatically switch and retain progress");

const pausedStall = createRuntime({ alternateAvailable: true, videoCurrentTime: 48 });
pausedStall.fakeArt.emit("video:playing");
pausedStall.fakeArt.emit("video:waiting");
pausedStall.advanceTime(200);
pausedStall.fakeVideo.paused = true;
pausedStall.fakeArt.emit("video:pause");
pausedStall.fakeArt.emit("video:stalled");
assert.ok(![...pausedStall.timers.values()].some((timer) => timer.delay === 8000), "Pausing a stalled video cancels line switching");
pausedStall.advanceTime(9000);
pausedStall.fakeVideo.paused = false;
pausedStall.fakeArt.emit("video:playing");
assert.equal(pausedStall.qoeReports.at(-1).status, "playing");
assert.equal(pausedStall.qoeReports.at(-1).bufferingMs, 200, "The intentional pause does not count as buffering");
pausedStall.fakeArt.emit("video:waiting");
runTimer(pausedStall, 8000);
assert.deepEqual(pausedStall.autoLineSwitches, [48], "A subsequent real stall still switches lines");

const fatalFailoverRuntime = createRuntime({
  alternateAvailable: true,
  videoCurrentTime: 63
});
const fatalPlayM3u8 = fatalFailoverRuntime.FakeArtplayer.options.customType.m3u8;
fatalPlayM3u8(video, "https://cdn.example/fatal.m3u8", fatalFailoverRuntime.fakeArt);
const fatalHls = fatalFailoverRuntime.FakeHls.instances[0];
fatalHls.emit(fatalFailoverRuntime.FakeHls.Events.ERROR, {
  fatal: true,
  type: fatalFailoverRuntime.FakeHls.ErrorTypes.NETWORK_ERROR
});
assert.deepEqual(fatalFailoverRuntime.autoLineSwitches, [63], "A fatal HLS network error should automatically switch lines");

let fallbackScrolls = 0;
const fallbackRuntime = createRuntime({
  lineList: {
    scrollIntoView() {
      fallbackScrolls += 1;
    }
  }
});
assert.equal(fallbackRuntime.buttons.get("lines").textContent, "查看线路");
fallbackRuntime.buttons.get("lines").click();
assert.equal(fallbackScrolls, 1, "Missing same-episode alternatives should keep the episode-list fallback");
let drawerOpens = 0;
createRuntime({ lineToggle: { click() { drawerOpens += 1; } } }).buttons.get("lines").click();
assert.equal(drawerOpens, 1, "The player should open the mobile drawer when there is no matching alternative");

const resumeRuntime = createRuntime({
  resumeTime: 84.2,
  videoDuration: 180
});
resumeRuntime.fakeArt.emit("video:canplay");
assert.equal(resumeRuntime.fakeVideo.currentTime, 84.2, "A same-episode line switch should restore its session playback position");
assert.match(resumeRuntime.fakeArt.notice.show, /已恢复/);

const nearEndRuntime = createRuntime({
  resumeTime: 176,
  videoDuration: 180
});
nearEndRuntime.fakeArt.emit("video:canplay");
assert.equal(nearEndRuntime.fakeVideo.currentTime, 0, "A resume point near the end should not replay the episode ending");

const qualityRuntime = createRuntime();
const qualityPlayM3u8 = qualityRuntime.FakeArtplayer.options.customType.m3u8;
qualityPlayM3u8(video, "https://cdn.example/quality.m3u8", qualityRuntime.fakeArt);
const qualityHls = qualityRuntime.FakeHls.instances[0];
qualityHls.levels = [
  { width: 1920, height: 1080, bitrate: 5_000_000 },
  { width: 1280, height: 720, bitrate: 2_500_000 },
  { width: 854, height: 480, bitrate: 1_000_000 }
];
qualityHls.bandwidthEstimate = 6_500_000;
qualityHls.emit(qualityRuntime.FakeHls.Events.MANIFEST_PARSED, {});

let qualitySetting = qualityRuntime.fakeArt.setting.find("pingfang-quality");
assert.ok(qualitySetting, "HLS manifests should add an ArtPlayer quality setting");
assert.deepEqual(
  Array.from(qualitySetting.selector, (item) => item.html),
  ["自动", "1080p", "720p", "480p"]
);

qualityHls.emit(qualityRuntime.FakeHls.Events.LEVEL_SWITCHED, { level: 1 });
qualitySetting = qualityRuntime.fakeArt.setting.find("pingfang-quality");
assert.equal(qualitySetting.tooltip, "自动（当前 720p）", "Automatic quality should show the actual active level");
assert.equal(qualityRuntime.qoeReports.at(-1).bandwidthEstimate, 6_500_000);
assert.equal(qualityRuntime.qoeReports.at(-1).currentHeight, 720);

qualitySetting.onSelect(qualitySetting.selector.find((item) => item.level === 0));
assert.equal(qualityHls.nextLevel, 0, "Manual quality should switch to the selected HLS level");
qualityHls.emit(qualityRuntime.FakeHls.Events.LEVEL_SWITCHED, { level: 0 });
assert.equal(qualityRuntime.fakeArt.setting.find("pingfang-quality").tooltip, "1080p");

qualitySetting = qualityRuntime.fakeArt.setting.find("pingfang-quality");
qualitySetting.onSelect(qualitySetting.selector.find((item) => item.level === -1));
assert.equal(qualityHls.nextLevel, -1, "Selecting automatic quality should re-enable HLS adaptive bitrate");

const qoeRuntime = createRuntime();
qoeRuntime.advanceTime(640);
qoeRuntime.fakeArt.emit("video:playing");
assert.equal(qoeRuntime.qoeReports.at(-1).firstFrameMs, 1640, "First-frame time should include the iframe and player scripts loading before bootstrap");

qoeRuntime.fakeVideo.currentTime = 1;
qoeRuntime.fakeArt.emit("video:timeupdate");
qoeRuntime.fakeVideo.currentTime = 2.5;
qoeRuntime.fakeArt.emit("video:timeupdate");
qoeRuntime.fakeArt.emit("video:waiting");
qoeRuntime.advanceTime(420);
qoeRuntime.fakeArt.emit("video:playing");
assert.equal(qoeRuntime.qoeReports.at(-1).bufferingCount, 1);
assert.equal(qoeRuntime.qoeReports.at(-1).bufferingMs, 420);
assert.equal(qoeRuntime.qoeReports.at(-1).playedMs, 1500);

qoeRuntime.fakeArt.emit("video:error");
const failedQoe = qoeRuntime.qoeReports.at(-1);
assert.equal(failedQoe.status, "failed");
assert.equal(failedQoe.errorType, "video_error");
assert.equal("sourceUrl" in failedQoe, false, "QoE payloads must never include signed playback URLs");

for (const [referrer, hostname, protocol, port, redirect] of [
  ["https://www.ping2video.xyz/play/1", "ping2video.xyz", "https:", "", true],
  ["https://ping2video.xyz/play/1", "www.ping2video.xyz", "https:", "", true],
  ["https://www.ping2video.xyz/play/1", "www.ping2video.xyz", "https:", "", false],
  ["https://another.example/play/1", "ping2video.xyz", "https:", "", false],
  ["http://www.ping2video.xyz/play/1", "ping2video.xyz", "https:", "", false],
  ["https://www.ping2video.xyz:8443/play/1", "ping2video.xyz", "https:", "", false]
]) {
  const redirects = [];
  const framed = createRuntime({
    beforeStart(context) {
      context.document.referrer = referrer;
      Object.assign(context.location, {
        origin: protocol + "//" + hostname,
        hostname,
        protocol,
        port,
        pathname: "/static/player/artplayer.html",
        search: "?url=https%3A%2F%2Fcdn.example%2Fvideo.m3u8%3Ftoken%3Da%2Bb%26expires%3D2",
        hash: "#player",
        replace(url) {
          redirects.push(url);
        }
      });
    }
  });
  assert.equal(redirects.length, Number(redirect));
  if (redirect) {
    assert.equal(redirects[0], new URL(referrer).origin + framed.context.location.pathname + framed.context.location.search + "#player");
    assert.equal(framed.FakeArtplayer.options, undefined, "Normalize the frame origin before starting any player");
    assert.equal(framed.links.length, 0, "Origin normalization should not start media or engine requests");
  }
}

const sitePalette = { "--accent": "#f472b6", "--panel": "#17142d", "--text": "#fbf7ff" };
const playerPalette = new Map();
const playerAttributes = new Set();
const siteRoot = { dataset: { theme: "blue-pink-purple" } };
const pageEvents = new Map();
const siteEvents = new Map();
const themeObservers = [];
let siteColorScheme = "dark";
const themedRuntime = createRuntime({
  beforeStart(context) {
    context.document.referrer = "https://ping2video.xyz/static/player/artplayer.html";
    Object.assign(context.location, {
      origin: "https://www.ping2video.xyz",
      hostname: "www.ping2video.xyz",
      protocol: "https:",
      port: "",
      replace() {
        assert.fail("An accessible site root must stop redirects after origin normalization");
      }
    });
    context.parent.document.documentElement = siteRoot;
    context.top = {};
    Object.defineProperty(context.top, "document", {
      get() {
        throw new Error("External outer page");
      }
    });
    context.parent.document.addEventListener = (name, handler) => siteEvents.set(name, handler);
    context.parent.document.removeEventListener = (name) => siteEvents.delete(name);
    context.parent.getComputedStyle = () => ({
      getPropertyValue: (property) => sitePalette[property] || "",
      colorScheme: siteColorScheme
    });
    context.document.documentElement = {
      style: { setProperty: (property, value) => playerPalette.set(property, value) },
      toggleAttribute(name, enabled) {
        if (enabled) playerAttributes.add(name);
        else playerAttributes.delete(name);
      }
    };
    context.addEventListener = (name, handler) => pageEvents.set(name, handler);
    context.MutationObserver = class {
      constructor(callback) {
        this.callback = callback;
        this.disconnected = false;
        themeObservers.push(this);
      }
      observe(root, options) {
        this.root = root;
        this.options = options;
      }
      disconnect() {
        this.disconnected = true;
      }
    };
  }
});
assert.equal(themedRuntime.FakeArtplayer.options.theme, "var(--accent)");
assert.equal(playerPalette.get("--accent"), "#f472b6");
assert.equal(playerPalette.get("--panel"), "#17142d");
assert.equal(playerAttributes.has("data-immersive-icons"), false);
assert.equal(themeObservers[0].root, themedRuntime.context.parent.document.documentElement);
assert.deepEqual(Array.from(themeObservers[0].options.attributeFilter), ["data-theme"]);
sitePalette["--accent"] = "#38bdf8";
siteEvents.get("load")({ target: { tagName: "IMG" } });
assert.equal(playerPalette.get("--accent"), "#f472b6", "Image loads should not recompute player colors");
siteEvents.get("load")({ target: { tagName: "LINK", rel: "stylesheet" } });
assert.equal(playerPalette.get("--accent"), "#38bdf8", "Theme CSS arriving after player startup should refresh its palette");
siteRoot.dataset.theme = "immersive-dark";
themeObservers[0].callback();
assert.equal(playerAttributes.has("data-immersive-icons"), true);
Object.assign(sitePalette, { "--accent": "#ad463c", "--panel": "#faf9f5", "--text": "#252c29" });
siteRoot.dataset.theme = "ink-wash";
siteColorScheme = "light";
themeObservers[0].callback();
assert.equal(playerAttributes.has("data-immersive-icons"), false);
assert.equal(playerPalette.get("--accent"), "#ad463c");
assert.equal(playerPalette.get("--text"), "#252c29");
assert.equal(themedRuntime.context.document.documentElement.style.colorScheme, "light");
pageEvents.get("pagehide")({ persisted: true });
assert.equal(themeObservers[0].disconnected, false, "Back-forward cache should preserve theme synchronization");
themedRuntime.fakeArt.emit("destroy");
assert.equal(themeObservers[0].disconnected, true, "Player destruction should release the parent observer");
assert.equal(siteEvents.has("load"), false, "Player destruction should release stylesheet load listeners");

const externalParent = createRuntime({
  beforeStart(context) {
    Object.defineProperty(context.parent, "document", {
      get() {
        throw new Error("Cross-origin parent");
      }
    });
  }
});
assert.equal(externalParent.context.PingfangPlayerInstance, externalParent.fakeArt, "External embedding should still start playback");

console.log("Player runtime checks passed.");
