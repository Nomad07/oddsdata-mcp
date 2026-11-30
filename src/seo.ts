import { SITE } from '@/config/site';
import type { RouteName } from '@/routes';

/** Canonical path per route. `/docs` and `/docs/mcp` are the same page, so both canonicalise to `/docs/mcp`. */
const CANONICAL_PATH: Record<Exclude<RouteName, 'not-found'>, string> = {
  home: '/',
  docs: '/docs/mcp',
};

function upsert(selector: string, create: () => HTMLElement): HTMLElement {
  const existing = document.head.querySelector<HTMLElement>(selector);
  if (existing) return existing;
  const element = create();
  document.head.appendChild(element);
  return element;
}

/** Keep `<link rel="canonical">` and `og:url` in step with the page being shown. Unknown pages get neither. */
export function applyCanonical(route: RouteName): void {
  const canonical = upsert('link[rel="canonical"]', () => {
    const link = document.createElement('link');
    link.rel = 'canonical';
    return link;
  }) as HTMLLinkElement;
  const ogUrl = upsert('meta[property="og:url"]', () => {
    const meta = document.createElement('meta');
    meta.setAttribute('property', 'og:url');
    return meta;
  });

  if (route === 'not-found') {
    canonical.remove();
    ogUrl.remove();
    return;
  }
  const url = `${SITE.url}${CANONICAL_PATH[route]}`;
  canonical.href = url;
  ogUrl.setAttribute('content', url);
}
