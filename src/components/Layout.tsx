import type { ReactNode } from 'react';
import { Footer } from '@/components/Footer';
import { LogoMark } from '@/components/Logo';
import { SITE } from '@/config/site';

/**
 * Page template shared with NFT Data: a top-aligned 720px column with a
 * left-aligned wordmark header, content below, and the footer pinned to the bottom.
 */
export function Layout({ subtitle, children }: { subtitle: string; children: ReactNode }) {
  return (
    <>
      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col gap-7 px-5 pt-[52px] pb-10">
        <header className="flex flex-col gap-[5px]">
          <a
            href="/"
            aria-label={`${SITE.name} home`}
            title="Home"
            className="flex w-fit items-center gap-[11px] transition-opacity hover:opacity-75"
          >
            <LogoMark />
            <h1 className="font-display text-[23px] leading-[1.15] font-bold tracking-[-0.03em] text-ink">
              {SITE.name}
            </h1>
          </a>
          <p className="pl-[45px] text-[13.5px] leading-normal text-subtle">{subtitle}</p>
        </header>
        {children}
      </main>
      <Footer />
    </>
  );
}
