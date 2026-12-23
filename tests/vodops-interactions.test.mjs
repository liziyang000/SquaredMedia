import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const settle = () => new Promise((resolve) => setImmediate(resolve));

function workspace(t, path, fetch, prepare) {
  const html = readFileSync("addons/vodops/" + path + "/index.html", "utf8");
  const { window } = new JSDOM(html, { url: "https://example.test/admin/videos?page=3", runScripts: "outside-only" });
  t.after(() => window.close());
  window.fetch = fetch;
  prepare(window);
  for (const script of window.document.scripts) {
    window.eval(script.textContent.replace("{:intval($config['worker_limit'] ?? 20)}", "20"));
  }
  return window;
}

test("VodOps preserves both pager links when Back restores page 3 after filtering", async (t) => {
  const pages = [];
  const window = workspace(
    t,
    "view/videos",
    async (url) => {
      const page = Number(new URL(url, window.location).searchParams.get("page"));
      pages.push(page);
      const data = { page, data: [], has_prev: page > 1, has_next: true, prev_url: "?page=" + (page - 1), next_url: "?page=" + (page + 1) };
      return Response.json({ code: 1, data });
    },
    ({ document }) => {
      const root = document.querySelector("[data-vod-library]");
      root.dataset.listUrl = "/admin/videosData";
      root.dataset.pageUrl = "/admin/videos";
      root.querySelector("[data-library-page-label]").textContent = "3";
      root.querySelectorAll("[data-library-page]").forEach((link, index) => {
        link.dataset.libraryPage = index ? "4" : "2";
        link.hidden = false;
      });
    }
  );
  const { document, history } = window;
  const [previous, next] = document.querySelectorAll("[data-library-page]");
  document.getElementById("vodLibraryFilters").requestSubmit();
  await settle();
  assert.equal(previous.hidden, true);
  const changed = once(window, "popstate", { signal: AbortSignal.timeout(2000) });
  history.back();
  await changed;
  await settle();
  assert.deepEqual(pages, [1, 3]);
  assert.equal(previous.hidden, false);
  assert.equal(previous.search, "?page=2");
  assert.equal(next.search, "?page=4");
  previous.click();
  await settle();
  assert.deepEqual(pages, [1, 3, 2]);
});

test("Quality repair retries the same issue and reports the result only in its own row", async (t) => {
  const requests = [];
  const { document } = workspace(
    t,
    "application/admin/view_new/vodops",
    async (url, { body }) => {
      requests.push([url, body.get("issue_id")]);
      if (requests.length === 1) throw new Error("读取超时");
      return Response.json({ code: 1, data: { issue_id: 42, supported: true, result_status: "fixed", current_value: "2025" } });
    },
    ({ document }) => {
      const row = document.querySelector("[data-vodops-issue-id]");
      row.dataset.vodopsIssueId = "42";
      row.querySelector("[data-vodops-repair-button]").dataset.issueId = "42";
      const other = row.cloneNode(true);
      other.dataset.vodopsIssueId = "43";
      row.before(other);
    }
  );
  const row = document.querySelector('[data-vodops-issue-id="42"]');
  const trigger = row.querySelector("[data-vodops-repair-button]");
  trigger.click();
  await settle();
  assert.match(document.getElementById("vodopsRepairLoading").textContent, /读取超时/);
  const retry = document.getElementById("vodopsRepairRetry");
  assert.equal(retry.hidden, false);
  retry.click();
  await settle();
  assert.equal(retry.hidden, true);
  document.getElementById("vodopsRepairRecheck").click();
  await settle();
  assert.deepEqual(
    requests.map(([, id]) => id),
    ["42", "42", "42"]
  );
  assert.match(requests[2][0], /recheckIssue/);
  assert.equal(document.activeElement, trigger);
  assert.equal(row.querySelector("[data-vodops-current-value]").textContent, "2025");
  assert.match(row.querySelector("[data-vodops-quality-feedback]").textContent, /复检完成/);
  assert.equal(document.querySelector('[data-vodops-issue-id="43"] [data-vodops-quality-feedback]').textContent, "");
  assert.ok(row.querySelector('a[href*="vod/info"]'));
});

test("Douban sync requires explicit choices, guards a pending update and reopens the last result read-only", async (t) => {
  const changes = [
    { field: "vod_year", label: "年份", before: "2024", after: "2025" },
    { field: "vod_area", label: "地区", before: "中国", after: "美国" }
  ];
  const submissions = [];
  let complete;
  const { document, Event } = workspace(
    t,
    "view/index",
    async (url, { body }) => {
      if (url.includes("previewManualSync")) return Response.json({ code: 1, data: { vod_id: 7, context_token: "preview-7", changes } });
      submissions.push(body);
      if (submissions.length === 1) return Response.json({ code: 0, msg: "更新失败" });
      return new Promise((resolve) => {
        complete = resolve;
      });
    },
    (window) => {
      window.confirm = () => true;
      const trigger = window.document.querySelector("[data-manual-sync-button]");
      trigger.dataset.vodId = "7";
      trigger.disabled = false;
      const dialog = window.document.getElementById("doubanSyncResult");
      dialog.showModal = () => {
        dialog.open = true;
      };
      dialog.close = () => {
        dialog.open = false;
        dialog.dispatchEvent(new window.Event("close"));
      };
    }
  );
  const trigger = document.querySelector("[data-manual-sync-button]");
  const dialog = document.getElementById("doubanSyncResult");
  const apply = dialog.querySelector('[data-douban-action="apply-manual-sync"]');
  const close = dialog.querySelector("[data-sync-close]");
  trigger.click();
  await settle();
  assert.ok(dialog.open);
  const [first, second] = dialog.querySelectorAll("[data-manual-sync-field]");
  assert.ok(!first.checked && !second.checked && apply.disabled);
  first.click();
  assert.equal(dialog.querySelector("[data-manual-sync-count]").textContent, "已选 1 项");
  apply.click();
  await settle();
  assert.match(dialog.querySelector("[data-sync-state]").textContent, /更新失败/);
  assert.ok(first.checked && !apply.disabled && !close.disabled);
  apply.click();
  apply.click();
  assert.equal(submissions.length, 2);
  assert.deepEqual(submissions[1].getAll("fields[]"), ["vod_year"]);
  assert.equal(submissions[1].get("context_token"), "preview-7");
  assert.equal(submissions[1].get("confirm"), "1");
  assert.ok(close.disabled && first.matches(":disabled"));
  assert.equal(dialog.dispatchEvent(new Event("cancel", { cancelable: true })), false);
  complete(Response.json({ code: 1, data: { vod_id: 7, vod_name: "示例", changes: changes.slice(0, 1) } }));
  await settle();
  assert.ok(dialog.open && !close.disabled);
  close.click();
  assert.equal(document.activeElement, trigger);
  const details = document.getElementById("doubanShowSyncResult");
  assert.equal(details.hidden, false);
  details.click();
  assert.ok(dialog.open);
  assert.match(dialog.textContent, /2025/);
  assert.equal(dialog.querySelector("[data-manual-sync-field]"), null);
  assert.ok(dialog.querySelector("[data-manual-sync-actions]").hidden);
  close.click();
  assert.equal(document.activeElement, details);
  assert.equal(submissions.length, 2);
});
