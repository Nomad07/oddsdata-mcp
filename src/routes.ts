/**
 * The site's routes, in one place. App.tsx renders from this, and vite.config.ts uses it so the dev and
 * preview servers answer unknown paths with HTTP 404 (the same rule the host config in
 * public/_redirects and vercel.json applies in production).
 */
export type RouteName = 'home' | 'docs' | 'mcp-docs' | 'not-found';

/** Trailing slashes are ignored. `/docs` is the general documentation and `/docs/mcp` the MCP server documentation. */
export function resolveRoute(pathname: string): RouteName {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return 'home';
  if (path === '/docs') return 'docs';
  if (path === '/docs/mcp') return 'mcp-docs';
  return 'not-found';
}
