import { SITE } from '@/config/site';
import type { RouteName } from '@/routes';

/** Canonical path per route (trailing-slash variants canonicalise to these). */
const CANONICAL_PATH: Record<Exclude<RouteName, 'not-found'>, string> = {
  home: '/',
  docs: '/docs',
  'mcp-docs': '/docs/mcp',
};

function upsert(selector: string, create: () => HTMLElement): HTMLElement {
  const existing = document.head.querySelector<HTMLElement>(selector);
  if (existing) return existing;
  const element = create();
  document.head.appendChild(element);
  return element;
}

/** Point og:title and og:description at the current page's title and description (and drop the home-page Twitter text). Returns a function that restores them. */
export function applySocialText(title: string, description: string): () => void {
  const set = (property: string, value: string): (() => void) => {
    const meta = upsert(`meta[property="${property}"]`, () => {
      const el = document.createElement('meta');
      el.setAttribute('property', property);
      return el;
    });
    const previous = meta.getAttribute('content');
    meta.setAttribute('content', value);
    return () => {
      if (previous !== null) meta.setAttribute('content', previous);
    };
  };
  const restoreTitle = set('og:title', title);
  const restoreDescription = set('og:description', description);
  // The static home-page twitter:title/description in index.html must not leak onto other pages: remove them so
  // Twitter falls back to this page's own og:title and og:description.
  const removed = [...document.head.querySelectorAll('meta[name="twitter:title"], meta[name="twitter:description"]')];
  removed.forEach((el) => el.remove());
  return () => {
    restoreTitle();
    restoreDescription();
    removed.forEach((el) => document.head.appendChild(el));
  };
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
