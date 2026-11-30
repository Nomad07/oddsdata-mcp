import { SITE, SOCIAL_LINKS } from '@/config/site';

const linkClass = 'text-xs text-subtle opacity-80 transition hover:text-accent hover:opacity-100';

/** Same footer geometry as NFT Data: left / (center slot) / right on one row, copyright centered below. */
export function Footer() {
  const links = [
    { label: 'GitHub', href: SOCIAL_LINKS.github },
    { label: 'X / Twitter', href: SOCIAL_LINKS.x },
  ].filter((l): l is { label: string; href: string } => Boolean(l.href));

  return (
    <footer className="mt-2 flex flex-col items-center gap-2.5 px-5 pt-7 pb-9 text-center">
      <div className="grid w-full max-w-[720px] grid-cols-1 items-center justify-items-center gap-2 min-[481px]:grid-cols-[1fr_auto_1fr] min-[481px]:justify-items-stretch">
        <span className="text-[11px] whitespace-nowrap text-subtle opacity-80 min-[481px]:text-left">
          Made with <span className="text-danger">&#10084;&#65039;</span> on Mars
        </span>
        <span className="hidden min-[481px]:block" aria-hidden="true" />
        <div className="flex items-center justify-center gap-3 min-[481px]:justify-end">
          {links.map((l) => (
            <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
              {l.label}
            </a>
          ))}
        </div>
      </div>
      <p className="mt-1.5 w-full text-[11px] leading-normal text-subtle opacity-70">
        &copy; {SITE.copyrightYear} {SITE.copyrightName}. All rights reserved.
      </p>
    </footer>
  );
}
