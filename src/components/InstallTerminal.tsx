import { Check, Copy } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { INSTALL, INSTALL_COMMAND } from '@/config/site';

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for contexts where the async clipboard API is blocked (e.g. iframes).
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    el.remove();
    return ok;
  }
}

function useCopy(text: string, resetMs = 2000) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = useCallback(async () => {
    if (!(await writeClipboard(text))) return;
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), resetMs);
  }, [text, resetMs]);

  return { copied, copy };
}

/** Syntax-highlighted command, built from the INSTALL config. */
function Command() {
  return (
    <code className="font-mono text-[13.5px] leading-none whitespace-nowrap sm:text-[15px]">
      <span aria-hidden="true" className="mr-3 text-subtle select-none">
        $
      </span>
      <span className="text-success">{INSTALL.runner}</span>
      {INSTALL.flags.map((flag) => (
        <span key={flag}>
          {' '}
          <span className="text-[#e3c07a]">{flag}</span>
        </span>
      ))}{' '}
      <span className="text-ink">{INSTALL.packageName}</span>
      <span
        aria-hidden="true"
        className="ml-1.5 inline-block h-[1.05em] w-[0.5em] translate-y-[0.2em] animate-caret bg-accent/80"
      />
    </code>
  );
}

export function InstallTerminal() {
  const { copied, copy } = useCopy(INSTALL_COMMAND);

  return (
    <div className="group relative isolate w-full text-left">
      {/* Restrained glow behind the card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-3 -inset-y-2 -z-10 rounded-[24px] bg-[radial-gradient(60%_70%_at_50%_50%,rgb(90_175_245/0.18),transparent_70%)] opacity-60 blur-xl transition-opacity duration-500 group-hover:opacity-100 group-focus-within:opacity-100"
      />

      <section
        aria-label="Installation"
        className="overflow-hidden rounded-[14px] border border-line-raised bg-[linear-gradient(180deg,#0e1b30_0%,#0a1424_100%)] shadow-[0_24px_48px_-24px_rgb(0_0_0/0.7),0_2px_6px_rgb(0_0_0/0.35),inset_0_1px_0_rgb(255_255_255/0.05)] transition-[border-color,box-shadow] duration-300 group-hover:border-accent/40 group-focus-within:border-accent/40"
      >
        {/* Header */}
        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-line bg-white/[0.025] py-2.5 pr-2.5 pl-4">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-[#ff5f57]/80" />
            <span className="size-2.5 rounded-full bg-[#febc2e]/80" />
            <span className="size-2.5 rounded-full bg-[#28c840]/80" />
          </div>

          <span className="text-center text-[11px] font-semibold tracking-[0.12em] text-subtle uppercase">
            Installation
          </span>

          <button
            type="button"
            onClick={copy}
            aria-label={copied ? 'Command copied' : 'Copy installation command'}
            className={`relative inline-flex h-8 min-w-[88px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium tracking-[0.01em] transition-[color,background-color,border-color,transform] duration-200 active:scale-[0.97] after:absolute after:-inset-1.5 after:content-[''] ${
              copied
                ? 'border-success/50 bg-success/10 text-success'
                : 'border-line-raised bg-surface-raised text-muted hover:border-accent hover:bg-accent/15 hover:text-accent-hover'
            }`}
          >
            {copied ? (
              <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
            ) : (
              <Copy className="size-3.5" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        {/* Command */}
        <div className="overflow-x-auto px-4 py-5 [scrollbar-width:thin] sm:px-5 sm:py-6">
          <Command />
        </div>
      </section>

      <span className="sr-only" role="status" aria-live="polite">
        {copied ? 'Installation command copied to clipboard' : ''}
      </span>
    </div>
  );
}
