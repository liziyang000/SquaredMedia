(function initVerifiedAds(global) {
  "use strict";

  // Key each verified sequence by its complete first URI. Relative segment names
  // are scoped to the original CDN directory, including for renamed copies.
  var byFirstUri = new Map();
  var origins = new Set();

  function add(host, directory, names, durations) {
    var origin = "https://" + host;
    origins.add(origin);
    var uris = names.map(function (name) {
      return origin + directory + name;
    });
    byFirstUri.set(uris[0], { origin: origin, uris: uris, durations: durations });
  }

  function numbered(prefix, first, count) {
    return Array.from({ length: count }, function (_, i) {
      return prefix + (first + i) + ".ts";
    });
  }

  var liangzi = [4, 4, 4, 4, 4, 4, 1.76];
  ["v.lzcdn27.com", "v.lzcdn31.com"].forEach(function (host) {
    add(host, "/20261003/84_9109598f/2000k/hls/", numbered("751808405d700000", 0, 7), liangzi);
  });
  // All 21 renamed segments matched the known seven files byte for byte.
  [3731396, 3731403, 3731410].forEach(function (first) {
    add("vip.lz-cdn3.com", "/20220731/10428_dae04939/1000k/hls/", numbered("2c5996e608e", first, 7), liangzi);
  });

  var cards = [3, 3, 5, 3, 3, 0.64];
  add("bfikuncdn.com", "/20261119/VD50zTBF/10069kb/hls/", ["9xUWg2jV.ts", "OUef8xUK.ts", "Qp6kFo8D.ts", "ooXnv0U0.ts", "6ZBEHjNb.ts", "hBBHVOQm.ts"], cards);
  add(
    "play.modujx17.com",
    "/20261119/scO5af3x/10137kb/hls/",
    ["vD6Yoytg.ts", "33chNOXO.ts", "Z1c78ctE.ts", "nE13EH20.ts", "9MVwl0GP.ts", "shomRXJZ.ts"],
    cards
  );
  add("play.ly166.com:65", "/stream/6ae7e2ba2ecbabdfc6f89a94/", numbered("index", 0, 3), [7.933333, 8.333333, 1.3]);
  add(
    "play.ly166.com:65",
    "/stream/20261119/6afe980906206cf1f5be2124/2916b8/",
    ["indexcaf6203710cb7D15.jpeg", "indexgfG883Ec6416D2Ea.jpeg", "index83a6fD1DD2G3d3Gf.jpeg", "index1EGbED6DD9CG96eE.jpeg", "indexBD73CEba5E152gEf.jpeg"],
    [4, 4, 4, 4, 1.566667]
  );
  add("v.fengbao14.com", "/video/adjump/time/", numbered("1793281984887000000", 0, 9), [3, 3, 3, 3, 3, 3, 3, 3, 1.76]);

  var feifanFirst = [4.866667, 3.333333, 5.6, 2.866667, 2.966667];
  var feifanSecond = [6.033333, 3.333333, 5.766667, 2.233333];
  var crime = "/20230114/6240_9bc1a121/2000k/hls/";
  var snail = "/20221206/10072_de8493c5/3000k/hls/";
  add(
    "vod.feifei-kan.com",
    crime,
    [
      "c545123dbe50aac79faac8d2fbe0989a.ts",
      "7354aeb9356b33ebbc0b803dbf4de275.ts",
      "79c7576fd503a616468fe5ba1114b0ad.ts",
      "07d6ef8d39915635eb491f0c696a03b4.ts",
      "63a1e7f478cf82b3fb4a53af0d4ca1c2.ts"
    ],
    feifanFirst
  );
  add(
    "vod.feifei-kan.com",
    crime,
    [
      "b431198e88d8083ea284409012a91d92.ts",
      "ff4991a6fe61377f8fa0c05edc7c9c25.ts",
      "702fc0e186ad9d3bca6eff24a1663257.ts",
      "790ec4bfd23f11b4864c658f7a651fb9.ts"
    ],
    feifanSecond
  );
  add(
    "vip.ffzy-play6.com",
    snail,
    [
      "cf5c3016c9eac291abf69a42532ad026.ts",
      "6c674f2f8f0aae2c89d2e46ba73cf1f5.ts",
      "095fd581a5080a32322a8df21639d7f8.ts",
      "45b51c11b3efc71c22f2b99959baa6e0.ts",
      "e9221a42d84b856c6f923f01294528e2.ts"
    ],
    feifanFirst
  );
  add(
    "vip.ffzy-play6.com",
    snail,
    [
      "7f724146b9aa287e15a08eecfdd49fb5.ts",
      "269408a7896e60c497722b99663a0baf.ts",
      "4a1a2dd9554de17331cdb1f9fc6b0885.ts",
      "4c1e61b5bc92e879aef46a3779e9f53a.ts"
    ],
    feifanSecond
  );
  add(
    "vip.ffzy-play6.com",
    snail,
    [
      "6b15d195d982c58fb93316dc5dbd61eb.ts",
      "3d8ddfed813cae8b96bb255dabef4a8c.ts",
      "326fbd9dff6a0065821d5078b4eedbf4.ts",
      "e84e3515f351ec2e145ea126340c6be6.ts",
      "3bf1bcfb08e30d73aa49a49b7018a7af.ts"
    ],
    feifanFirst
  );

  function resolve(uri, base) {
    try {
      return new URL(uri, base);
    } catch (error) {
      return null;
    }
  }

  function acceptsSource(url) {
    var source = resolve(url);
    return !!source && origins.has(source.origin);
  }

  function matches(block, playlist) {
    if (!block.length) return false;
    var first = resolve(block[0].uri, playlist);
    var rule = first && byFirstUri.get(first.href);
    if (!rule || rule.origin !== playlist.origin || rule.uris.length !== block.length) return false;
    return block.every(function (segment, i) {
      var uri = resolve(segment.uri, playlist);
      return uri && uri.href === rule.uris[i] && segment.duration === rule.durations[i];
    });
  }

  function ranges(text, playlistUrl) {
    var playlist = resolve(playlistUrl);
    if (!playlist || !origins.has(playlist.origin) || typeof text !== "string") return [];
    var lines = text.trim().split(/\r?\n/);
    if (lines[0] !== "#EXTM3U" || lines[lines.length - 1] !== "#EXT-X-ENDLIST") return [];
    var result = [];
    var block = [];
    var first = 0;
    var start = 0;
    var end = 0;
    var duration = null;
    for (var i = 1; i < lines.length; i++) {
      var line = lines[i].trim();
      if (line === "#EXT-X-DISCONTINUITY" || line === "#EXT-X-ENDLIST") {
        if (duration !== null || (line === "#EXT-X-ENDLIST" && i !== lines.length - 1)) return [];
        if (matches(block, playlist)) result.push({ start: start, end: end, first: first, last: first + block.length - 1 });
        first += block.length;
        start = end;
        block = [];
      } else if (line.indexOf("#EXTINF:") === 0) {
        var value = /^#EXTINF:(\d+(?:\.\d+)?),/.exec(line);
        if (duration !== null || !value) return [];
        duration = Number(value[1]);
        if (!Number.isFinite(duration) || duration <= 0) return [];
      } else if (/^#EXT-X-(?:STREAM-INF|BYTERANGE|I-FRAMES-ONLY|MAP|SKIP|PART|GAP)(?:$|:)/.test(line)) {
        return [];
      } else if (line && line[0] !== "#") {
        if (duration === null) return [];
        block.push({ uri: line, duration: duration });
        end += duration;
        duration = null;
      }
    }
    return result;
  }

  global.PingFangVerifiedAds = Object.freeze({ acceptsSource: acceptsSource, ranges: ranges });
})(window);
