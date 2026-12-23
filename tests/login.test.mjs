import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const app = readFileSync(new URL("../template/pingfangvideo/js/app.js", import.meta.url), "utf8");
const loginSource = app.slice(app.indexOf("  function setLoginSubmitting("), app.indexOf("  function initLoginControls("));
const homeSource = app.slice(app.indexOf("  function normalizeHomeUrl("), app.indexOf("  function queueSiteNotice("));
const settle = () => new Promise((resolve) => setImmediate(resolve));

function fixture(request, { href = "https://example.test/user/login", referrer = "", captcha = true } = {}) {
  const attributes = new Map();
  const notices = [];
  const requests = [];
  const timers = new Map();
  let timerId = 0;
  let focused;
  const element = (value = "") => ({
    value,
    textContent: "",
    hidden: true,
    focus() {
      focused = this;
    },
    scrollIntoView() {},
    setAttribute(name, value) {
      attributes.set(name, value);
    },
    getAttribute(name) {
      return attributes.get(name) ?? null;
    }
  });
  const button = element();
  button.textContent = "登录";
  button.disabled = false;
  const error = element();
  const verify = captcha ? element("6B8Y") : null;
  const image = captcha ? { src: "https://example.test/verify/index?size=4" } : null;
  const fields = { user_name: "demo", user_pwd: "demo123", verify: "6B8Y" };
  const form = Object.assign(new EventTarget(), {
    dataset: {},
    action: "https://example.test/pingfangdevice/login",
    method: "post",
    fields,
    setAttribute(name, value) {
      attributes.set(name, value);
    },
    getAttribute: () => "/",
    querySelector(selector) {
      if (selector === '[type="submit"]') return button;
      if (selector === "[data-login-error]") return error;
      if (selector === ".mac_verify_img") return image;
      if (selector === ".login-captcha-preview") return null;
      if (selector === 'input[name="verify"]:not([type="hidden"])') return verify;
      throw new Error("Unexpected login selector " + selector);
    }
  });
  class LoginFormData {
    constructor(target) {
      this.fields = { ...target.fields };
    }
    get(name) {
      return this.fields[name] ?? null;
    }
  }
  const window = {
    location: { href },
    FormData: LoginFormData,
    fetch(url, options) {
      requests.push({ url, options });
      return request(url, options);
    },
    setTimeout(callback, delay) {
      timers.set(++timerId, { callback, delay });
      return timerId;
    },
    clearTimeout(id) {
      timers.delete(id);
    }
  };
  const runtime = {
    window,
    document: { referrer },
    URL,
    AbortController,
    FormData: LoginFormData,
    queueSiteNotice: (message, status) => notices.push({ message, status })
  };
  new Script(homeSource + loginSource).runInNewContext(runtime);
  const page = new AbortController();
  const root = { querySelectorAll: () => [form] };
  runtime.initLoginForms(root, page.signal);
  runtime.initLoginForms(root, page.signal);
  return {
    runtime,
    form,
    button,
    error,
    verify,
    image,
    window,
    notices,
    requests,
    timers,
    page,
    focused: () => focused,
    submit: () => form.dispatchEvent(new Event("submit", { cancelable: true })),
    expire() {
      const [[id, timer]] = timers;
      assert.equal(timer.delay, 10000, "every login has the same ten-second deadline");
      timers.delete(id);
      timer.callback();
    }
  };
}

const response = (data, status = 200) => new Response(JSON.stringify(data), { status });
const pendingRequest = (_url, { signal }) =>
  new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
  });

