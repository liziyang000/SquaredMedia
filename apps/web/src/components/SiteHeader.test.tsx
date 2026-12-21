import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TestRoutingProvider } from "../app/routing";
import { SiteHeader } from "./SiteHeader";

function renderHeader() {
  return render(
    <TestRoutingProvider href="/">
      <SiteHeader siteName="平方影视" categories={[{ id: "42", name: "电影" }]} />
    </TestRoutingProvider>
  );
}

describe("SiteHeader themes", () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    document.documentElement.classList.remove("theme-transitioning");
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
    vi.stubGlobal(
      "matchMedia",
      vi.fn(
        (query: string) =>
          ({
            matches: query.includes("(pointer: fine)"),
            media: query,
            onchange: null,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            addListener: vi.fn(),
            removeListener: vi.fn(),
            dispatchEvent: vi.fn(() => true)
          }) as MediaQueryList
      )
    );
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn((callback: FrameRequestCallback) => {
        callback(0);
        return 1;
      })
    );
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
  });

  afterEach(() => {
    cleanup();
    delete document.documentElement.dataset.theme;
    document.documentElement.classList.remove("theme-transitioning");
    document.querySelectorAll(".pixel-edge-particles").forEach((canvas) => canvas.remove());
    document.querySelector<HTMLScriptElement>("#pixel-theme-confetti-script")?.dispatchEvent(new Event("error"));
    document.querySelector("#pixel-theme-confetti-script")?.remove();
    delete (window as Window & { confetti?: unknown }).confetti;
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("skips even the WebGL probe on touch layouts", async () => {
    vi.stubGlobal("WebGL2RenderingContext", class {});
    const media = window.matchMedia("(pointer: coarse)");
    vi.mocked(window.matchMedia).mockReturnValue(media);
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    await act(async () => {
      renderHeader();
    });
    expect(getContext).not.toHaveBeenCalled();
  });

  it("keeps the CSS theme when the browser reports a major WebGL performance caveat", async () => {
    vi.stubGlobal("WebGL2RenderingContext", class {});
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    renderHeader();
    await waitFor(() => expect(getContext).toHaveBeenCalledWith("webgl2", { failIfMajorPerformanceCaveat: true }));
    expect(document.querySelector('script[src*="liquid-cinema"]')).toBeNull();
  });

  it("restores immersive dark and includes series navigation on both layouts", async () => {
    localStorage.setItem("pingfang_theme", "immersive-dark");
    renderHeader();
    await waitFor(() => expect(document.documentElement).toHaveAttribute("data-theme", "immersive-dark"));
    expect(screen.getByRole("link", { name: "专题" })).toHaveAttribute("href", "/topics");
    fireEvent.click(screen.getByRole("button", { name: "展开导航" }));
    expect(screen.getAllByRole("link", { name: "专题" })).toHaveLength(2);
    expect(screen.getByRole("button", { name: "沉浸黑" })).toHaveAttribute("aria-pressed", "true");
  });

  it("keeps the current theme when its requested stylesheet fails", async () => {
    renderHeader();
    await act(async () => {});
    vi.spyOn(window, "pingfangLoadThemeStyles").mockRejectedValueOnce(new Error("offline"));
    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "敦煌流光" })));
    expect(document.documentElement).not.toHaveAttribute("data-theme");
    expect(localStorage.getItem("pingfang_theme")).toBeNull();
  });

  it("keeps the latest theme when stylesheet requests complete out of order", async () => {
    renderHeader();
    await act(async () => {});
    const complete = new Map<string, () => void>();
    vi.spyOn(window, "pingfangLoadThemeStyles").mockImplementation((theme) => new Promise<void>((resolve) => complete.set(theme, resolve)));
    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    fireEvent.click(screen.getByRole("button", { name: "敦煌流光" }));
    fireEvent.click(screen.getByRole("button", { name: "水墨映画" }));
    await act(async () => complete.get("ink-wash")!());
    expect(document.documentElement.dataset.theme).toBe("ink-wash");
    await act(async () => complete.get("dunhuang-caisson")!());
    expect(document.documentElement.dataset.theme).toBe("ink-wash");
    expect(localStorage.getItem("pingfang_theme")).toBe("ink-wash");
  });

  it.each([
    { id: "poster-magazine", label: "赛博朋克" },
    { id: "dunhuang-caisson", label: "敦煌流光" },
    { id: "ink-wash", label: "水墨映画" }
  ])("offers, applies, and restores the $label theme", async ({ id, label }) => {
    const firstRender = renderHeader();

    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: label })));

    await waitFor(() => expect(document.documentElement).toHaveAttribute("data-theme", id));
    expect(localStorage.getItem("pingfang_theme")).toBe(id);

    firstRender.unmount();
    renderHeader();
    fireEvent.click(screen.getByRole("button", { name: "主题" }));

    await waitFor(() => expect(screen.getAllByRole("button", { name: label, hidden: true })[0]).toHaveAttribute("aria-pressed", "true"));
    expect(document.documentElement).toHaveAttribute("data-theme", id);
  });

  it("offers, applies, and restores the Retro Terminal theme", async () => {
    const firstRender = renderHeader();
    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    const digitalOptions = screen.getAllByRole("button", { name: "复古终端", hidden: true });

    expect(digitalOptions).toHaveLength(1);
    digitalOptions.forEach((option) => expect(option).toHaveAttribute("data-theme-option", "digital-particles"));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "复古终端" })));

    await waitFor(() => expect(document.documentElement).toHaveAttribute("data-theme", "digital-particles"));
    expect(localStorage.getItem("pingfang_theme")).toBe("digital-particles");

    firstRender.unmount();
    renderHeader();
    fireEvent.click(screen.getByRole("button", { name: "主题" }));

    await waitFor(() => expect(screen.getAllByRole("button", { name: "复古终端", hidden: true })[0]).toHaveAttribute("aria-pressed", "true"));
    expect(document.documentElement).toHaveAttribute("data-theme", "digital-particles");
  });

  it("offers, applies, animates, and restores the Pixel Frog theme", async () => {
    const emitter = Object.assign(vi.fn(), { reset: vi.fn() });
    const create = vi.fn(() => emitter);
    (window as Window & { confetti?: { create: typeof create } }).confetti = { create };
    const firstRender = renderHeader();
    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    const pixelOptions = screen.getAllByRole("button", { name: "像素蛙", hidden: true });

    expect(pixelOptions).toHaveLength(1);
    pixelOptions.forEach((option) => expect(option).toHaveAttribute("data-theme-option", "pixel-frog"));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "像素蛙" })));

    expect(document.documentElement).toHaveAttribute("data-theme", "pixel-frog");
    expect(document.documentElement).toHaveClass("theme-transitioning");
    expect(localStorage.getItem("pingfang_theme")).toBe("pixel-frog");
    expect(create).toHaveBeenCalledTimes(1);
    expect(document.querySelector(".pixel-edge-particles")).toBeInTheDocument();

    firstRender.unmount();
    renderHeader();
    fireEvent.click(screen.getByRole("button", { name: "主题" }));

    await waitFor(() => expect(screen.getAllByRole("button", { name: "像素蛙", hidden: true })[0]).toHaveAttribute("aria-pressed", "true"));
    expect(document.documentElement).toHaveAttribute("data-theme", "pixel-frog");
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("loads the particle library only after Pixel Frog is selected", async () => {
    const emitter = Object.assign(vi.fn(), { reset: vi.fn() });
    const create = vi.fn(() => emitter);
    renderHeader();

    expect(document.querySelector("#pixel-theme-confetti-script")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "敦煌流光" })));
    expect(document.querySelector("#pixel-theme-confetti-script")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "像素蛙" })));

    const script = document.querySelector<HTMLScriptElement>("#pixel-theme-confetti-script");
    expect(script).toHaveAttribute("src", "/template/pingfangvideo/js/canvas-confetti.min.js?v=1.9.4");
    expect(create).not.toHaveBeenCalled();

    (window as Window & { confetti?: { create: typeof create } }).confetti = { create };
    fireEvent.load(script!);

    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(document.querySelector(".pixel-edge-particles")).toBeInTheDocument();
  });

  it("retries the particle library after a load failure", async () => {
    const emitter = Object.assign(vi.fn(), { reset: vi.fn() });
    const create = vi.fn(() => emitter);
    renderHeader();

    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "像素蛙" })));
    const failedScript = document.querySelector<HTMLScriptElement>("#pixel-theme-confetti-script");
    fireEvent.error(failedScript!);
    await waitFor(() => expect(failedScript).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "液态影院" })));
    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "像素蛙" })));

    const retryScript = document.querySelector<HTMLScriptElement>("#pixel-theme-confetti-script");
    expect(retryScript).toBeInTheDocument();
    expect(retryScript).not.toBe(failedScript);

    (window as Window & { confetti?: { create: typeof create } }).confetti = { create };
    fireEvent.load(retryScript!);
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
  });

  it("launches only the latest Pixel Frog selection while the library is loading", async () => {
    const emitter = Object.assign(vi.fn(), { reset: vi.fn() });
    const create = vi.fn(() => emitter);
    renderHeader();

    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "像素蛙" })));
    const script = document.querySelector<HTMLScriptElement>("#pixel-theme-confetti-script");

    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "液态影院" })));
    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "像素蛙" })));

    expect(document.querySelectorAll("#pixel-theme-confetti-script")).toHaveLength(1);
    (window as Window & { confetti?: { create: typeof create } }).confetti = { create };
    fireEvent.load(script!);

    await waitFor(() => expect(emitter).toHaveBeenCalledTimes(20));
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("does not create particles when the header unmounts during loading", async () => {
    const emitter = Object.assign(vi.fn(), { reset: vi.fn() });
    const create = vi.fn(() => emitter);
    const view = renderHeader();

    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "像素蛙" })));
    const script = document.querySelector<HTMLScriptElement>("#pixel-theme-confetti-script");
    view.unmount();

    (window as Window & { confetti?: { create: typeof create } }).confetti = { create };
    fireEvent.load(script!);

    await waitFor(() => expect(script).toHaveAttribute("data-loaded", "true"));
    expect(create).not.toHaveBeenCalled();
    expect(document.querySelector(".pixel-edge-particles")).not.toBeInTheDocument();
  });

  it("removes the default theme state and clears the transition after 240ms", async () => {
    vi.useFakeTimers();
    const emitter = Object.assign(vi.fn(), { reset: vi.fn() });
    const create = vi.fn(() => emitter);
    (window as Window & { confetti?: { create: typeof create } }).confetti = { create };
    renderHeader();

    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "像素蛙" })));
    vi.advanceTimersToNextFrame();
    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "液态影院" })));

    expect(document.documentElement).not.toHaveAttribute("data-theme");
    expect(localStorage.getItem("pingfang_theme")).toBeNull();
    expect(emitter.reset).toHaveBeenCalled();
    expect(document.documentElement).toHaveClass("theme-transitioning");

    vi.advanceTimersByTime(239);
    expect(document.documentElement).toHaveClass("theme-transitioning");
    vi.advanceTimersByTime(1);
    expect(document.documentElement).not.toHaveClass("theme-transitioning");
  });

  it.each([
    ["prefers reduced motion", true, "visible"],
    ["the document is hidden", false, "hidden"]
  ])("does not launch Pixel Frog particles when %s", async (_condition, reducedMotion, visibilityState) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: visibilityState });
    vi.stubGlobal(
      "matchMedia",
      vi.fn(
        (query: string) =>
          ({
            matches: reducedMotion && query === "(prefers-reduced-motion: reduce)",
            media: query,
            onchange: null,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            addListener: vi.fn(),
            removeListener: vi.fn(),
            dispatchEvent: vi.fn(() => true)
          }) as MediaQueryList
      )
    );
    const create = vi.fn();
    (window as Window & { confetti?: { create: typeof create } }).confetti = { create };
    renderHeader();

    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "像素蛙" })));

    expect(document.documentElement).toHaveAttribute("data-theme", "pixel-frog");
    expect(create).not.toHaveBeenCalled();
    expect(document.querySelector(".pixel-edge-particles")).not.toBeInTheDocument();
  });
});
