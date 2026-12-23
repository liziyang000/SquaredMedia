import Script from "next/script";
import { useEffect, useId, useRef, useState } from "react";
import { Link, SearchForm, useLocation, useSearchParams } from "../app/routing";

import type { HomeCategory } from "../api";
import type {} from "../themeBootstrap";
import { LogoutButton } from "./LogoutButton";

const themes = [
  { id: "default", label: "液态影院", swatch: "theme-option-swatch-default" },
  { id: "immersive-dark", label: "沉浸黑", swatch: "theme-option-swatch-immersive" },
  { id: "blue-pink-purple", label: "极光夜幕", swatch: "theme-option-swatch-aurora" },
  { id: "poster-magazine", label: "赛博朋克", swatch: "theme-option-swatch-cyberpunk" },
  { id: "dunhuang-caisson", label: "敦煌流光", swatch: "theme-option-swatch-dunhuang" },
  { id: "digital-particles", label: "复古终端", swatch: "theme-option-swatch-terminal" },
  { id: "pixel-frog", label: "像素蛙", swatch: "theme-option-swatch-pixel" },
  { id: "ink-wash", label: "水墨映画", swatch: "theme-option-swatch-ink" }
] as const;

type ThemeId = (typeof themes)[number]["id"];
type PixelConfettiEmitter = {
  (options: Record<string, unknown>): void;
  reset: () => void;
};
type PixelConfettiWindow = Window &
  typeof globalThis & {
    confetti?: {
      create: (canvas: HTMLCanvasElement, options: { resize: boolean; useWorker: boolean; disableForReducedMotion: boolean }) => PixelConfettiEmitter;
    };
  };

const THEME_STORAGE_KEY = "pingfang_theme";
const THEME_TRANSITION_MS = 240;
const PIXEL_CONFETTI_SCRIPT_ID = "pixel-theme-confetti-script";
const PIXEL_CONFETTI_SRC = "/template/pingfangvideo/js/canvas-confetti.min.js?v=1.9.4";
let pixelConfettiLoadPromise: Promise<boolean> | null = null;

function hasPixelConfetti() {
  return typeof (window as PixelConfettiWindow).confetti?.create === "function";
}

function loadPixelConfetti() {
  if (hasPixelConfetti()) return Promise.resolve(true);
  if (pixelConfettiLoadPromise) return pixelConfettiLoadPromise;

  pixelConfettiLoadPromise = new Promise<boolean>((resolve) => {
    let script = document.getElementById(PIXEL_CONFETTI_SCRIPT_ID) as HTMLScriptElement | null;
    if (script?.dataset.loaded === "true") {
      script.remove();
      script = null;
    }

    script ??= document.createElement("script");
    script.id = PIXEL_CONFETTI_SCRIPT_ID;
    script.src = PIXEL_CONFETTI_SRC;
    script.async = true;

    const finish = (loaded: boolean) => {
      script.removeEventListener("load", handleLoad);
      script.removeEventListener("error", handleError);
      if (loaded && hasPixelConfetti()) {
        script.dataset.loaded = "true";
        resolve(true);
      } else {
        script.remove();
        resolve(false);
      }
    };
    const handleLoad = () => finish(true);
    const handleError = () => finish(false);

    script.addEventListener("load", handleLoad, { once: true });
    script.addEventListener("error", handleError, { once: true });
    if (!script.isConnected) document.head.appendChild(script);
  }).finally(() => {
    pixelConfettiLoadPromise = null;
  });

  return pixelConfettiLoadPromise;
}

function readStoredTheme(): ThemeId {
  if (typeof window === "undefined") return "default";
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return themes.some((theme) => theme.id === value) ? (value as ThemeId) : "default";
  } catch {
    return "default";
  }
}

function applyThemeToDocument(theme: ThemeId) {
  if (theme === "default") {
    document.documentElement.removeAttribute("data-theme");
  } else {
    document.documentElement.dataset.theme = theme;
  }
}

function persistTheme(theme: ThemeId) {
  try {
    if (theme === "default") {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    } else {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    }
  } catch {
    // The selected theme still applies when storage is unavailable.
  }
}

