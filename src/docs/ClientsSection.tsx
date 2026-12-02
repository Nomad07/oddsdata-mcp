import type { ReactNode } from 'react';
import { A, B, C, CodeBlock, List, P, Section, Sub, Table } from '@/docs/components';
import {
  CLAUDE_CODE_CLI,
  CODEX_CLI,
  CODEX_TOML,
  CONTINUE_YAML,
  GENERIC_STDIO,
  GOOSE_YAML,
  MCP_SERVER_ENTRY_JSON,
  PROMPT_VERIFY,
  SHARED_JSON,
  VSCODE_JSON,
  ZED_JSON,
} from '@/docs/clientSnippets';

/** Sidebar entries for this section, in the order they appear on the page. */
export const CLIENT_NAV = [
  { id: 'shared-config', label: 'Shared configuration' },
  { id: 'claude-desktop', label: 'Claude Desktop' },
  { id: 'kimi-code', label: 'Kimi Code' },
  { id: 'qwen-code', label: 'Qwen Code' },
  { id: 'claude-code', label: 'Claude Code' },
  { id: 'codex', label: 'OpenAI Codex' },
  { id: 'cursor', label: 'Cursor' },
  { id: 'vscode', label: 'VS Code (GitHub Copilot)' },
  { id: 'windsurf', label: 'Windsurf' },
  { id: 'cline', label: 'Cline' },
  { id: 'roo-code', label: 'Roo Code' },
  { id: 'gemini-cli', label: 'Gemini CLI' },
  { id: 'zed', label: 'Zed' },
  { id: 'continue', label: 'Continue' },
  { id: 'goose', label: 'Goose' },
  { id: 'jetbrains', label: 'JetBrains AI Assistant' },
  { id: 'other-clients', label: 'Other Compatible MCP Clients' },
];

const link = (id: string, label: string) => <A href={`#${id}`}>{label}</A>;

