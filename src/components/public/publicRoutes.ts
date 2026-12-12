/**
 * Static, public routes that must work with no session and no Core call.
 *
 * These are deliberately **outside** the auth tree: a visitor deciding whether to
 * sign up has to be able to read the privacy policy and the terms without an
 * account. The router in App.tsx checks this before AuthProvider's state is
 * consulted — and, more to the point, these pages never mount anything that
 * talks to Core.
 *
 * F5 works because the build emits dist/404.html (a byte copy of index.html), so
 * the host still serves the app shell for /privacy and /terms.
 */

export type PublicRoute = 'privacy' | 'terms';

/** The two public pages, in the order the footer links them. */
export const PUBLIC_ROUTES: readonly PublicRoute[] = ['privacy', 'terms'];

const PATHS: Record<PublicRoute, string> = {
  privacy: '/privacy',
  terms: '/terms',
};

export function pathForPublicRoute(route: PublicRoute): string {
  return PATHS[route];
}

/**
 * Resolve a pathname to a public route, or null.
 *
 * Tolerant on purpose: trailing slash, no slash, and any base directory all
 * resolve, because a deployment behind a sub-path should not silently 404 a legal
 * page. Query strings and hashes are ignored. Matching is on the **last** segment
 * so `/legal/terms` reaches the terms page rather than the app.
 */
export function matchPublicRoute(pathname: string): PublicRoute | null {
  const clean = (pathname || '').split('?')[0].split('#')[0].replace(/\/+$/, '');
  const segment = clean.slice(clean.lastIndexOf('/') + 1).toLowerCase();
  return PUBLIC_ROUTES.find((route) => route === segment) ?? null;
}

/** Browser tab title for each page — required by the task. */
export const PUBLIC_ROUTE_TITLES: Record<PublicRoute, string> = {
  privacy: 'سياسة الخصوصية | شريك يومك',
  terms: 'شروط الاستخدام | شريك يومك',
};

/**
 * Set the document title.
 *
 * Guarded for non-browser runners (the unit tests are node-only). Returns the
 * previous title so a caller could restore it; the app does not bother, because a
 * full page load resets it from index.html anyway.
 */
export function applyTitle(title: string): string {
  if (typeof document === 'undefined') return '';
  const previous = document.title;
  document.title = title;
  return previous;
}
