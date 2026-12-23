import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import { JSDOM } from "jsdom";

const html = readFileSync("addons/vodmerge/application/admin/view_new/vodmerge/index.html", "utf8");
const { window } = new JSDOM(html, { url: "https://example.test/admin/vodmerge#history", runScripts: "outside-only" });
const { document, history, location } = window;
const calls = [];
const item = { issue_id: 42, left_id: 1, right_id: 2, identity_fresh: true, queue: "done" };
window.fetch = async (href) => {
  const params = new URL(href).searchParams;
  const view = params.get("view");
  calls.push(Object.fromEntries(params));
  const data =
    view === "detail"
      ? { ...item, left: { vod_name: "A" }, right: { vod_name: "B" }, left_lines: [], right_lines: [], events: [] }
      : { items: [item], jobs: [], total: 62, page: Number(params.get("page")), has_more: true };
  return { json: async () => ({ code: 1, data }) };
};
const settle = () => new Promise((resolve) => setImmediate(resolve));
const click = async (selector) => {
  document.querySelector(selector).click();
  await settle();
};
async function navigate(action) {
  const changed = once(window, "hashchange", { signal: AbortSignal.timeout(2000) });
  action();
  await changed;
  await settle();
}
try {
  const script = [...document.scripts].find((s) => s.textContent.includes("function loadHistory()"));
  window.eval(script.textContent);
  await settle();
  await click("#wb-history-next");
  await click("#wb-history-body li button");
  assert.equal(location.hash, "#case-42");
  assert.match(document.querySelector("#wb-back").textContent, /返回处理记录/);
  assert.match(document.querySelector("#wb-detail-body").textContent, /影片 A/);
  await navigate(() => document.querySelector("#wb-back").click());
  assert.equal(location.hash, "#history");
  assert.equal(calls.at(-1).page, "2");
  await navigate(() => history.forward());
  assert.equal(calls.at(-1).issue_id, "42");
  await navigate(() => history.back());
  assert.equal(calls.at(-1).page, "2");
  await navigate(() => {
    location.hash = "pending";
  });
  document.querySelector("#wb-query").value = "示例";
  document.querySelector("#wb-search-form").requestSubmit();
  await settle();
  await click("#wb-next");
  await click("#wb-open-42");
  await navigate(() => document.querySelector("#wb-back").click());
  assert.equal(calls.at(-1).view, "list");
  assert.equal(calls.at(-1).page, "2");
  assert.equal(calls.at(-1).q, "示例");
  console.log("VodMerge history, browser navigation and filtered list return passed.");
} finally {
  window.close();
}
