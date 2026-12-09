import type { ReactNode } from 'react';
import { A, B, C, CodeBlock, List, P, Section, Sub, Table } from '@/docs/components';
import {
  CLAUDE_CODE_CLI,
  CODEX_CLI,
  CODEX_TOML,
  CONTINUE_YAML,
  GENERIC_STDIO,
  GOOSE_YAML,
  KIMI_PLUGIN_INSTALL,
  MCP_SERVER_ENTRY_JSON,
  PROMPT_VERIFY,
  QWEN_EXTENSION_INSTALL,
  QWEN_EXTENSION_INSTALL_IN_APP,
  RELEASE,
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
  [link('claude-desktop', 'Claude Desktop'), <C>Desktop Extension (.mcpb), or claude_desktop_config.json</C>, 'Extension, or JSON (mcpServers)'],
  [link('kimi-code', 'Kimi Code'), <C>/plugins install, or ~/.kimi-code/mcp.json</C>, 'Plugin, or JSON (mcpServers)'],
  [link('qwen-code', 'Qwen Code'), <C>qwen extensions install, or ~/.qwen/settings.json</C>, 'Extension, or JSON (mcpServers)'],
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
        Compatible with Claude Desktop, Kimi Code, Qwen Code and other MCP-compatible applications, AI agents, and clients - including future clients that support the Model Context Protocol (MCP).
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
          Most of these clients (Claude Desktop, Kimi Code, Qwen Code, Claude Code, Cursor, VS Code, Windsurf, Cline, Roo Code, Gemini CLI and JetBrains AI
          Assistant) read the same <C>mcpServers</C> JSON object. The entry is identical everywhere; only the file differs, so the
          sections below name the file and do not repeat it. Every client launches the server with <C>npx -y oddsdata-mcp</C>, which needs
          Node.js 24 or newer. The one exception is the Claude Desktop extension, which bundles the server and uses the Node.js built into
          Claude Desktop.
        </P>
        <CodeBlock lang="json" title="mcpServers entry" code={SHARED_JSON} />
        <P>
          If the file already lists other servers, add <C>oddsdata</C> inside the existing <C>mcpServers</C> object instead of replacing it.
          No <C>env</C> block is needed.
        </P>
      </Sub>

      <Sub id="claude-desktop" title="Claude Desktop">
        <P>Claude Desktop can run Odds Data in two ways. Use one of them, not both, so the server is not listed twice.</P>
        <P>
          <B>Option 1: Desktop Extension (.mcpb).</B> A ready-to-install package of Odds Data. It bundles the server and runs on the Node.js
          built into Claude Desktop, so you do not need to install Node.js. It supports macOS and Windows.
        </P>
        <List ordered>
          <li>
            Download{' '}
            <A href={RELEASE.mcpbUrl} external>
              {RELEASE.mcpbFile}
            </A>{' '}
            from the{' '}
            <A href={RELEASE.tagUrl} external>
              v{RELEASE.version} release
            </A>
            . To check the download, compare its SHA-256 hash with the matching line in the release&apos;s <C>SHA256SUMS</C> (
            <C>{`shasum -a 256 ${RELEASE.mcpbFile}`}</C> on macOS, <C>{`Get-FileHash .\\${RELEASE.mcpbFile} -Algorithm SHA256`}</C> in Windows
            PowerShell).
          </li>
          <li>
            In Claude Desktop, go to <B>Settings, Desktop app</B> and select <B>Manage</B> next to <B>Extensions</B> (in the older layout:{' '}
            <B>Settings, Extensions</B>).
          </li>
          <li>
            Click <B>Advanced settings</B>, find the <B>Extension Developer</B> section, and click <B>Install Extension...</B>.
          </li>
          <li>Select the downloaded .mcpb file and follow the prompts.</li>
          <li>
            To check the connection, click the <B>+</B> button at the bottom of the chat box and choose <B>Connectors</B>: Odds Data should
            be listed with its thirteen tools. Then ask a question that needs the data, for example:
          </li>
        </List>
        <CodeBlock lang="text" title="Prompt" code={PROMPT_VERIFY} />
        <P>
          Extensions that are not from Claude&apos;s directory are not updated automatically. To update, download the newer .mcpb from the
          latest release and install it the same way.
        </P>
        <P>
          <B>Option 2: manual configuration (JSON).</B> Open <B>Settings, Developer, Edit Config</B> from the Claude menu, which opens{' '}
          <C>claude_desktop_config.json</C>. It lives at <C>~/Library/Application Support/Claude/claude_desktop_config.json</C> on macOS,{' '}
          <C>%APPDATA%\Claude\claude_desktop_config.json</C> on Windows and <C>~/.config/Claude/claude_desktop_config.json</C> on Linux. Add
          the <A href="#shared-config">shared entry</A>.
        </P>
        <List ordered>
          <li>Save the file and quit Claude Desktop completely, then open it again. A configuration change is only read at start-up.</li>
          <li>
            Click the <B>Add files, connectors, and more</B> indicator in the chat box, point at <B>Connectors</B>, and choose{' '}
            <B>Manage connectors</B>. <C>oddsdata</C> should be listed with its thirteen tools.
          </li>
          <li>Ask a question that needs the data, for example the same prompt as above.</li>
        </List>
      </Sub>

      <Sub id="kimi-code" title="Kimi Code">
        <P>Kimi Code can install Odds Data as a native plugin, or you can add the server to its MCP configuration file by hand. Use one of them, not both.</P>
        <P>
          <B>Option 1: native plugin.</B> The repository ships a plugin manifest, <C>kimi.plugin.json</C>, which declares the <C>oddsdata</C>{' '}
          MCP server and the Odds Data Agent Skill. Inside Kimi Code, run:
        </P>
        <CodeBlock lang="text" title="Kimi Code" code={KIMI_PLUGIN_INSTALL} />
        <P>
          This installs the latest GitHub release, currently v{RELEASE.version}. To pin that version, use{' '}
          <C>{RELEASE.tagUrl}</C> instead. Plugin changes only apply after you run <C>/reload</C> or start a new session with <C>/new</C>. The
          plugin&apos;s server is started with <C>npx -y oddsdata-mcp</C>, so Node.js 24 or newer is needed.
        </P>
        <List>
          <li>
            <C>/plugins info oddsdata-mcp</C> shows the plugin details and any diagnostics.
          </li>
          <li>
            <C>/mcp</C> lists the MCP servers in the session and their connection status.
          </li>
          <li>
            The Agent Skill is available as <C>/skill:oddsdata-mcp:odds-data</C>.
          </li>
          <li>
            <C>/plugins</C> opens the plugin manager. In its Installed tab you can disable or remove the plugin, and press Enter to update it
            when an update is available. <C>/plugins mcp disable oddsdata-mcp oddsdata</C> turns off only the server (then run <C>/reload</C>).
          </li>
        </List>
        <P>
          <B>Option 2: manual configuration (JSON).</B> Add this entry under <C>mcpServers</C> in <C>~/.kimi-code/mcp.json</C>. It uses the
          same command as every other client, <C>npx -y oddsdata-mcp</C>:
        </P>
        <CodeBlock lang="json" title="~/.kimi-code/mcp.json (entry under mcpServers)" code={MCP_SERVER_ENTRY_JSON} />
        <P>
          Save the file, then start a new Kimi Code session (<C>/new</C>). Run <C>/mcp</C> to check the connection, and <C>/mcp-config</C> to
          manage the MCP configuration.
        </P>
      </Sub>

      <Sub id="qwen-code" title="Qwen Code">
        <P>Qwen Code can install Odds Data as a native extension, or you can add the server to its settings file by hand. Use one of them, not both.</P>
        <P>
          <B>Option 1: native extension.</B> The repository ships an extension manifest, <C>qwen-extension.json</C>, which declares the{' '}
          <C>oddsdata</C> MCP server and the Odds Data Agent Skill. Install it from a terminal:
        </P>
        <CodeBlock lang="bash" title="Terminal" code={QWEN_EXTENSION_INSTALL} />
        <P>
          This installs the latest GitHub release, currently v{RELEASE.version}. Restart Qwen Code afterwards, because changes made with{' '}
          <C>qwen extensions</C> commands only reach running sessions on restart. Inside Qwen Code you can instead run{' '}
          <C>{QWEN_EXTENSION_INSTALL_IN_APP}</C>, which takes effect immediately without a restart. The extension&apos;s server is started with{' '}
          <C>npx -y oddsdata-mcp</C>, so Node.js 24 or newer is needed.
        </P>
        <List>
          <li>
            <C>qwen extensions list</C> shows the installed extension with its MCP server and skill.
          </li>
          <li>
            <C>/mcp</C> views and manages the connected MCP servers.
          </li>
          <li>
            <C>/skills</C> lists the available skills, including the Odds Data Agent Skill.
          </li>
          <li>
            Qwen Code installs a copy of the extension, so run <C>qwen extensions update oddsdata-mcp</C> to get a newer release.{' '}
            <C>qwen extensions disable oddsdata-mcp</C> and <C>qwen extensions uninstall oddsdata-mcp</C> turn it off or remove it.
          </li>
        </List>
        <P>
          <B>Option 2: manual configuration (JSON).</B> Add this entry under <C>mcpServers</C> in <C>~/.qwen/settings.json</C>. It uses the
          same command as every other client, <C>npx -y oddsdata-mcp</C>:
        </P>
        <CodeBlock lang="json" title="~/.qwen/settings.json (entry under mcpServers)" code={MCP_SERVER_ENTRY_JSON} />
        <P>
          Save the file and restart Qwen Code. Run <C>/mcp</C> to view and manage the connected MCP servers.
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
