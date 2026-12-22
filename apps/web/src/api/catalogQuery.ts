import type { ContentQuery, ContentSort } from "./content";

export function stringParam(params: URLSearchParams, name: string) {
  return params.get(name)?.trim() ?? "";
}

function sortParam(params: URLSearchParams): ContentSort {
  const value = stringParam(params, "sort");
  return value === "hot" || value === "score" ? value : "latest";
}

export function pageParam(params: URLSearchParams) {
  return Math.max(Number.parseInt(stringParam(params, "page"), 10) || 1, 1);
}

export function contentKey(request: ContentQuery, viewer?: string) {
  return ["content", request, viewer] as const;
}

export const categoriesQuery = { pageSize: 1, includeCategoryTotals: true };

export function searchQuery(params: URLSearchParams) {
  const typeId = stringParam(params, "typeId") || stringParam(params, "type");
  return {
    keyword: stringParam(params, "wd"),
    ...(typeId && /^\d+$/.test(typeId) ? { typeId } : {}),
    page: pageParam(params),
    pageSize: 20
  };
}

export function rankingsQuery(params: URLSearchParams) {
  return { scope: "yearly", year: String(new Date().getFullYear()), sort: "hot", page: pageParam(params), pageSize: 24 } as const;
}

// The first HTML response and client navigations must seed the same query keys.
export function listQuery({ pathname, searchParams }: URL): ContentQuery | undefined {
  if (pathname === "/videos") return catalogQuery(undefined, searchParams);
  if (pathname === "/categories") return categoriesQuery;
  if (pathname === "/search") return searchQuery(searchParams);
  if (pathname === "/rankings/yearly") return rankingsQuery(searchParams);
  const category = /^\/category\/(\d+)$/.exec(pathname);
  if (category) return catalogQuery(category[1], searchParams);
}

export function catalogQuery(typeId: string | undefined, params: URLSearchParams): ContentQuery {
  const requestedTypeId = typeId ?? stringParam(params, "typeId");
  return {
    ...(requestedTypeId && /^\d+$/.test(requestedTypeId) ? { typeId: requestedTypeId } : {}),
    ...(typeId === undefined ? { scope: "library" } : {}),
    area: stringParam(params, "area"),
    year: stringParam(params, "year"),
    class: stringParam(params, "class"),
    lang: stringParam(params, "lang"),
    letter: stringParam(params, "letter"),
    sort: sortParam(params),
    page: pageParam(params),
    pageSize: 24,
    includeFacets: true
  };
}
