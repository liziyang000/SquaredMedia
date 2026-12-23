import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const context = { window: {}, URL };
for (const name of ["verified-ad-segments", "verified-ad-playback"]) {
  const file = new URL(`../maccms-player/static/player/artplayer/${name}.js`, import.meta.url);
  vm.runInNewContext(readFileSync(file, "utf8"), context);
}
const base = "https://v.fengbao14.com/video/show/";
const ad = Array.from({ length: 9 }, (_, i) => `#EXTINF:${i === 8 ? 1.76 : 3},\n/video/adjump/time/1793281984887000000${i}.ts`).join("\n");
const head = "#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:5\n#EXT-X-MEDIA-SEQUENCE:0\n";
const intro = "#EXTINF:5,\nintro.ts\n";
const scene = "#EXTINF:4.50,\nscene.ts?sig=9\n";
const boundary = "#EXT-X-DISCONTINUITY\n";
const end = "#EXT-X-ENDLIST\n";
const original = head + intro + boundary + ad + "\n" + boundary + scene + end;
const shortened = head + intro + boundary + scene + end;
const master = "#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=200000\nmedia.m3u8\n";
let next;
class Loader {
  load(ctx, opts, callbacks) {
    callbacks.onSuccess({ url: next.finalUrl, data: next.text }, 47, ctx, 96);
  }
}
const config = Object.freeze({ enableWorker: true });
const Hls = { DefaultConfig: { loader: Loader } };
const api = context.window.PingFangAdPlayback;
assert.equal(api.hlsConfig(Hls, config, "https://another.example/a.m3u8"), config);
function session() {
  const opts = api.hlsConfig(Hls, config, base + "master.m3u8");
  assert.equal(opts.enableWorker, true);
  return function request(type, file, text, finalUrl = base + file) {
    next = { text, finalUrl };
    const ctx = { type, url: base + file };
    let result;
    new opts.pLoader(opts).load(
      ctx,
      {},
      {
        onSuccess(response, stats, context, network) {
          assert.equal(stats, 47);
          assert.equal(context, ctx);
          assert.equal(network, 96);
          result = response.data;
        }
      }
    );
    return result;
  };
}
const request = session();
assert.equal(request("manifest", "media.m3u8", original), shortened);
assert.equal(request("manifest", "media.m3u8", original.replaceAll("\n", "\r\n")), shortened.replaceAll("\n", "\r\n"));
assert.equal(request("manifest", "master.m3u8", master), master);
assert.equal(request("level", "media.m3u8", original), shortened);
assert.equal(request("audioTrack", "media.m3u8", original), original);
assert.equal(request("level", "media.m3u8", original, "https://unknown.example/redirected.m3u8"), original);
for (const extra of ['#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",URI="audio.m3u8"\n', "#EXT-X-STREAM-INF:BANDWIDTH=900000\nhigh.m3u8\n"]) {
  request("manifest", "master.m3u8", master + extra);
  assert.equal(request("level", "media.m3u8", original), original);
}
for (const tag of ['#EXT-X-KEY:METHOD=AES-128,URI="key"', "#EXT-X-BYTERANGE:1000", '#EXT-X-MAP:URI="init"', "#EXT-X-PROGRAM-DATE-TIME:2026-01-01T00:00:00Z"]) {
  const unsupported = original.replace(intro, tag + "\n" + intro);
  assert.equal(request("manifest", "media.m3u8", unsupported), unsupported);
}
const cue = original.replace(ad, "#EXT-X-KEY:METHOD=NONE\n#EXT-X-CUE-OUT:DURATION=25.76\n" + ad).replace(scene, "#EXT-X-CUE-IN\n" + scene);
assert.equal(request("manifest", "media.m3u8", cue), shortened.replace(boundary, "#EXT-X-KEY:METHOD=NONE\n" + boundary));
const otherCue = "#EXT-X-CUE-IN\n" + scene;
assert.equal(request("manifest", "media.m3u8", original.replace(scene, otherCue)), shortened.replace(scene, otherCue));
const allAd = head + boundary + ad + "\n" + end;
assert.equal(request("manifest", "media.m3u8", allAd), allAd);
const unknownAd = original.replace("17932819848870000003.ts", "normal.ts");
assert.equal(request("manifest", "media.m3u8", unknownAd), unknownAd);
console.log("Verified HLS loader, unchanged program URIs, and unsafe-to-trim playlist fallbacks");
