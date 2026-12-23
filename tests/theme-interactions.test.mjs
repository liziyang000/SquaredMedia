import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

const app = readFileSync("template/pingfangvideo/js/app.js", "utf8");
const settle = () => new Promise((resolve) => setImmediate(resolve));
const page = (html) => {
  const { window } = new JSDOM(html, { url: "https://example.test/watch/a", runScripts: "outside-only", pretendToBeVisual: true });
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  return window;
};
const lines = `
<div class="episode-box" data-source-quality-sid="1"><span data-source-quality-result></span><div class="episode-grid">
 <a href="/watch/a" class="is-active" aria-current="page" data-source-quality-nid="1">第１集</a>
 <a href="/watch/b" data-source-quality-nid="2">第2集</a>
</div></div>
<div class="episode-box" data-source-quality-sid="2"><span data-source-quality-result></span><div class="episode-grid">
 <a href="/watch/trailer" data-source-quality-nid="1">预告片</a>
 <a href="/watch/c" data-source-quality-nid="2">EP01</a>
</div></div>`;
{
  const w = page(`<a data-source-quality-primary href="/watch/a"></a>
  <div class="content-section"><div data-source-quality-panel data-source-quality-vod-id="42" data-source-quality-endpoint="/quality">
    <select data-source-quality-episode><option value="1">第１集</option><option value="2">第2集</option></select>
    <button data-source-quality-run></button><p data-source-quality-summary></p>
  </div>${lines}</div>`);
  const d = w.document;
  const primary = d.querySelector("[data-source-quality-primary]");
  const select = d.querySelector("select");
  const sources = [
    { sid: 1, nid: 1, from: "A", episode_name: "01", available: true, quality_rank: 2, status: "available" },
    { sid: 2, nid: 1, from: "B", episode_name: "预告片", available: true, quality_rank: 1, recommended: true, status: "available" }
  ];
  w.fetch = async () => ({ json: async () => ({ code: 1, data: { sources } }) });
  w.eval(app);
  await settle();
  assert.match(d.querySelector("p").textContent, /1\/2 .*推荐 A/);
  assert.equal(primary.pathname, "/watch/a");
  assert.deepEqual(JSON.parse(w.sessionStorage.getItem("pingfang_source_quality_preference_v1_42_1")).rankedSids, ["1"]);
  assert.equal(d.querySelector(".episode-grid .is-source-recommended").pathname, "/watch/a");
  assert.equal(d.querySelectorAll(".is-recommended").length, 1);
  sources[1].episode_name = "第1集";
  d.querySelector('[href="/watch/trailer"]').textContent = "第1集";
  d.querySelector("button").click();
  await settle();
  assert.equal(primary.pathname, "/watch/a", "duplicate labels on B must not win");
  w.fetch = async () => {
    throw Error("offline");
  };
  d.querySelector("button").click();
  await settle();
  assert.equal(w.sessionStorage.getItem("pingfang_source_quality_preference_v1_42_1"), null);
  select.value = "2";
  select.dispatchEvent(new w.Event("change"));
  await settle();
  assert.equal(primary.pathname, "/watch/b");
  assert.equal(d.querySelectorAll(".is-source-recommended,.is-recommended").length, 0);
  w.close();
}
{
  const w = page(
    `<div class="player-page" data-source-quality-vod-id="42" data-source-quality-nid="1" data-source-quality-sid="1"><div class="player-shell"><video></video></div></div><div id="episodeList">${lines}</div>`
  );
  const d = w.document;
  d.querySelector("video").currentTime = 57;
  w.eval(app);
  d.addEventListener("click", (event) => event.preventDefault());
  const click = (slug, options = {}) =>
    d.querySelector('[href="/watch/' + slug + '"]').dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true, ...options }));
  click("trailer");
  click("b");
  click("c", { ctrlKey: true });
  const key = "pingfang_alternate_playback_resume_v1";
  assert.equal(w.sessionStorage.getItem(key), null);
  click("c");
  assert.equal(JSON.parse(w.sessionStorage.getItem(key)).target, "https://example.test/watch/c");
  assert.equal(JSON.parse(w.sessionStorage.getItem("pingfang_pending_playback_switch_v1")).nid, "2");
  w.history.pushState({}, "", "/watch/c");
  assert.equal(w.PingFangVideo.consumeAlternatePlaybackResume(), 57);
  assert.equal(w.PingFangVideo.consumeAlternatePlaybackResume(), 0);
  w.close();
}
for (const path of ["template/pingfangvideo/html/pingfangdevice/index.html", "addons/pingfangdevice/view/index/index.html"]) {
  const w = page(readFileSync(path, "utf8").replace(/\{if condition=['"]\$vo.revoked_time gt 0['"]\} device-status-offline\{\/if\}/g, ""));
  const d = w.document;
  const button = d.querySelector("[data-device-revoke]");
  const card = button.closest(".device-card");
  const script = [...d.scripts].find((s) => s.textContent.includes("data-device-revoke"));
  w.eval(script.textContent);
  let attempts = 0;
  w.fetch = async () => ({ json: async () => (++attempts === 1 ? { code: 1004, msg: "操作失败" } : { code: 1, msg: "设备已下线" }) });
  w.confirm = () => false;
  button.click();
  assert.equal(attempts, 0);
  w.confirm = () => true;
  button.click();
  await settle();
  assert.equal(button.disabled, false);
  assert.equal(card.querySelector("[role=status]").textContent, "操作失败");
  button.click();
  await settle();
  assert.equal(card.querySelector(".device-status").textContent, "已下线");
  assert.equal(button.isConnected, false);
  assert.ok(card.querySelector("details summary"));
  w.close();
}
console.log("Template source selection, same-episode resume and device actions passed.");