for (const [name, request, message] of [
  ["credentials", async () => response({ code: 1003, msg: "账号或密码错误" }), "账号或密码错误"],
  ["captcha", async () => response({ code: 1002, msg: "验证码错误" }), "验证码错误"],
  ["device session", async () => response({ code: 1004, msg: "设备会话创建失败，请重试" }, 500), "设备会话创建失败，请重试"],
  ["native exception", async () => response({ code: 1004, msg: "登录服务暂时不可用，请稍后重试" }, 500), "登录服务暂时不可用，请稍后重试"],
  [
    "network",
    async () => {
      throw new TypeError("Fixture network error");
    },
    "登录请求失败，请稍后重试"
  ],
  ["proxy HTML", async () => new Response("<html>Bad gateway</html>", { status: 502 }), "登录请求失败，请稍后重试"],
  ["invalid JSON shape", async () => response(null), "登录请求失败，请稍后重试"]
]) {
  const test = fixture(request);
  assert.equal(test.submit(), false);
  test.submit();
  assert.equal(test.button.disabled, true);
  await settle();
  assert.equal(test.requests.length, 1, name + " must reject concurrent submissions and duplicate bindings");
  assert.equal(test.error.textContent, message);
  assert.equal(test.error.hidden, false);
  assert.equal(test.button.disabled, false);
  assert.equal(test.button.textContent, "登录");
  assert.equal(test.verify.value, "");
  assert.equal(test.focused(), test.verify);
  assert.ok(new URL(test.image.src).searchParams.has("_"));
  assert.equal(new URL(test.image.src).searchParams.get("size"), "4");
  assert.equal(test.form.fields.user_name, "demo");
  assert.equal(test.form.fields.user_pwd, "demo123");
  assert.equal(test.window.location.href, "https://example.test/user/login");
  assert.equal(test.timers.size, 0);
}

let attempt = 0;
const timed = fixture((url, options) => (++attempt === 1 ? pendingRequest(url, options) : Promise.resolve(response({ code: 1, msg: "登录成功" }))));
timed.submit();
await settle();
timed.expire();
await settle();
assert.equal(timed.requests[0].options.signal.aborted, true);
assert.equal(timed.error.textContent, "登录请求超时，请重试");
assert.equal(timed.button.disabled, false);
timed.form.fields.verify = "K4M9";
timed.submit();
assert.equal(timed.error.hidden, true, "a retry clears the old error before making its request");
await settle();
assert.equal(timed.window.location.href, "/", "a successful retry must navigate normally");
assert.equal(timed.notices[0].message, "登录成功");

const withoutCaptcha = fixture(async () => response({ code: 1003, msg: "账号或密码错误" }), { captcha: false });
withoutCaptcha.submit();
await settle();
assert.equal(withoutCaptcha.focused(), withoutCaptcha.error, "captcha-disabled sites must focus the form error");

const detached = fixture(pendingRequest);
detached.submit();
await settle();
detached.page.abort();
await settle();
assert.equal(detached.requests[0].options.signal.aborted, true);
assert.equal(detached.error.hidden, true, "leaving a static preview must not show a stale login error");
assert.equal(detached.focused(), undefined);
assert.equal(detached.timers.size, 0);

for (const [target, referrer, expected] of [
  ["/vod/detail?id=42#episodes", "", "https://example.test/vod/detail?id=42#episodes"],
  ["/index.php?route=category&year=2025", "", "https://example.test/index.php?route=category&year=2025"],
  ["", "https://example.test/vod/play?id=42", "https://example.test/vod/play?id=42"],
  ["https://other.test/", "", "/"],
  ["//other.test/", "", "/"],
  ["javascript:alert(1)", "", "/"],
  ["/user/login", "", "/"],
  ["", "https://other.test/", "/"],
  ["", "", "/"]
]) {
  const href = "https://example.test/user/login" + (target ? "?redirect=" + encodeURIComponent(target) : "");
  const test = fixture(async () => response({ code: "1", msg: "登录成功" }), { href, referrer });
  test.submit();
  await settle();
  assert.equal(test.window.location.href, expected, "login return target " + target);
  assert.equal(test.notices[0].message, "登录成功");
  assert.equal(test.error.hidden, true);
  assert.equal(test.timers.size, 0);
}

console.log("Login errors, timeout, retry and return navigation passed.");
