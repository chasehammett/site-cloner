// Where a captured page lives on the rebuild.

/** Local URL for a page: same route on the rebuild's origin. */
export function localUrlFor(localBase: string, route: string): string {
  return new URL(route, localBase.endsWith("/") ? localBase : `${localBase}/`).href;
}
