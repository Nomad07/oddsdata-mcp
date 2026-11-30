import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Footer } from '@/components/Footer';
import { ExternalMark } from '@/docs/components';
import { SITE, SOCIAL_LINKS } from '@/config/site';
import { applySocialText } from '@/seo';
import '@/docs/docs.css';

export interface NavItem {
  id: string;
  label: string;
  children?: NavItem[];
}

/** Which documentation page is being shown; drives the active state in the top bar and sidebar. */
export type DocsPage = 'docs' | 'mcp';

interface DocsShellProps {
  page: DocsPage;
  title: string;
  description: string;
  sections: NavItem[];
  children: ReactNode;
}

const PAGE_LINKS: Array<{ key: DocsPage; href: string; label: string }> = [
  { key: 'docs', href: '/docs', label: 'Overview' },
  { key: 'mcp', href: '/docs/mcp', label: 'MCP Server' },
];

const TOP_NAV: Array<{ label: string; href: string; page?: DocsPage; external?: boolean }> = [
  { label: 'Docs', href: '/docs', page: 'docs' },
  { label: 'MCP', href: '/docs/mcp', page: 'mcp' },
  ...(SOCIAL_LINKS.github ? [{ label: 'GitHub', href: SOCIAL_LINKS.github, external: true }] : []),
  { label: 'Home', href: '/' },
];


/** True at the desktop breakpoint, where the content pane (not the window) scrolls. */
function useDesktop(): boolean {
  const [desktop, setDesktop] = useState(() => window.matchMedia('(min-width: 960px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 960px)');
    const onChange = () => setDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return desktop;
}

/** Highlights the section nearest the top of the scrolling area. */
function useScrollSpy(ids: string[], pane: React.RefObject<HTMLDivElement | null>, desktop: boolean): string {
  const key = ids.join('|');
  const [active, setActive] = useState(ids[0] ?? '');
  useEffect(() => {
    const targets = key
      .split('|')
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (targets.length === 0) return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        // Of the sections in the top band, the one that started last is the one being read
        // (a subsection starts after its parent section).
        let best: string | undefined;
        let bestTop = -Infinity;
        for (const id of visible) {
          const top = document.getElementById(id)?.getBoundingClientRect().top ?? -Infinity;
          if (top > bestTop) {
            bestTop = top;
            best = id;
          }
        }
        if (best) setActive(best);
      },
      {
        root: desktop ? pane.current : null,
        rootMargin: desktop ? '0px 0px -65% 0px' : '-72px 0px -65% 0px',
        threshold: 0,
      },
    );
    targets.forEach((t) => observer.observe(t));
    return () => observer.disconnect();
  }, [key, desktop, pane]);
  return active;
}

/** Sets the document title and description for this page, restoring both on unmount. */
function useDocumentMeta(title: string, description: string): void {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title;
    let meta = document.head.querySelector<HTMLMetaElement>('meta[name="description"]');
    const created = !meta;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    const previousDescription = meta.content;
    meta.content = description;
    const restoreSocial = applySocialText(title, description);
    return () => {
      restoreSocial();
      document.title = previousTitle;
      if (created) meta.remove();
      else meta.content = previousDescription;
    };
  }, [title, description]);
}

function SectionNav({ sections, active, onNavigate }: { sections: NavItem[]; active: string; onNavigate?: () => void }) {
  return (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
      {sections.map((s) => (
        <li key={s.id}>
          <a className={`adoc-side-link${active === s.id ? ' is-active' : ''}`} href={`#${s.id}`} onClick={onNavigate}>
            {s.label}
          </a>
          {s.children && (
            <ul style={{ listStyle: 'none', margin: '1px 0 4px', padding: '0 0 0 12px', display: 'flex', flexDirection: 'column', gap: 1 }}>
              {s.children.map((c) => (
                <li key={c.id}>
                  <a
                    className={`adoc-side-link adoc-side-sub${active === c.id ? ' is-active' : ''}`}
                    href={`#${c.id}`}
                    onClick={onNavigate}
                  >
                    {c.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

export function DocsShell({ page, title, description, sections, children }: DocsShellProps) {
  useDocumentMeta(title, description);
  const desktop = useDesktop();
  const pane = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLElement>(null);
  const toc = useRef<HTMLDetailsElement>(null);

  const flat = sections.flatMap((s) => [s, ...(s.children ?? [])]);
  const active = useScrollSpy(
    flat.map((s) => s.id),
    pane,
    desktop,
  );
  const activeLabel = flat.find((s) => s.id === active)?.label ?? sections[0]?.label;

  // Keep the active link visible inside the sidebar.
  useEffect(() => {
    if (!desktop) return;
    const container = side.current;
    const link = container?.querySelector<HTMLElement>('.adoc-side-link.is-active');
    if (!container || !link) return;
    const l = link.getBoundingClientRect();
    const c = container.getBoundingClientRect();
    if (l.top < c.top + 40) container.scrollTop -= c.top + 40 - l.top;
    else if (l.bottom > c.bottom - 24) container.scrollTop += l.bottom - (c.bottom - 24);
  }, [active, desktop]);

  // Honour a #hash on first load.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  return (
    <div className="adoc-root">
      <header className="adoc-top">
        <div className="adoc-top-inner">
          <a className="adoc-brand" href="/docs" aria-label={`${SITE.name} documentation`}>
            <img src="/favicon.svg" alt="" width={24} height={24} />
            <span className="adoc-brand-name">{SITE.name}</span>
            <span className="adoc-brand-tag">{page === 'mcp' ? 'MCP' : 'Docs'}</span>
          </a>
          <nav className="adoc-nav" aria-label="Documentation">
            {TOP_NAV.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className={item.page === page ? 'is-active' : undefined}
                aria-current={item.page === page ? 'page' : undefined}
                {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {item.label}
                {item.external && <ExternalMark />}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <div className="adoc-shell">
        <aside className="adoc-side" aria-label="Page navigation" ref={side}>
          <div className="adoc-side-label">Documentation</div>
          <div className="adoc-page-links">
            {PAGE_LINKS.map((p) => (
              <a
                key={p.key}
                href={p.href}
                className={p.key === page ? 'is-active' : undefined}
                aria-current={p.key === page ? 'page' : undefined}
              >
                {p.label}
              </a>
            ))}
          </div>
          <div className="adoc-side-label">On this page</div>
          <SectionNav sections={sections} active={active} />
        </aside>

        <div
          className="adoc-pane"
          ref={pane}
          {...(desktop ? { tabIndex: 0, role: 'region', 'aria-label': 'Documentation content' } : {})}
        >
          <main className="adoc-main">
            <details className="adoc-mobile-toc" ref={toc}>
              <summary>
                <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  <span style={{ color: '#7a93ae', fontWeight: 500 }}>On this page: </span>
                  {activeLabel}
                </span>
                <ChevronDown size={14} aria-hidden="true" style={{ color: '#7a93ae', flexShrink: 0 }} />
              </summary>
              <div className="adoc-mobile-body">
                <SectionNav sections={sections} active={active} onNavigate={() => toc.current?.removeAttribute('open')} />
              </div>
            </details>

            {children}

            <div className="adoc-footer-wrap">
              <Footer />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