function prefersReducedMotion() {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function ThemeOptions({ theme, onChange }: { theme: ThemeId; onChange: (theme: ThemeId) => void }) {
  return themes.map((option) => (
    <button
      className={`theme-option${theme === option.id ? " is-active" : ""}`}
      key={option.id}
      type="button"
      data-theme-option={option.id}
      aria-pressed={theme === option.id}
      onClick={() => onChange(option.id)}
    >
      <span className={`theme-option-swatch ${option.swatch}`} aria-hidden="true" />
      <span>{option.label}</span>
    </button>
  ));
}

function AccountLinks({ onSelect }: { onSelect?: () => void }) {
  return (
    <>
      <Link to="/account/favorites" onClick={onSelect}>
        我的收藏
      </Link>
      <Link to="/account/history" onClick={onSelect}>
        播放记录
      </Link>
      <Link to="/account/devices" onClick={onSelect}>
        登录设备
      </Link>
      <LogoutButton onLogout={onSelect} />
    </>
  );
}

export function SiteHeader({ siteName, categories, userName }: { siteName: string; categories: HomeCategory[]; userName?: string }) {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const keyword = searchParams.get("wd") ?? "";
  const query = searchParams.toString();
  const returnTo = location.pathname + (query ? "?" + query : "");
  const loginHref = location.pathname === "/login" ? "/login" : "/login?from=" + encodeURIComponent(returnTo);
  const header = useRef<HTMLElement>(null);
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeId>("default");
  const [themeHydrated, setThemeHydrated] = useState(false);
  const [glassSupported, setGlassSupported] = useState<boolean>();
  const themeMenuId = useId();
  const drawerRef = useRef<HTMLElement>(null);
  const drawerToggleRef = useRef<HTMLButtonElement>(null);
  const searchToggleRef = useRef<HTMLButtonElement>(null);
  const drawerReturnRef = useRef<HTMLButtonElement | null>(null);
  const focusSearchRef = useRef(false);
  const drawerWasOpenRef = useRef(false);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const themeSwitcherRef = useRef<HTMLDivElement>(null);
  const themeTriggerRef = useRef<HTMLButtonElement>(null);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const themeTransitionTimerRef = useRef<number | null>(null);
  const pixelParticleFrameRef = useRef<number | null>(null);
  const pixelParticleRevisionRef = useRef(0);
  const pixelParticleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pixelConfettiRef = useRef<PixelConfettiEmitter | null>(null);
  const homeIsCurrent = location.pathname === "/";
  const videosAreCurrent = ["/videos", "/categories", "/category/", "/search", "/vod/", "/watch/", "/trial/", "/rankings/"].some(
    (path) => location.pathname === path || location.pathname.startsWith(path)
  );
  const topicsAreCurrent = location.pathname === "/topics" || location.pathname.startsWith("/topics/");
  const gamesAreCurrent = location.pathname === "/games" || location.pathname.startsWith("/games/");

  useEffect(() => {
    const stored = readStoredTheme();
    void window.pingfangLoadThemeStyles(stored).then(
      () => {
        setTheme(stored);
        setThemeHydrated(true);
      },
      () => setThemeHydrated(true)
    );
  }, []);

  useEffect(() => {
    if (!themeHydrated) return;
    applyThemeToDocument(theme);
    persistTheme(theme);
  }, [theme, themeHydrated]);

  useEffect(() => {
    if (!themeHydrated || theme !== "default" || glassSupported !== undefined || !window.WebGL2RenderingContext) return;
    // Keep the CSS glass on compact and touch layouts, including devices with WebGL2.
    const desktop = window.matchMedia("(min-width: 761px) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const checkGlass = () => {
      if (!desktop.matches) return;
      const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      setGlassSupported(Boolean(gl));
    };
    checkGlass();
    desktop.addEventListener("change", checkGlass);
    return () => desktop.removeEventListener("change", checkGlass);
  }, [theme, themeHydrated, glassSupported]);

  useEffect(
    () => () => {
      if (themeTransitionTimerRef.current !== null) window.clearTimeout(themeTransitionTimerRef.current);
      if (pixelParticleFrameRef.current !== null && typeof window.cancelAnimationFrame === "function") {
        window.cancelAnimationFrame(pixelParticleFrameRef.current);
      }
      pixelParticleRevisionRef.current += 1;
      pixelConfettiRef.current?.reset();
      pixelParticleCanvasRef.current?.remove();
      document.documentElement.classList.remove("theme-transitioning");
    },
    []
  );

  useEffect(() => {
    document.body.classList.toggle("mobile-nav-open", drawerOpen);
    if (!drawerOpen && drawerWasOpenRef.current) drawerReturnRef.current?.focus();
    drawerWasOpenRef.current = drawerOpen;
    const context = drawerOpen
      ? (Array.from(drawerRef.current!.parentElement!.children).filter(
          (element) => element !== drawerRef.current && !element.classList.contains("mobile-drawer-backdrop")
        ) as HTMLElement[])
      : [];
    const prior = context.map((element) => element.inert);
    context.forEach((element) => {
      element.inert = true;
    });
    if (drawerOpen) {
      if (focusSearchRef.current) document.getElementById("reactMobileSearch")?.focus();
      else drawerCloseRef.current?.focus();
    }
    return () => {
      document.body.classList.remove("mobile-nav-open");
      context.forEach((element, index) => {
        element.inert = prior[index];
      });
    };
  }, [drawerOpen]);

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 760px)");
    const element = header.current!;
    const sync = () => {
      if (!mobile.matches || window.scrollY < 48) element.classList.remove("is-compact");
      else if (window.scrollY > 132) element.classList.add("is-compact");
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    mobile.addEventListener("change", sync);
    return () => {
      window.removeEventListener("scroll", sync);
      mobile.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    const avatar = header.current?.querySelector<HTMLElement>(".user-avatar");
    const colors = ["#ef4444", "#f97316", "#10b981", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899", "#64748b"];
    avatar?.style.setProperty("--avatar-bg", colors[Math.floor(Math.random() * colors.length)]);
  }, [userName]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1181px)");
    const sync = () => {
      if (desktop.matches) setDrawerOpen(false);
    };
    desktop.addEventListener("change", sync);
    return () => desktop.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (themeMenuOpen) themeMenuRef.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
  }, [themeMenuOpen]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Tab" && (drawerOpen || themeMenuOpen)) {
        const focusable = (drawerOpen ? drawerRef : themeMenuRef).current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        const first = focusable?.[0];
        const last = focusable?.[focusable.length - 1];

        if (first && last && event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (first && last && !event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
        return;
      }

      if (event.key !== "Escape") return;
      if (themeMenuOpen) {
        setThemeMenuOpen(false);
        themeTriggerRef.current?.focus();
        return;
      }
      if (drawerOpen) {
        setDrawerOpen(false);
      }
    };

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [drawerOpen, themeMenuOpen]);

  useEffect(() => {
    if (!themeMenuOpen) return;

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!themeSwitcherRef.current?.contains(event.target as Node)) setThemeMenuOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [themeMenuOpen]);

  const closeDrawer = () => {
    setDrawerOpen(false);
  };
  const clearThemeTransition = () => {
    if (themeTransitionTimerRef.current !== null) {
      window.clearTimeout(themeTransitionTimerRef.current);
      themeTransitionTimerRef.current = null;
    }
    document.documentElement.classList.remove("theme-transitioning");
  };
  const scheduleThemeTransition = () => {
    clearThemeTransition();
    void document.documentElement.offsetWidth;
    document.documentElement.classList.add("theme-transitioning");
    themeTransitionTimerRef.current = window.setTimeout(clearThemeTransition, THEME_TRANSITION_MS);
  };
  const resetPixelThemeParticles = () => {
    if (pixelParticleFrameRef.current !== null && typeof window.cancelAnimationFrame === "function") {
      window.cancelAnimationFrame(pixelParticleFrameRef.current);
      pixelParticleFrameRef.current = null;
    }
    pixelConfettiRef.current?.reset();
  };
  const getPixelThemeConfetti = () => {
    if (pixelConfettiRef.current) return pixelConfettiRef.current;
    const confetti = (window as PixelConfettiWindow).confetti;
    if (!document.body || !confetti || typeof confetti.create !== "function") return null;

    const canvas = document.createElement("canvas");
    canvas.className = "pixel-edge-particles";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);

    try {
      const emitter = confetti.create(canvas, {
        resize: true,
        useWorker: true,
        disableForReducedMotion: true
      });
      pixelParticleCanvasRef.current = canvas;
      pixelConfettiRef.current = emitter;
      return emitter;
    } catch {
      canvas.remove();
      return null;
    }
  };
  const launchPixelThemeParticles = () => {
    if (prefersReducedMotion() || document.visibilityState === "hidden") return;
    const emitter = getPixelThemeConfetti();
    if (!emitter) return;

    emitter.reset();
    const compact = window.innerWidth <= 760;
    const positions = compact ? [0.2, 0.5, 0.8] : [0.12, 0.31, 0.5, 0.69, 0.88];
    const particleCount = compact ? 2 : 3;
    positions.forEach((position, index) => {
      [
        { origin: { x: 0.005, y: position }, angle: 0 },
        { origin: { x: 0.995, y: position }, angle: 180 },
        { origin: { x: position, y: 0.005 }, angle: 270 },
        { origin: { x: position, y: 0.995 }, angle: 90 }
      ].forEach(({ origin, angle }) => {
        emitter({
          particleCount,
          angle,
          spread: 18,
          startVelocity: particleCount === 2 ? 14 : 20,
          decay: 0.91,
          gravity: 0,
          ticks: 48,
          colors: ["#b9e84a", "#fff0c6", "#6f8128", "#ff8a78"],
          shapes: ["square"],
          scalar: index % 2 === 0 ? 0.64 : 0.48,
          flat: true,
          origin
        });
      });
    });
  };
  const chooseTheme = async (nextTheme: ThemeId) => {
    const particleRevision = ++pixelParticleRevisionRef.current;
    try {
      await window.pingfangLoadThemeStyles(nextTheme);
    } catch {
      return;
    }
    if (particleRevision !== pixelParticleRevisionRef.current) return;
    if (!drawerOpen && window.scrollY === 0 && !prefersReducedMotion()) scheduleThemeTransition();
    resetPixelThemeParticles();
    applyThemeToDocument(nextTheme);
    persistTheme(nextTheme);
    setTheme(nextTheme);
    setThemeMenuOpen(false);
    if (!drawerOpen) themeTriggerRef.current?.focus();
    if (nextTheme === "pixel-frog" && !prefersReducedMotion() && document.visibilityState !== "hidden") {
      const launch = () => {
        pixelParticleFrameRef.current = null;
        if (pixelParticleRevisionRef.current !== particleRevision || document.documentElement.dataset.theme !== "pixel-frog") return;
        if (hasPixelConfetti()) {
          launchPixelThemeParticles();
          return;
        }
        void loadPixelConfetti().then((loaded) => {
          if (
            loaded &&
            pixelParticleRevisionRef.current === particleRevision &&
            document.documentElement.dataset.theme === "pixel-frog" &&
            !prefersReducedMotion() &&
            document.visibilityState !== "hidden"
          ) {
            launchPixelThemeParticles();
          }
        });
      };
      if (typeof window.requestAnimationFrame === "function") {
        pixelParticleFrameRef.current = window.requestAnimationFrame(launch);
      } else {
        launch();
      }
    }
  };

  return (
    <>
      {glassSupported && theme === "default" && (
        <Script
          src={`${process.env.NEXT_PUBLIC_BASE_PATH ? process.env.NEXT_PUBLIC_BASE_PATH + "/react-theme" : "/template/pingfangvideo"}/js/liquid-cinema.min.js?v=${process.env.NEXT_PUBLIC_THEME_ASSET_VERSION}`}
          strategy="lazyOnload"
        />
      )}
      <header className="site-header" ref={header}>
        <div className="wrap header-inner">
          <Link className="brand" to="/" aria-label={siteName}>
            <span className="brand-emblem" aria-hidden="true" />
            <span className="brand-wordmark">
              <strong>{siteName}</strong>
              <small>STREAMING EDITION</small>
            </span>
          </Link>
          <button
            className="mobile-search-toggle"
            ref={searchToggleRef}
            type="button"
            aria-label="打开站内搜索"
            aria-expanded={drawerOpen}
            aria-controls="reactMobileDrawer"
            onClick={() => {
              drawerReturnRef.current = searchToggleRef.current;
              focusSearchRef.current = true;
              setDrawerMounted(true);
              setDrawerOpen(true);
            }}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m16 16 4.5 4.5" />
            </svg>
          </button>
          <button
            className="nav-toggle"
            ref={drawerToggleRef}
            type="button"
            aria-label="展开导航"
            aria-expanded={drawerOpen}
            aria-controls="reactMobileDrawer"
            onClick={() => {
              drawerReturnRef.current = drawerToggleRef.current;
              focusSearchRef.current = false;
              setDrawerMounted(true);
              setDrawerOpen(true);
            }}
          >
            <span />
            <span />
            <span />
          </button>
          <nav className="site-nav" aria-label="主导航">
            <Link to="/" aria-current={homeIsCurrent ? "page" : undefined}>
              首页
            </Link>
            <Link to="/categories" aria-current={videosAreCurrent ? "page" : undefined}>
              视频
            </Link>
            <Link to="/topics" aria-current={topicsAreCurrent ? "page" : undefined}>
              专题
            </Link>
            {!process.env.NEXT_PUBLIC_BASE_PATH && (
              <Link to="/games" aria-current={gamesAreCurrent ? "page" : undefined}>
                游戏
              </Link>
            )}
          </nav>
          <div className="header-search-wrap">
            <SearchForm className="header-search">
              <label className="sr-only" htmlFor="reactGlobalSearch">
                站内搜索
              </label>
              <input
                id="reactGlobalSearch"
                key={keyword}
                defaultValue={keyword}
                type="search"
                name="wd"
                placeholder="搜索影片、演员或导演…"
                autoComplete="off"
                required
              />
              <button type="submit">搜索</button>
            </SearchForm>
          </div>
          <div className="theme-switcher" ref={themeSwitcherRef}>
            <button
              className="theme-switcher-trigger"
              data-theme-switcher-trigger=""
              ref={themeTriggerRef}
              type="button"
              aria-expanded={themeMenuOpen}
              aria-controls={themeMenuId}
              onClick={() => setThemeMenuOpen((open) => !open)}
            >
              主题
            </button>
            <div className="theme-switcher-menu" data-theme-switcher-menu="" ref={themeMenuRef} id={themeMenuId} hidden={!themeMenuOpen}>
              <div data-theme-switcher-options="">{themeMenuOpen && <ThemeOptions theme={theme} onChange={chooseTheme} />}</div>
            </div>
          </div>
          <div className="user-menu">
            <Link
              className={`user-avatar${userName ? "" : " user-avatar-guest"}`}
              to={userName ? "/account" : loginHref}
              aria-label={userName ? `用户中心：${userName}` : "登录"}
            >
              <span className={userName ? "user-avatar-letter" : undefined}>{userName ? Array.from(userName)[0] : "登录"}</span>
            </Link>
            {userName && (
              <div className="user-dropdown">
                <AccountLinks />
              </div>
            )}
          </div>
        </div>
      </header>

      <button
        className={`mobile-drawer-backdrop${drawerOpen ? " is-visible" : ""}`}
        type="button"
        hidden={!drawerMounted}
        inert={!drawerOpen}
        aria-label="关闭导航"
        onClick={closeDrawer}
      />
      <aside
        className={`mobile-drawer${drawerOpen ? " is-open" : ""}`}
        id="reactMobileDrawer"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reactMobileDrawerTitle"
        aria-hidden={!drawerOpen}
        inert={!drawerOpen}
        hidden={!drawerMounted}
      >
        {drawerMounted && (
          <>
            <div className="mobile-drawer-head">
              <strong id="reactMobileDrawerTitle">分类导航</strong>
              <button className="mobile-drawer-close" ref={drawerCloseRef} type="button" aria-label="关闭菜单" onClick={closeDrawer}>
                ×
              </button>
            </div>
            <SearchForm className="mobile-drawer-search" onSubmit={closeDrawer}>
              <label className="sr-only" htmlFor="reactMobileSearch">
                站内搜索
              </label>
              <input
                id="reactMobileSearch"
                key={keyword}
                defaultValue={keyword}
                type="search"
                name="wd"
                placeholder="搜索影片、演员或导演…"
                autoComplete="off"
                required
              />
              <button type="submit">搜索</button>
            </SearchForm>
            <nav className="mobile-drawer-links" aria-label="移动端快捷导航">
              <Link to="/" aria-current={homeIsCurrent ? "page" : undefined} onClick={closeDrawer}>
                首页
              </Link>
              <Link to="/categories" aria-current={videosAreCurrent ? "page" : undefined} onClick={closeDrawer}>
                视频
              </Link>
              <Link to="/topics" aria-current={topicsAreCurrent ? "page" : undefined} onClick={closeDrawer}>
                专题
              </Link>
              {!process.env.NEXT_PUBLIC_BASE_PATH && (
                <Link to="/games" aria-current={gamesAreCurrent ? "page" : undefined} onClick={closeDrawer}>
                  游戏
                </Link>
              )}
            </nav>
            <div className="mobile-drawer-section mobile-drawer-account">
              <span>账号</span>
              <div className="mobile-drawer-user">
                {userName ? (
                  <>
                    <Link to="/account" onClick={closeDrawer}>
                      用户中心
                    </Link>
                    <AccountLinks onSelect={closeDrawer} />
                  </>
                ) : (
                  <Link className="mobile-drawer-login" to={loginHref} onClick={closeDrawer}>
                    登录
                  </Link>
                )}
              </div>
            </div>
            <div className="mobile-drawer-section mobile-theme-section">
              <span>主题</span>
              <div className="theme-option-grid">
                <ThemeOptions theme={theme} onChange={chooseTheme} />
              </div>
            </div>
            <div className="mobile-drawer-section">
              <span>影片分类</span>
              <div className="mobile-drawer-cats">
                {categories.map((category) => (
                  <Link key={category.id} to={`/category/${category.id}`} onClick={closeDrawer}>
                    {category.name}
                  </Link>
                ))}
              </div>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
