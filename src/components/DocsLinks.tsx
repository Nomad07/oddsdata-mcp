import { ArrowRight } from 'lucide-react';
import { DOCS_LINKS } from '@/config/site';

const itemClass = 'inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-accent';

export function DocsLinks() {
  return (
    <nav aria-label="Documentation" className="flex flex-wrap items-center gap-x-5 gap-y-0">
      {DOCS_LINKS.map((link) =>
        link.href ? (
          <a
            key={link.label}
            href={link.href}
            {...(link.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className={`group/link ${itemClass} transition-colors hover:text-accent-hover`}
          >
            {link.label}
            <ArrowRight
              className="size-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5"
              aria-hidden="true"
            />
          </a>
        ) : (
          <span key={link.label} className={itemClass}>
            {link.label}
          </span>
        ),
      )}
    </nav>
  );
}
