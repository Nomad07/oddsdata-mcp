import { INSTALL } from '@/config/site';

/**
 * Configuration examples for the Supported MCP Clients section. The server key is always `oddsdata`
 * and every client launches the published package with `npx -y oddsdata-mcp`. The server takes no
 * arguments and reads no environment variables, so no `env` block is needed anywhere.
 */

const PKG = INSTALL.packageName;

/** The `mcpServers` entry shared by most clients. */
export const SHARED_JSON = `{
  "mcpServers": {
    "oddsdata": {
      "command": "${INSTALL.runner}",
      "args": ["-y", "${PKG}"]
    }
  }
}`;

/** The server entry to add under `mcpServers` in Kimi Code and Qwen Code. */
export const MCP_SERVER_ENTRY_JSON = `{
  "oddsdata": {
    "command": "${INSTALL.runner}",
    "args": ["-y", "${PKG}"]
  }
}`;

/** The GitHub repository and the latest published release. Keep the version in step with the manifests. */
export const REPO_URL = 'https://github.com/Nomad07/oddsdata-mcp';

export const RELEASE = {
  version: '0.2.1',
  tagUrl: `${REPO_URL}/releases/tag/v0.2.1`,
  mcpbFile: 'oddsdata-mcp-0.2.1.mcpb',
  mcpbUrl: `${REPO_URL}/releases/download/v0.2.1/oddsdata-mcp-0.2.1.mcpb`,
} as const;

/** Native Kimi Code plugin install (reads kimi.plugin.json) and Qwen Code extension install (reads qwen-extension.json). */
export const KIMI_PLUGIN_INSTALL = `/plugins install ${REPO_URL}`;
export const QWEN_EXTENSION_INSTALL = `qwen extensions install ${REPO_URL}`;
export const QWEN_EXTENSION_INSTALL_IN_APP = `/extensions install ${REPO_URL}`;

export const VSCODE_JSON = `{
  "mcpServers": {
    "oddsdata": {
      "type": "stdio",
      "command": "${INSTALL.runner}",
      "args": ["-y", "${PKG}"]
    }
  }
}`;

export const CLAUDE_CODE_CLI = `claude mcp add --transport stdio --scope user oddsdata -- ${INSTALL.runner} -y ${PKG}`;

export const CODEX_CLI = `codex mcp add oddsdata -- ${INSTALL.runner} -y ${PKG}`;

export const CODEX_TOML = `[mcp_servers.oddsdata]
command = "${INSTALL.runner}"
args = ["-y", "${PKG}"]`;

export const ZED_JSON = `{
  "context_servers": {
    "oddsdata": {
      "command": "${INSTALL.runner}",
      "args": ["-y", "${PKG}"]
    }
  }
}`;

export const CONTINUE_YAML = `name: Odds Data
version: 0.0.1
schema: v1
mcpServers:
  - name: oddsdata
    type: stdio
    command: ${INSTALL.runner}
    args:
      - "-y"
      - ${PKG}`;

export const GOOSE_YAML = `extensions:
  oddsdata:
    name: oddsdata
    type: stdio
    cmd: ${INSTALL.runner}
    args: ["-y", "${PKG}"]
    enabled: true
    timeout: 300`;

export const GENERIC_STDIO = `command: ${INSTALL.runner}
args:    ["-y", "${PKG}"]
env:     none required`;

export const PROMPT_VERIFY = `Use Odds Data to show the 5 most traded open prediction markets right now.`;
