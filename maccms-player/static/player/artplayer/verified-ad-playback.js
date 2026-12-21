(function initAdPlayback(global) {
  "use strict";

  // Changing segment numbers or durations can change encryption IVs, byte ranges,
  // external track sync and wall-clock metadata. Only the audited VOD layout is editable.
  function cleanMedia(text, url) {
    var ads = global.PingFangVerifiedAds;
    var ranges = ads.ranges(text, url);
    if (!ranges.length) return text;
    var lines = text.split(/\r?\n/);
    var kept = [];
    var segment = 0;
    var group = 0;
    var cueEndSegment = -1;
    var keptSegments = 0;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      var range = ranges[group];
      var remove = range && segment >= range.first && segment <= range.last;
      if (line.startsWith("#EXT-X-")) {
        if (
          !/^#EXT-X-(?:VERSION:\d+|TARGETDURATION:\d+|MEDIA-SEQUENCE:\d+|PLAYLIST-TYPE:VOD|KEY:METHOD=NONE|DISCONTINUITY|CUE-OUT:DURATION=[\d.]+|CUE-IN|ENDLIST)$/.test(
            line
          )
        )
          return text;
        if (line === "#EXT-X-DISCONTINUITY" && remove) continue;
        if (remove && line.startsWith("#EXT-X-CUE-OUT:")) {
          cueEndSegment = range.last + 1;
          continue;
        }
        if (line === "#EXT-X-CUE-IN" && segment === cueEndSegment) {
          cueEndSegment = -1;
          continue;
        }
      } else if (line.startsWith("#EXTINF:")) {
        if (remove) continue;
      } else if (line && line[0] !== "#") {
        segment++;
        if (remove) {
          if (segment > range.last) group++;
          continue;
        }
        keptSegments++;
      }
      kept.push(lines[i]);
    }
    return keptSegments ? kept.join(text.includes("\r\n") ? "\r\n" : "\n") : text;
  }

  // An unmodified alternate rendition must never share a timeline with a shortened one.
  function onlyVariant(text, base) {
    var lines = text.trim().split(/\r?\n/);
    var variants = lines.filter(function (line) {
      return line.startsWith("#EXT-X-STREAM-INF:");
    });
    var uris = lines.filter(function (line) {
      return line && line[0] !== "#";
    });
    if (
      lines[0] !== "#EXTM3U" ||
      variants.length !== 1 ||
      uris.length !== 1 ||
      /^#EXT-X-(?:MEDIA:|I-FRAME-STREAM-INF:|CONTENT-STEERING:|DEFINE:|SESSION-KEY:)/m.test(text)
    )
      return "";
    try {
      return new URL(uris[0].trim(), base).href;
    } catch (error) {
      return "";
    }
  }

  function hlsConfig(Hls, config, url) {
    if (!global.PingFangVerifiedAds.acceptsSource(url)) return config;
    var child = "";
    class VerifiedPlaylistLoader extends Hls.DefaultConfig.loader {
      load(context, options, callbacks) {
        super.load(
          context,
          options,
          Object.assign({}, callbacks, {
            onSuccess: function (response, stats, loaded, network) {
              var text = response.data;
              var finalUrl = response.url || loaded.url;
              if (typeof text === "string" && global.PingFangVerifiedAds.acceptsSource(finalUrl)) {
                if (loaded.type === "manifest") child = onlyVariant(text, finalUrl);
                if (loaded.type === "manifest" || (loaded.type === "level" && loaded.url === child)) response.data = cleanMedia(text, finalUrl);
              }
              callbacks.onSuccess(response, stats, loaded, network);
            }
          })
        );
      }
    }
    return Object.assign({}, config, { pLoader: VerifiedPlaylistLoader });
  }

  global.PingFangAdPlayback = Object.freeze({ hlsConfig: hlsConfig });
})(window);
