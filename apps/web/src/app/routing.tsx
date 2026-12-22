"use client";

import NextLink from "next/link";
import { useParams as useNextParams, usePathname, useRouter, useSearchParams as useNextSearchParams } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { AnchorHTMLAttributes, FormHTMLAttributes, PropsWithChildren } from "react";

type RouteParams = Record<string, string | undefined>;
type NavigationState = { from?: string };
type NavigateOptions = { replace?: boolean; state?: NavigationState };
type NavigateFunction = (to: string, options?: NavigateOptions) => void;

type RoutingContextValue = {
  pathname: string;
  params: RouteParams;
  searchParams: URLSearchParams;
  state: NavigationState | null;
  navigate: NavigateFunction;
  prepare?: (to: string) => void;
  test: boolean;
};

const RoutingContext = createContext<RoutingContextValue | null>(null);
const SearchParamsContext = createContext<URLSearchParams | null>(null);
const localOrigin = "https://next.local";

function safeInternalPath(value: string | undefined) {
  if (!value?.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  try {
    const url = new URL(value, localOrigin);
    if (url.origin !== localOrigin) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

function navigationTarget(to: string, state?: NavigationState) {
  const from = safeInternalPath(state?.from);
  if (!from) return to;

  const target = new URL(to, localOrigin);
  if (target.origin !== localOrigin) return to;
  target.searchParams.set("from", from);
  return `${target.pathname}${target.search}${target.hash}`;
}

function normalizedParams(params: ReturnType<typeof useNextParams>): RouteParams {
  return Object.fromEntries(Object.entries(params ?? {}).map(([name, value]) => [name, Array.isArray(value) ? value[0] : value]));
}

export function RoutingProvider({ children, prepare }: PropsWithChildren<{ prepare?: (to: string) => void }>) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const params = useNextParams();
  const navigate = useCallback<NavigateFunction>(
    (to, options) => {
      const target = navigationTarget(to, options?.state);
      prepare?.(target);
      if (options?.replace) router.replace(target);
      else router.push(target);
    },
    [router, prepare]
  );
  const value = useMemo<RoutingContextValue>(
    () => ({ pathname, params: normalizedParams(params), searchParams: new URLSearchParams(), state: null, navigate, prepare, test: false }),
    [navigate, params, pathname, prepare]
  );

  return <RoutingContext.Provider value={value}>{children}</RoutingContext.Provider>;
}

function NextSearchParamsProvider({ children }: PropsWithChildren) {
  const nextSearchParams = useNextSearchParams();
  const search = nextSearchParams?.toString() ?? "";
  const searchParams = useMemo(() => new URLSearchParams(search), [search]);
  return <SearchParamsContext.Provider value={searchParams}>{children}</SearchParamsContext.Provider>;
}

export function SearchParamsProvider({ children }: PropsWithChildren) {
  return useRoutingContext().test ? children : <NextSearchParamsProvider>{children}</NextSearchParamsProvider>;
}

export function TestRoutingProvider({ children, href, params = {} }: PropsWithChildren<{ href: string; params?: RouteParams }>) {
  const [url, setUrl] = useState(() => new URL(href, localOrigin));
  const [state, setState] = useState<NavigationState | null>(null);
  const navigate = useCallback<NavigateFunction>((to, options) => {
    setUrl(new URL(navigationTarget(to, options?.state), localOrigin));
    setState(options?.state ?? null);
  }, []);
  const value = useMemo<RoutingContextValue>(
    () => ({
      pathname: url.pathname,
      params,
      searchParams: new URLSearchParams(url.searchParams),
      state,
      navigate,
      test: true
    }),
    [navigate, params, state, url]
  );

  return <RoutingContext.Provider value={value}>{children}</RoutingContext.Provider>;
}

function useRoutingContext() {
  const context = useContext(RoutingContext);
  if (!context) throw new Error("路由组件必须在 RoutingProvider 内使用");
  return context;
}

export function Link({ to, ...props }: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { to: string }) {
  const context = useRoutingContext();
  if (context.test) return <a {...props} href={to} />;
  return <NextLink {...props} href={to} prefetch={false} onNavigate={() => context.prepare?.(to)} />;
}

export function SearchForm({ onSubmit, ...props }: FormHTMLAttributes<HTMLFormElement>) {
  const navigate = useNavigate();
  return (
    <form
      {...props}
      action={(process.env.NEXT_PUBLIC_BASE_PATH || "") + "/search"}
      method="get"
      role="search"
      onInput={(event) => {
        if (event.target instanceof HTMLInputElement) {
          event.target.setCustomValidity("");
          event.target.removeAttribute("aria-invalid");
        }
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const params = new URLSearchParams();
        new FormData(event.currentTarget).forEach((value, key) => {
          if (typeof value === "string") params.set(key, value.trim());
        });
        if (!params.get("wd")) {
          const input = event.currentTarget.querySelector<HTMLInputElement>('input[name="wd"]')!;
          input.setCustomValidity("请输入搜索内容");
          input.setAttribute("aria-invalid", "true");
          input.focus();
          input.reportValidity();
          return;
        }
        onSubmit?.(event);
        navigate(`/search?${params}`);
      }}
    />
  );
}

export function useNavigate() {
  return useRoutingContext().navigate;
}

export function useLocation() {
  const { pathname, state } = useRoutingContext();
  const searchParams = useContext(SearchParamsContext);
  const from = safeInternalPath(searchParams?.get("from") ?? undefined);
  return { pathname, state: from ? { from } : state };
}

export function useParams() {
  return useRoutingContext().params;
}

export function useSearchParams() {
  const context = useRoutingContext();
  const searchParams = useContext(SearchParamsContext);
  return [searchParams ?? context.searchParams] as const;
}

export function Navigate({ to, replace, state }: { to: string; replace?: boolean; state?: NavigationState }) {
  const navigate = useNavigate();
  const from = state?.from;

  useEffect(() => {
    navigate(to, { replace, ...(from ? { state: { from } } : {}) });
  }, [from, navigate, replace, to]);

  return null;
}
