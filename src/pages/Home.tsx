import { ShieldCheck } from 'lucide-react';
import { DocsLinks } from '@/components/DocsLinks';
import { InstallTerminal } from '@/components/InstallTerminal';
import { SITE } from '@/config/site';

/** One central card, the same surface NFT Data uses for its main block. */
export function Home() {
  return (
    <section
      aria-label="Install the Odds Data MCP server"
      className="rounded-[14px] border border-line-raised bg-surface p-[22px] shadow-[0_1px_3px_rgb(0_0_0/0.35),0_0_0_1px_var(--color-line)]"
    >
      <p className="text-[13.5px] leading-relaxed text-pretty text-ink-2">
        {SITE.description} Includes an{' '}
        <a
          href="https://github.com/Nomad07/oddsdata-mcp/blob/main/skills/odds-data/SKILL.md"
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent underline-offset-2 transition hover:underline"
        >
          Agent Skill
        </a>{' '}
        for compatible AI coding agents.
      </p>

      <p className="mt-3 mb-[18px] flex items-center gap-2 text-[13.5px] leading-relaxed text-muted">
        <ShieldCheck className="size-4 shrink-0 text-success" aria-hidden="true" />
        {SITE.notice}
      </p>

      <InstallTerminal />

      <p className="mt-3 text-[12px] leading-normal text-pretty text-subtle">
        Works with Claude Desktop, Kimi Code, Qwen Code, Claude Code, Codex, Cursor, Gemini CLI, and many other MCP-compatible AI clients.
      </p>

      <div className="mt-[18px] border-t border-line pt-1">
        <DocsLinks />
      </div>

      <p className="mt-1 text-[11px] leading-normal text-pretty text-subtle opacity-70">{SITE.disclaimer}</p>
    </section>
  );
}
