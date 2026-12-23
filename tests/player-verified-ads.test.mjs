import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const context = { window: {}, URL };
const script = new URL("../maccms-player/static/player/artplayer/verified-ad-segments.js", import.meta.url);
vm.runInNewContext(readFileSync(script, "utf8"), context);
const ads = context.window.PingFangVerifiedAds;
const source = "https://bfikuncdn.com/20261115/hMb5PU96/1664kb/hls/index.m3u8";
const directory = "/20261119/VD50zTBF/10069kb/hls/";
const names = ["9xUWg2jV", "OUef8xUK", "Qp6kFo8D", "ooXnv0U0", "6ZBEHjNb", "hBBHVOQm"];
const durations = [3, 3, 5, 3, 3, 0.64];
const ad = names.map((name, i) => `#EXTINF:${durations[i]},\n${directory}${name}.ts`).join("\n");
const content = "#EXTINF:10,\nshow.ts";
const cut = "#EXT-X-DISCONTINUITY";

function playlist(...parts) {
  return ["#EXTM3U", ...parts, "#EXT-X-ENDLIST"].join("\n");
}

function ranges(text, url = source) {
  return structuredClone(ads.ranges(text, url));
}

assert.equal(ads.acceptsSource(source), true);
assert.equal(ads.acceptsSource("https://play.ly166.com:65/test.m3u8"), true);
for (const unsupported of ["https://play.ly166.com/test.m3u8", "https://bfikuncdn.com.example/test.m3u8", "invalid"]) {
  assert.equal(ads.acceptsSource(unsupported), false);
}

const vod = playlist(content, cut, "#EXT-X-KEY:METHOD=NONE", ad, cut, content, cut, ad);
const hits = ranges(vod);
assert.deepEqual(hits.map(({ first, last }) => [first, last]), [[1, 6], [8, 13]]);
assert.equal(hits[0].start, 10);
assert.ok(Math.abs(hits[0].end - 27.64) < 1e-8);
assert.ok(Math.abs(hits[1].start - 37.64) < 1e-8);
assert.ok(Math.abs(hits[1].end - 55.28) < 1e-8);
assert.deepEqual(ranges(vod.replaceAll("\n", "\r\n")), hits);

for (const edited of [
  ad.replace("Qp6kFo8D.ts", "regular.ts"),
  ad.replace("Qp6kFo8D.ts", "ooXnv0U0.ts"),
  ad.replace("#EXTINF:5,", "#EXTINF:4,"),
  ad.replace(directory, "https://unknown.example" + directory),
  ad.replace(directory, "/other-copies/"),
  ad.replace("9xUWg2jV.ts", "9xUWg2jV.ts?clip=show"),
  ad.split("\n").slice(0, -2).join("\n"),
  ad + "\n" + content
]) {
  assert.deepEqual(ranges(playlist(content, cut, edited, cut, content)), []);
}
assert.deepEqual(ranges(vod, "https://unknown.example/index.m3u8"), []);
assert.deepEqual(ranges(vod.replaceAll(directory, "https://bfikuncdn.com" + directory), "https://play.modujx17.com/index.m3u8"), []);
assert.deepEqual(ranges(vod.replace("#EXT-X-ENDLIST", "")), []);
assert.deepEqual(ranges(vod.replace(content, "#EXTINF:bad,\nshow.ts")), []);
assert.deepEqual(ranges(vod.replace(content, "#EXT-X-BYTERANGE:50@100\n" + content)), []);
assert.deepEqual(ranges(playlist(content, cut, "#EXT-X-CUE-OUT:30", content, "#EXT-X-CUE-IN", cut)), []);

const oldDir = "https://vip.lz-cdn3.com/20220731/10428_dae04939/1000k/hls/";
const renamed = [4, 4, 4, 4, 4, 4, 1.76].map((d, i) => `#EXTINF:${d},\n2c5996e608e${3731396 + i}.ts`).join("\n");
assert.equal(ranges(playlist(content, cut, renamed, cut, content), oldDir + "mixed.m3u8").length, 1);
assert.deepEqual(ranges(playlist(content, cut, renamed, cut, content), oldDir + "other/mixed.m3u8"), []);
