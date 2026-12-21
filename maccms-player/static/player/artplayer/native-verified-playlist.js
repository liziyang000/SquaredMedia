(function initNativePlaylist(global) {
  "use strict";

  var samples = new Map([
    ["https://v.fengbao14.com/video/gulefenghualu/2af26f7843cb/index.m3u8", "bf-gule"],
    ["https://v.fengbao14.com/video/xunsezhongguo2/57b88be6662d/index.m3u8", "bf-color"],
    ["https://play.ly166.com:65/videos/20261128/6b0aa97306206cf1f5ed250d/507abc/index.m3u8", "iqy-antifraud"],
    ["https://play.ly166.com:65/videos/20261121/6b017b10fc05020735a34cea/1fge4b/index.m3u8", "iqy-open"],
    ["https://play.ly166.com:65/videos/20261114/6af7f127fc05020735e17912/b9530d/index.m3u8", "iqy-rain"],
    ["https://play.ly166.com:65/videos/20250119/678c67971672d95e8355adfb/64c0d5/index.m3u8", "iqy-2025"],
    ["https://v.lzcdn27.com/20261114/22051_e530ce04/index.m3u8", "lz-mom"],
    ["https://v.lzcdn27.com/20261130/22973_ca700d0b/index.m3u8", "lz-boy"],
    ["https://v.lzcdn31.com/20260401/4265_5ccf1621/index.m3u8", "lz-boy-cn"],
    ["https://vip.lz-cdn3.com/20220731/10428_dae04939/index.m3u8", "lz-classic"],
    ["https://bfikuncdn.com/20261115/hMb5PU96/index.m3u8", "ik-mom"],
    ["https://bfikuncdn.com/20261116/hHLk6rUB/index.m3u8", "ik-crash"],
    ["https://play.modujx17.com/20261116/qinK10xt/index.m3u8", "md-crash"],
    ["https://play.modujx17.com/20261115/lefOQntF/index.m3u8", "md-mom"],
    ["https://vod.feifei-kan.com/20230114/6240_9bc1a121/index.m3u8", "ff-crime"],
    ["https://vip.ffzy-play6.com/20221206/10072_de8493c5/index.m3u8", "ff-snail"]
  ]);
  var active = new WeakMap();

  function cancel(video) {
    active.delete(video);
  }

  function start(video, source) {
    var previous = active.get(video);
    if (previous && previous.source === source && !previous.endpoint) {
      // ArtPlayer retries its configured URL after the original CDN may already be playing.
      return video.src === source && !video.error;
    }
    active.delete(video);
    var sample = samples.get(source);
    if (!sample) return false;
    var endpoint;
    try {
      var page = global.parent.document.querySelector("[data-verified-playlist-endpoint]");
      if (!page) return false;
      endpoint = new URL(page.getAttribute("data-verified-playlist-endpoint"), global.parent.location.href);
    } catch (error) {
      return false;
    }
    if (endpoint.origin !== global.location.origin) return false;
    endpoint.searchParams.set("sample", sample);

    active.set(video, { source: source, endpoint: endpoint.href });
    video.src = endpoint.href;
    return true;
  }

  function recover(video) {
    var state = active.get(video);
    if (!state || !state.endpoint || video.src !== state.endpoint) return false;
    state.endpoint = "";
    video.src = state.source;
    return true;
  }

  global.PingFangNativePlaylist = Object.freeze({ start: start, cancel: cancel, recover: recover });
})(window);