const CLIENT_ROWS: ReactNode[][] = [
  [link('claude-desktop', 'Claude Desktop'), <C>claude_desktop_config.json</C>, 'JSON (mcpServers)'],
  [link('kimi-code', 'Kimi Code'), <C>~/.kimi-code/mcp.json</C>, 'JSON (mcpServers)'],
  [link('qwen-code', 'Qwen Code'), <C>~/.qwen/settings.json</C>, 'JSON (mcpServers)'],
  [link('claude-code', 'Claude Code'), <C>claude mcp add, or .mcp.json</C>, 'CLI, or JSON (mcpServers)'],
  [link('codex', 'OpenAI Codex'), <C>~/.codex/config.toml, or codex mcp add</C>, 'TOML, or CLI'],
  [link('cursor', 'Cursor'), <C>~/.cursor/mcp.json or .cursor/mcp.json</C>, 'JSON (mcpServers)'],
  [link('vscode', 'VS Code (GitHub Copilot)'), <C>~/.copilot/mcp-config.json or .mcp.json</C>, 'JSON (mcpServers)'],
  [link('windsurf', 'Windsurf'), <C>mcp_config.json</C>, 'JSON (mcpServers)'],
  [link('cline', 'Cline'), <C>cline_mcp_settings.json</C>, 'JSON (mcpServers)'],
  [link('roo-code', 'Roo Code'), <C>mcp_settings.json or .roo/mcp.json</C>, 'JSON (mcpServers)'],
  [link('gemini-cli', 'Gemini CLI'), <C>~/.gemini/settings.json or .gemini/settings.json</C>, 'JSON (mcpServers)'],
  [link('zed', 'Zed'), <C>settings.json</C>, 'JSON (context_servers)'],
  [link('continue', 'Continue'), <C>.continue/mcpServers/*.yaml</C>, 'YAML (mcpServers)'],
  [link('goose', 'Goose'), <C>~/.config/goose/config.yaml</C>, 'YAML (extensions)'],
  [link('jetbrains', 'JetBrains AI Assistant'), 'Settings, Tools, AI Assistant, Model Context Protocol (MCP)', 'JSON (mcpServers)'],
  [link('other-clients', 'Other Compatible MCP Clients'), 'Any client that can launch a local stdio server', 'See below'],
];

export function ClientsSection() {
  return (
    <Section id="supported-clients" title="Supported MCP Clients">
      <P>
        Compatible with Claude Desktop and other MCP-compatible applications, AI agents, and clients - including future clients that support the Model Context Protocol (MCP).
      </P>
      <P>
        Odds Data is a local stdio MCP server, so it works with any MCP client that can launch a local server process. The clients below
        have setup instructions here, and they all document support for local stdio servers. The list is not exhaustive. Each one
        registers the server in its own place, but they all run the same command and use the same key, <C>oddsdata</C>. None of them
        needs a remote endpoint, and Odds Data has none.
      </P>
      <Table columns={['Client', 'Where it is configured', 'Format']} rows={CLIENT_ROWS} />

      <Sub id="shared-config" title="Shared configuration">
        <P>
          Most of these clients (Claude Desktop, Claude Code, Cursor, VS Code, Windsurf, Cline, Roo Code, Gemini CLI and JetBrains AI
          Assistant) read the same <C>mcpServers</C> JSON object. The entry is identical everywhere; only the file differs, so the
          sections below name the file and do not repeat it. Every client launches the server with <C>npx -y oddsdata-mcp</C>, which needs
          Node.js 24 or newer.
        </P>
        <CodeBlock lang="json" title="mcpServers entry" code={SHARED_JSON} />
        <P>
          If the file already lists other servers, add <C>oddsdata</C> inside the existing <C>mcpServers</C> object instead of replacing it.
          No <C>env</C> block is needed.
        </P>
      </Sub>

      <Sub id="claude-desktop" title="Claude Desktop">
        <P>
          Open <B>Settings, Developer, Edit Config</B> from the Claude menu, which opens <C>claude_desktop_config.json</C>. It lives at{' '}
          <C>~/Library/Application Support/Claude/claude_desktop_config.json</C> on macOS, <C>%APPDATA%\Claude\claude_desktop_config.json</C>{' '}
          on Windows and <C>~/.config/Claude/claude_desktop_config.json</C> on Linux. Add the <A href="#shared-config">shared entry</A>.
        </P>
        <List ordered>
          <li>Save the file and quit Claude Desktop completely, then open it again. A configuration change is only read at start-up.</li>
          <li>
            Click the <B>Add files, connectors, and more</B> indicator in the chat box, point at <B>Connectors</B>, and choose{' '}
            <B>Manage connectors</B>. <C>oddsdata</C> should be listed with its thirteen tools.
          </li>
          <li>Ask a question that needs the data, for example:</li>
        </List>
        <CodeBlock lang="text" title="Prompt" code={PROMPT_VERIFY} />
      </Sub>

      <Sub id="kimi-code" title="Kimi Code">
        <P>
          Add this entry under <C>mcpServers</C> in <C>~/.kimi-code/mcp.json</C>. It uses the same command as every other client,{' '}
          <C>npx -y oddsdata-mcp</C>:
        </P>
        <CodeBlock lang="json" title="~/.kimi-code/mcp.json (entry under mcpServers)" code={MCP_SERVER_ENTRY_JSON} />
        <P>
          Run <C>/mcp</C> inside Kimi Code to check the connection, and <C>/mcp-config</C> to manage the MCP configuration.
        </P>
      </Sub>

      <Sub id="qwen-code" title="Qwen Code">
        <P>
          Add this entry under <C>mcpServers</C> in <C>~/.qwen/settings.json</C>. It uses the same command as every other client,{' '}
          <C>npx -y oddsdata-mcp</C>:
        </P>
        <CodeBlock lang="json" title="~/.qwen/settings.json (entry under mcpServers)" code={MCP_SERVER_ENTRY_JSON} />
        <P>
          Run <C>/mcp</C> inside Qwen Code to view and manage the connected MCP servers.
        </P>
      </Sub>

      <Sub id="claude-code" title="Claude Code">
        <P>Add the server with one command. <C>--scope user</C> makes it available in every project, and the <C>--</C> separates Claude&apos;s options from the server command:</P>
        <CodeBlock lang="bash" title="Terminal" code={CLAUDE_CODE_CLI} />
        <P>
          To share it with a team, use <C>--scope project</C> instead, or put the <A href="#shared-config">shared entry</A> in a{' '}
          <C>.mcp.json</C> file in the project root. Check it with <C>claude mcp list</C>, or <C>/mcp</C> inside Claude Code.
        </P>
      </Sub>

      <Sub id="codex" title="OpenAI Codex">
        <P>Use the CLI:</P>
        <CodeBlock lang="bash" title="Terminal" code={CODEX_CLI} />
        <P>
          Or edit <C>~/.codex/config.toml</C> (or <C>.codex/config.toml</C> in a project). Codex uses TOML, not the shared JSON:
        </P>
        <CodeBlock lang="text" title="config.toml" code={CODEX_TOML} />
        <P>Run <C>codex mcp list</C>, or <C>/mcp</C> in the Codex terminal UI, to see the active servers.</P>
      </Sub>

      <Sub id="cursor" title="Cursor">
        <P>
          Add the <A href="#shared-config">shared entry</A> to <C>~/.cursor/mcp.json</C> for every project, or to <C>.cursor/mcp.json</C> in
          one project. Then open Cursor&apos;s MCP settings and check that <C>oddsdata</C> is enabled with its thirteen tools.
        </P>
      </Sub>

      <Sub id="vscode" title="VS Code (GitHub Copilot)">
        <P>
          The Copilot setup reads the same top-level <C>mcpServers</C> object from <C>~/.copilot/mcp-config.json</C> (all workspaces) or{' '}
          <C>.mcp.json</C> in the workspace root. VS Code&apos;s own examples add <C>&quot;type&quot;: &quot;stdio&quot;</C>:
        </P>
        <CodeBlock lang="json" title="mcp-config.json" code={VSCODE_JSON} />
        <P>
          You can also add it with <B>Chat: Open Customizations</B>, <B>MCP Servers</B>, <B>Add Server</B>. VS Code&apos;s documentation
          treats <C>.vscode/mcp.json</C>, which uses a <C>servers</C> key instead, as the format of its deprecated Local harness, so use the
          files above for new setups.
        </P>
      </Sub>

      <Sub id="windsurf" title="Windsurf">
        <P>
          In Cascade, use <B>Open MCP config file</B> from the MCP menu, or <B>Settings, Tools, Windsurf Settings, Add Server</B>. Add the{' '}
          <A href="#shared-config">shared entry</A> to the <C>mcp_config.json</C> it opens, then press the refresh button in Cascade.
        </P>
      </Sub>

      <Sub id="cline" title="Cline">
        <P>
          In the Cline panel, click the <B>MCP Servers</B> icon, open <B>Configure</B>, and click <B>Configure MCP Servers</B>. This opens{' '}
          <C>cline_mcp_settings.json</C>. Add the <A href="#shared-config">shared entry</A> under <C>mcpServers</C>.
        </P>
      </Sub>

      <Sub id="roo-code" title="Roo Code">
        <P>
          Click the MCP icon in the Roo Code pane, scroll to the bottom, and choose <B>Edit Global MCP</B> (<C>mcp_settings.json</C>) or{' '}
          <B>Edit Project MCP</B> (<C>.roo/mcp.json</C>). Add the <A href="#shared-config">shared entry</A>. A project entry overrides a
          global entry with the same name.
        </P>
      </Sub>

      <Sub id="gemini-cli" title="Gemini CLI">
        <P>
          Add the <A href="#shared-config">shared entry</A> to <C>~/.gemini/settings.json</C> (all projects) or{' '}
          <C>.gemini/settings.json</C> (one project).
        </P>
        <P>Run <C>/mcp</C> inside Gemini CLI to confirm the server is connected.</P>
      </Sub>

      <Sub id="zed" title="Zed">
        <P>
          Zed names the key <C>context_servers</C>, not <C>mcpServers</C>. Open the settings file (<C>zed: open settings file</C>) or{' '}
          <B>Settings, AI, MCP Servers, Add Server</B>, and add:
        </P>
        <CodeBlock lang="json" title="settings.json" code={ZED_JSON} />
        <P>In <B>Settings, AI, MCP Servers</B>, a green dot next to <C>oddsdata</C> means the server is active.</P>
      </Sub>

      <Sub id="continue" title="Continue">
        <P>
          Continue reads YAML. Create <C>.continue/mcpServers/oddsdata.yaml</C> at the top level of your workspace. MCP tools are only
          available in Continue&apos;s agent mode.
        </P>
        <CodeBlock lang="text" title=".continue/mcpServers/oddsdata.yaml" code={CONTINUE_YAML} />
      </Sub>

      <Sub id="goose" title="Goose">
        <P>
          Goose calls servers extensions. In goose Desktop, open <B>Extensions</B>, then <B>Add custom extension</B>, choose{' '}
          <B>Standard IO</B>, and enter <C>npx -y oddsdata-mcp</C> as the command. Or run <C>goose configure</C>,
          or add the extension to <C>~/.config/goose/config.yaml</C>:
        </P>
        <CodeBlock lang="text" title="config.yaml" code={GOOSE_YAML} />
      </Sub>

      <Sub id="jetbrains" title="JetBrains AI Assistant">
        <P>
          Go to <B>Settings, Tools, AI Assistant, Model Context Protocol (MCP)</B>, click <B>Add</B>, and paste the{' '}
          <A href="#shared-config">shared entry</A> as the JSON configuration. Choose whether the server is global or project-level, then
          click <B>OK</B> and <B>Apply</B>. The Status column shows the connection. If you already use Claude Desktop, <B>Import from
          Claude</B> reuses its configuration.
        </P>
      </Sub>

      <Sub id="other-clients" title="Other Compatible MCP Clients">
        <P>
          Compatibility is not limited to the clients above. Any other MCP client that can launch a local stdio server should be able to
          use Odds Data with the same two settings: a command and its arguments. There is nothing else to configure.
        </P>
        <CodeBlock lang="text" title="Generic stdio settings" code={GENERIC_STDIO} />
        <List>
          <li>
            The server reads JSON-RPC messages from stdin and writes only protocol messages to stdout. Diagnostics go to stderr.
          </li>
          <li>It needs outbound internet access to reach Polymarket and Node.js 24 or newer on the machine that runs it.</li>
          <li>Clients that only accept a remote HTTP MCP URL cannot use it. Odds Data runs over stdio only and has no remote endpoint.</li>
        </List>
      </Sub>
    </Section>
  );
}
