"use client";

import { useQuery } from "@tanstack/react-query";
import { useRef, type CSSProperties, type PointerEvent, type PropsWithChildren } from "react";

import { homeApi } from "../api/deferred";
import { artworkSource, PageStatus } from "../components/PagePrimitives";
import { SiteHeader } from "../components/SiteHeader";
import { AccountProvider, useAccount } from "./AccountContext";
import { SearchParamsProvider, useLocation } from "./routing";

function AppShellContent({ children }: PropsWithChildren) {
  const account = useAccount();
  const { pathname } = useLocation();
  const lens = useRef<HTMLSpanElement>(null);
  const homeRoute = pathname === "/";
  const query = useQuery({
    queryKey: homeRoute ? ["home", "v2"] : ["navigation"],
    queryFn: () => (homeRoute ? homeApi.getHome() : homeApi.getNavigation()),
    enabled: !account.isPending,
    staleTime: 300_000
  });

  const lazyloadImage = query.data?.ui?.lazyloadImage ?? "/template/pingfangvideo/images/brand/lazyload.png";

  function moveLens(event: PointerEvent) {
    if (event.isPrimary && lens.current?.hasAttribute("data-active")) {
      lens.current.style.translate = `${event.clientX}px ${event.clientY}px`;
    }
  }
  function hideLens() {
    lens.current?.removeAttribute("data-active");
  }

  return (
    <div
      id="app"
      className="react-app"
      onPointerDown={(event) => {
        if (!event.isPrimary || event.pointerType !== "touch" || !(event.target instanceof Element)) return;
        if (
          !event.target.closest(
            ".header-inner, .banner-content, .banner-controls, .genre-chip, .filter-mobile-trigger, .home-shelf-tabs, .player-toolbar, .episode-grid"
          )
        )
          return;
        lens.current?.setAttribute("data-active", "");
        moveLens(event);
      }}
      onPointerMove={moveLens}
      onPointerUp={hideLens}
      onPointerCancel={hideLens}
      onLostPointerCapture={hideLens}
      style={{ "--react-lazyload-image": `url(${JSON.stringify(artworkSource(lazyloadImage))})` } as CSSProperties}
    >
      <span className="touch-glass" ref={lens} aria-hidden="true" />
      <SearchParamsProvider>
        <SiteHeader siteName={query.data?.siteName ?? "平方影视"} categories={query.data?.categories ?? []} userName={account.session.user?.name} />
        {account.isPending ? <PageStatus title="正在确认登录状态" description="正在读取本地会话…" /> : children}
      </SearchParamsProvider>
    </div>
  );
}

export function AppShell({ children }: PropsWithChildren) {
  return (
    <AccountProvider>
      <AppShellContent>{children}</AppShellContent>
    </AccountProvider>
  );
}
