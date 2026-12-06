/**
 * Single place to edit site content that is expected to change.
 * Nothing in here is a secret; everything is rendered publicly.
 */

export const SITE = {
  name: 'Odds Data',
  tagline: 'Prediction market data for AI models',
  description: 'Odds Data is an MCP server that gives AI models and agents structured access to public Polymarket data. It lets them discover markets and events, explore market details, historical probabilities and trending markets, compare outcomes, and inspect order books, live prices, spreads, open interest, top holders and recent public trades.',
  notice: 'Read-only · No trading · No wallet',
  disclaimer: 'Independent project. Not affiliated with or endorsed by Polymarket.',
  copyrightYear: 2026,
  copyrightName: 'ODDS Data',
  /** Canonical public URL (no trailing slash). Used for canonical and og:url tags; asset paths stay root-relative. */
  url: 'https://www.oddsdata.app',
} as const;

/** MCP installation command: `<runner> <flags...> <packageName>`. */
export const INSTALL = {
  runner: 'npx',
  flags: ['-y'],
  packageName: 'oddsdata-mcp',
} as const;

export const NPM_URL = `https://www.npmjs.com/package/${INSTALL.packageName}`;

export const INSTALL_COMMAND = [INSTALL.runner, ...INSTALL.flags, INSTALL.packageName].join(' ');

export interface DocLink {
  label: string;
  /** `null` renders the label as plain, non-clickable text. Absolute URLs open in a new tab. */
  href: string | null;
}

/** Documentation lives on a separate second page, not on the landing page. */
export const DOCS_LINKS: readonly DocLink[] = [
  { label: 'GitHub', href: 'https://github.com/Nomad07/oddsdata-mcp' },
  { label: 'npm', href: NPM_URL },
  { label: 'MCP Server', href: '/docs/mcp' },
];

/**
 * Footer links. Leave a value as `null` until its final URL is known;
 * a link is only rendered when it has a URL.
 */
export const SOCIAL_LINKS: { x: string | null; github: string | null } = {
  x: 'https://x.com/nomadonmars',
  github: 'https://github.com/Nomad07/oddsdata-mcp',
};
