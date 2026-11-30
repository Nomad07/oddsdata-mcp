/**
 * The site's routes, in one place. App.tsx renders from this, and vite.config.ts uses it so the dev and
 * preview servers answer unknown paths with HTTP 404 (the same rule the host config in
 * public/_redirects and vercel.json applies in production).
 */
export type RouteName = 'home' | 'docs' | 'not-found';

/** Trailing slashes are ignored. `/docs` and `/docs/mcp` both show the MCP documentation (the only docs page). */
export function resolveRoute(pathname: string): RouteName {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return 'home';
  if (path === '/docs' || path === '/docs/mcp') return 'docs';
  return 'not-found';
}
