import { useLayoutEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { getGlassEngine } from "./upstream/engine";
import { GlassLayer, type GlassOptics } from "./upstream/glass-layer";
import { GlassLens } from "./upstream/glass-lens";
import { GlassPopupAnchor, GlassPopupSurface, useGlassPopup } from "./upstream/glass-popup";

const clearSurfaces = [
  [".header-inner", "body", 0.74, 16],
  [".hero-slide.is-active .banner-content", ".hero-slide", 0.48, 17],
  [".banner-controls", ".hero-carousel", 0.39, 10],
  [".hero-rank", ".hero-grid", 0.78, 18],
  [".genre-dock", "body", 0.68, 16],
  [".player-toolbar", ".player-page", 0.7, 14],
  [".login-panel", ".login-page", 0.69, 18],
  [".mobile-drawer.is-open, .category-filter-dialog[open], .filter-drawer-sheet[role=dialog][aria-hidden=false], .player-episodes.is-open, .user-dropdown:not([hidden])", "body", 0.86, 18]
] as const;
const elasticSurfaces = [
  [".filter-mobile-trigger", ".category-filter-toolbar, .category-heading, .filter-panel"],
  [".header-search button", ".header-search"],
  [".channel-search button, .mobile-drawer-search button", ".channel-search, .mobile-drawer-search"],
  ["[data-mobile-search-open]", ".site-header"]
] as const;
const tintedSurfaces = [
  ".nav-toggle",
  ".category-filter-apply",
  ".hero-slide.is-active .banner-actions a",
  ".site-nav a[aria-current=page]",
  ".detail-primary .detail-actions .primary-btn",
  "[data-episode-drawer-toggle]",
  ".login-submit"
].join(", ");
const backdropExclusions = ".player-shell, .login-panel, .mobile-drawer-backdrop, .filter-drawer-backdrop, .episode-drawer-backdrop";
const softLight: GlassOptics = {
  rim: 0.48,
  rimWidth: 0.68,
  bevel: 0.66,
  fresnel: 0.48,
  inner: 0.65,
  reflection: 0.62,
  shadow: 0
};
const clearOptics: GlassOptics = {
  ...softLight,
  tintColor: "#151b29",
  borderColor: "#d5e4ec",
  borderAlpha: 0.19,
  borderWidth: 0.8,
  refraction: 0.94,
  dispersion: 0.13,
  saturation: 1.07,
  mirror: 0.62
};
const featureOptics: GlassOptics = {
  ...clearOptics,
  bendMode: "bezel",
  bendDepth: 0.15,
  refraction: 1.35,
  dispersion: 0.52,
  rimShine: 0.32,
  zoom: 1.02
};
const elasticOptics: GlassOptics = {
  tintColor: "#17262e",
  borderColor: "#e2f5f6",
  borderAlpha: 0.31,
  borderWidth: 0.8,
  saturation: 1.15,
  shadow: 0.48
};

type SurfaceProps = {
  host: HTMLElement;
  backdrop?: string;
  tint?: number;
  blur?: number;
  elastic?: boolean;
};

function Surface({ host, backdrop, tint, blur, elastic = false }: SurfaceProps) {
  useLayoutEffect(() => {
    host.setAttribute("data-glass-host", "");
    host.toggleAttribute("data-glass-elastic", elastic);
    // Let the glass follow a held link without starting a native link drag.
    const link = elastic && host instanceof HTMLAnchorElement ? host : null;
    const draggable = link?.getAttribute("draggable");
    link?.setAttribute("draggable", "false");
    return () => {
      host.removeAttribute("data-glass-host");
      host.removeAttribute("data-glass-elastic");
      if (link) {
        if (draggable == null) link.removeAttribute("draggable");
        else link.setAttribute("draggable", draggable);
      }
    };
  }, [host, elastic]);

  const feature = host.matches(".banner-content");
  const panelOptics = feature ? featureOptics : clearOptics;
  return (
    <GlassLayer
      material={backdrop ? "clear" : "tinted"}
      backdrop={backdrop}
      except={host.matches(".header-inner") ? ".site-header, " + backdropExclusions : backdropExclusions}
      tint={tint}
      blur={blur}
      optics={elastic ? elasticOptics : backdrop ? panelOptics : softLight}
      restHeight={blur && blur >= 14 ? 112 : undefined}
      pull={elastic}
      swell={elastic || !backdrop}
    />
  );
}

function ThemeMenu({ trigger, menu }: { trigger: HTMLElement; menu: HTMLElement }) {
  const popup = useGlassPopup({ opening: "grow" });

  useLayoutEffect(() => {
    trigger.setAttribute("data-glass-host", "");
    menu.setAttribute("data-glass-popup", "");
    menu.setAttribute("data-side", "bottom");
    const list = menu.querySelector("[data-theme-switcher-options]");
    const options = menu.querySelectorAll<HTMLElement>("[data-theme-option]");
    list?.setAttribute("data-glass-list", "");
    options.forEach((option, index) => {
      option.setAttribute("data-glass-item", "");
      option.style.setProperty("--glass-i", String(index));
    });

    // Let the native switcher own visibility and focus. The popup reads the same open state.
    const sync = () => menu.toggleAttribute("data-open", !menu.hidden);
    const visibility = new MutationObserver(sync);
    visibility.observe(menu, { attributeFilter: ["hidden"] });
    sync();

    return () => {
      visibility.disconnect();
      trigger.removeAttribute("data-glass-host");
      menu.removeAttribute("data-glass-popup");
      menu.removeAttribute("data-glass-off");
      menu.removeAttribute("data-open");
      menu.removeAttribute("data-side");
      list?.removeAttribute("data-glass-list");
      options.forEach((option) => {
        option.removeAttribute("data-glass-item");
        option.style.removeProperty("--glass-i");
      });
    };
  }, [trigger, menu]);

  return (
    <>
      {createPortal(<GlassPopupAnchor popup={popup} />, trigger)}
      {createPortal(<GlassPopupSurface popup={popup} />, menu)}
    </>
  );
}

function LatestTabs({ host }: { host: HTMLElement }) {
  const [value, setValue] = useState<string | null>(null);
  const [overflowing, setOverflowing] = useState(false);

  useLayoutEffect(() => {
    host.setAttribute("data-glass-host", "");
    const highlight = document.createElement("span");
    highlight.setAttribute("data-glass-highlight", "");
    highlight.setAttribute("aria-hidden", "true");

    function syncSelection() {
      const selected = host.querySelector<HTMLElement>('button[data-home-tab][aria-selected="true"]');
      if (selected && highlight.parentElement !== selected) selected.prepend(highlight);
      if (!selected) highlight.remove();
      setValue(selected?.dataset.homeTab ?? null);
    }

    const selection = new MutationObserver(syncSelection);
    selection.observe(host, { subtree: true, attributeFilter: ["aria-selected"] });
    syncSelection();
    const measure = () => setOverflowing(host.scrollWidth > host.clientWidth + 1);
    const resize = new ResizeObserver(measure);
    resize.observe(host);
    measure();

    return () => {
      resize.disconnect();
      selection.disconnect();
      highlight.remove();
      host.removeAttribute("data-glass-host");
    };
  }, [host]);

  return <GlassLens value={value} disabled={overflowing} />;
}

// The original components measure their canvas parent. Portals use the existing MacCMS controls as hosts.
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const compact = window.matchMedia("(max-width: 760px)");
const root = createRoot(document.createElement("div"));

function syncGlass() {
  if (motion.matches || document.documentElement.hasAttribute("data-theme") || !getGlassEngine()) {
    root.render(null);
    return;
  }

  const detailSurface = compact.matches ? ".detail-hero .detail-grid" : ".detail-main.detail-panel";
  const surfaces = [...clearSurfaces, [detailSurface, ".detail-hero", 0.74, 16] as const];
  const layers: ReactNode[] = surfaces.flatMap(([selector, backdrop, tint, blur]) =>
    Array.from(document.querySelectorAll<HTMLElement>(selector), (host, index) =>
      createPortal(<Surface host={host} backdrop={backdrop} tint={tint} blur={blur} />, host, selector + index)
    )
  );
  for (const [selector, backdrop] of elasticSurfaces) {
    document.querySelectorAll<HTMLElement>(selector).forEach((host, index) => {
      layers.push(createPortal(<Surface host={host} backdrop={backdrop} tint={0.25} elastic />, host, selector + index));
    });
  }
  document.querySelectorAll<HTMLElement>(tintedSurfaces).forEach((host, index) => {
    layers.push(createPortal(<Surface host={host} />, host, "surface-" + index));
  });
  const latest = document.querySelector<HTMLElement>(".home-shelf-tabs");
  if (latest) layers.push(createPortal(<LatestTabs host={latest} />, latest, "latest-tabs"));
  const trigger = document.querySelector<HTMLElement>("[data-theme-switcher-trigger]");
  const menu = document.querySelector<HTMLElement>("[data-theme-switcher-menu]");
  if (trigger && menu) layers.push(<ThemeMenu key="theme-menu" trigger={trigger} menu={menu} />);
  root.render(layers);
}

new MutationObserver(syncGlass).observe(document.documentElement, { attributeFilter: ["data-theme"] });
motion.addEventListener("change", syncGlass);
compact.addEventListener("change", syncGlass);
const changingSurfaces = ".hero-slide, .site-nav a, .mobile-drawer, .category-filter-dialog, .filter-drawer-sheet, .player-episodes, .user-dropdown";
new MutationObserver((records) => {
  const scene = records.find(({ attributeName, target }) =>
    attributeName === "data-banner-bg-ready" && target instanceof Element && target.matches(".hero-slide.is-active")
  )?.target as Element | undefined;
  scene?.closest(".hero-carousel")
    ?.querySelectorAll(".hero-slide.is-active .banner-content[data-glass-host], .banner-controls[data-glass-host]")
    .forEach((host) => host.dispatchEvent(new Event("glass-measure")));
  if (records.some(({ attributeName, target }) =>
    attributeName !== "data-banner-bg-ready" && target instanceof Element && target.matches(changingSurfaces)
  )) syncGlass();
}).observe(document.body, { subtree: true, attributeFilter: ["aria-hidden", "aria-current", "open", "hidden", "data-banner-bg-ready"] });
const preview = document.getElementById("app");
if (preview) new MutationObserver(syncGlass).observe(preview, { childList: true });
syncGlass();
