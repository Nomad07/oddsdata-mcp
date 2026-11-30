import { useEffect } from 'react';
import { SITE } from '@/config/site';

/** Shown for any path the site does not serve. Same card surface as the home page. */
export function NotFound() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = `Page not found - ${SITE.name}`;
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex';
    document.head.appendChild(robots);
    return () => {
      document.title = previousTitle;
      robots.remove();
    };
  }, []);

  return (
    <section
      aria-labelledby="not-found-title"
      className="animate-rise rounded-[14px] border border-line-raised bg-surface p-[22px] shadow-[0_1px_3px_rgb(0_0_0/0.35),0_0_0_1px_var(--color-line)]"
    >
      <p className="font-mono text-[11px] font-medium tracking-[0.1em] text-subtle uppercase">404</p>
      <h2 id="not-found-title" className="mt-2 font-display text-[19px] leading-[1.2] font-bold tracking-[-0.02em] text-ink">
        Page not found
      </h2>
      <p className="mt-2 text-[13.5px] leading-relaxed text-pretty text-ink-2">
        There is nothing at this address. It may have moved, or the link may be mistyped.
      </p>
      <div className="mt-[18px] flex flex-wrap gap-x-5 border-t border-line pt-1">
        <a
          href="/"
          className="inline-flex min-h-11 items-center text-[13px] font-medium text-accent transition hover:text-accent-hover"
        >
          Back to {SITE.name}
        </a>
        <a
          href="/docs/mcp"
          className="inline-flex min-h-11 items-center text-[13px] font-medium text-accent transition hover:text-accent-hover"
        >
          MCP documentation
        </a>
      </div>
    </section>
  );
}
