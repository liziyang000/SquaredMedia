import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import { JSDOM } from "jsdom";

const html = readFileSync("addons/vodmerge/application/admin/view_new/vodmerge/index.html", "utf8");
const { window } = new JSDOM(html, { url: "https://example.test/admin/vodmerge#history", runScripts: "outside-only" });
const { document, history, location } = window;
const calls = [];
const item = { issue_id: 42, left_id: 1, right_id: 2, identity_fresh: true, queue: "done" };
let items = [item];
let resolveJobs;
window.fetch = async (href) => {
  const params = new URL(href, location.href).searchParams;
  const view = params.get("view");
  calls.push(Object.fromEntries(params));
  if (params.has("before")) {
    await new Promise((resolve) => { resolveJobs = resolve; });
    return { json: async () => ({ code: 1, data: [] }) };
  }
  const data =
    view === "detail"
      ? { ...item, issue_id: Number(params.get("issue_id")), left: { vod_name: "A" }, right: { vod_name: "B" }, left_lines: [], right_lines: [], events: [] }
      : { items, jobs: [], total: items.length ? 62 : 0, page: Number(params.get("page")), has_more: items.length > 0 };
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
  for (const script of document.scripts) window.eval(script.textContent);
  await settle();
  assert.deepEqual(calls.map((call) => call.view), ["history"], "The hidden collection must not load or block the workbench");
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
  assert.equal(document.activeElement.id, "wb-open-42");
  await click("#wb-open-42");
  items = [{ ...item, issue_id: 43 }];
  await navigate(() => document.querySelector("#wb-back").click());
  assert.equal(document.activeElement.id, "wb-open-43", "Keep keyboard focus in the list after a review removes the previous row");
  await click("#wb-open-43");
  items = [];
  await navigate(() => document.querySelector("#wb-back").click());
  assert.equal(document.activeElement.id, "wb-query");
  await navigate(() => { location.hash = "collection"; });
  assert.equal(calls.at(-1).before, "0");
  await navigate(() => { location.hash = "pending"; });
  assert.equal(document.querySelector("#wb-query").disabled, false);
  assert.equal(document.querySelector("#wb-next").disabled, true);
  resolveJobs();
  await settle();
  assert.equal(document.querySelector("#wb-next").disabled, true, "A delayed collection response must not enable pagination");
  await navigate(() => { location.hash = "collection"; });
  assert.equal(calls.filter((call) => call.before !== undefined).length, 1);
  console.log("VodMerge history, browser navigation and filtered list return passed.");
} finally {
  window.close();
}
