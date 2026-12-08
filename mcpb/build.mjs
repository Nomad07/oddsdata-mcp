#!/usr/bin/env node
// Builds the Odds Data Claude Desktop Extension (.mcpb). Nothing in ../mcp, ../skills or the website is modified: the
// extension is the already compiled server (../mcp/dist) bundled into one file. The Agent Skill in ../skills/odds-data is
// only validated here, never copied or archived (unless --skill-zip is passed).
//
//   node build.mjs [--build-server] [--update-manifest] [--offline] [--skill-zip]   build, validate and pack into ./dist
//   node build.mjs test [--file <x.mcpb>] [--node <bin>] [--offline]  unpack the .mcpb (path with spaces) and test it
//
// --build-server     run `npm ci` and `npm run build` in ../mcp first (otherwise the existing build is checked, not rebuilt)
// --update-manifest  rewrite the "tools" array of manifest.json from the server's live tools/list response
// --offline          skip the live read-only Polymarket call (handshake and tools/list are still checked)
// --skill-zip        also write ./dist/odds-data-skill.zip (off by default; the Skill is always validated)
//
// ./dist is build output and is ignored by Git.
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as esbuild } from 'esbuild';
import { unzipSync, zipSync } from 'fflate';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..');
const mcpDir = join(repo, 'mcp');
const distDir = join(here, 'dist');
const stageDir = join(distDir, 'stage');
const skillDir = join(repo, 'skills', 'odds-data');
const mcpbCli = join(here, 'node_modules', '@anthropic-ai', 'mcpb', 'dist', 'cli', 'cli.js');
// Fixed timestamp for the Skill ZIP (local-time components, so it does not depend on the machine's time zone).
const FIXED = new Date(2026, 0, 1, 0, 0, 0);

const args = process.argv.slice(2);
const command = args[0] && !args[0].startsWith('--') ? args.shift() : 'build';
const flag = (name) => args.includes(name);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);

function fail(message) {
  console.error(`\nFAIL: ${message}`);
  process.exit(1);
}
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
// `mcpb pack` stamps the current time into the ZIP headers, so the archive's own hash changes on every run. This digest
// covers the file names and contents only, and is identical for identical inputs.
function contentDigest(zipPath) {
  const files = unzipSync(new Uint8Array(readFileSync(zipPath)));
  const hash = createHash('sha256');
  for (const name of Object.keys(files).sort()) hash.update(name).update('\0').update(files[name]).update('\0');
  return hash.digest('hex');
}
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} kB`;
const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
}

function runMcpb(cliArgs, { capture = false } = {}) {
  if (!existsSync(mcpbCli)) fail('@anthropic-ai/mcpb is not installed. Run `npm ci` in mcpb/.');
  return execFileSync(process.execPath, [mcpbCli, ...cliArgs], {
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
    encoding: 'utf8',
    env: { ...process.env, TZ: 'UTC' },
  });
}

// ---- the existing server build: checked, never modified --------------------------------------------------------
function ensureServerBuilt() {
  if (flag('--build-server')) {
    for (const cmd of [['ci'], ['run', 'build']]) execFileSync(npmBin, cmd, { cwd: mcpDir, stdio: 'inherit', shell: process.platform === 'win32' });
  }
  const entry = join(mcpDir, 'dist', 'index.js');
  if (!existsSync(entry)) fail('mcp/dist/index.js is missing. Build the server first (`npm ci && npm run build` in mcp/) or pass --build-server.');
  const newestSource = Math.max(...walk(join(mcpDir, 'src')).map((f) => statSync(f).mtimeMs), statSync(join(mcpDir, 'package.json')).mtimeMs);
  if (statSync(entry).mtimeMs < newestSource) fail('mcp/dist is older than mcp/src. Rebuild the server (`npm run build` in mcp/) or pass --build-server.');
  // The bundle must contain exactly the dependency versions pinned in mcp/package-lock.json.
  const lock = readJson(join(mcpDir, 'package-lock.json')).packages;
  for (const [key, meta] of Object.entries(lock)) {
    if (!key || meta.dev || meta.devOptional || meta.optional) continue;
    const installed = join(mcpDir, key, 'package.json');
    if (!existsSync(installed) || readJson(installed).version !== meta.version) {
      fail(`${key} is not installed at the locked version ${meta.version}. Run \`npm ci\` in mcp/ or pass --build-server.`);
    }
  }
  return entry;
}

// ---- minimal MCP stdio client ----------------------------------------------------------------------------------
function startServer(nodeBin, entry, cwd) {
  const child = spawn(nodeBin, [entry], { cwd, stdio: ['pipe', 'pipe', 'pipe'] });
  const pending = new Map();
  const nonJsonStdout = [];
  let buffer = '';
  let stderr = '';
  let nextId = 0;
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => (stderr += chunk));
  child.stdout.on('data', (chunk) => {
    buffer += chunk;
    let i;
    while ((i = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, i).trim();
      buffer = buffer.slice(i + 1);
      if (!line) continue;
      let message;
      try {
        message = JSON.parse(line);
      } catch {
        nonJsonStdout.push(line);
        continue;
      }
      if (message.id !== undefined && pending.has(message.id)) {
        pending.get(message.id)(message);
        pending.delete(message.id);
      }
    }
  });
  const exited = new Promise((done) => child.on('exit', (code) => done(code)));
  const send = (message) => child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`);
  return {
    nonJsonStdout,
    stderr: () => stderr,
    notify: (method, params) => send({ method, params }),
    request: (method, params) =>
      new Promise((done, reject) => {
        const id = ++nextId;
        const timer = setTimeout(() => reject(new Error(`timeout waiting for ${method}`)), 60_000);
        pending.set(id, (message) => (clearTimeout(timer), done(message)));
        send({ id, method, params });
      }),
    close: async () => {
      child.stdin.end();
      child.kill();
      await exited;
    },
  };
}

async function inspectServer({ nodeBin, entry, cwd, live }) {
  const server = startServer(nodeBin, entry, cwd);
  try {
    const init = await server.request('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'oddsdata-mcpb-build', version: '0' } });
    if (init.error) throw new Error(`initialize failed: ${init.error.message}`);
    server.notify('notifications/initialized');
    const listed = await server.request('tools/list', {});
    if (listed.error) throw new Error(`tools/list failed: ${listed.error.message}`);
    let liveCall = null;
    if (live) {
      const call = await server.request('tools/call', { name: 'get_trending_markets', arguments: { limit: 2 } });
      const text = call.result?.content?.[0]?.text;
      let markets;
      try {
        markets = JSON.parse(text).markets;
      } catch {
        /* reported below */
      }
      liveCall = { ok: !call.error && !call.result?.isError && Array.isArray(markets) && markets.length > 0, markets: markets?.length ?? 0 };
    }
    return { serverInfo: init.result.serverInfo, tools: listed.result.tools, liveCall, nonJsonStdout: server.nonJsonStdout, stderr: server.stderr() };
  } finally {
    await server.close();
  }
}

// ---- bundle ----------------------------------------------------------------------------------------------------
async function bundleServer(entry) {
  const outfile = join(stageDir, 'server', 'index.js');
  const result = await esbuild({
    entryPoints: [entry],
    outfile,
    absWorkingDir: mcpDir,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    legalComments: 'eof',
    metafile: true,
    logLevel: 'warning',
    banner: { js: "import { createRequire as __oddsdataCreateRequire } from 'node:module'; const require = __oddsdataCreateRequire(import.meta.url);" },
  });
  const inputs = Object.keys(result.metafile.inputs);
  const native = inputs.filter((f) => f.endsWith('.node'));
  if (native.length) fail(`native modules cannot be bundled: ${native.join(', ')}`);
  const text = readFileSync(outfile, 'utf8');
  const bare = [...text.matchAll(/^import\s[^'"\n]*?from\s+["']([^"']+)["']/gm)].map((m) => m[1]).filter((s) => !s.startsWith('node:'));
  if (bare.length) fail(`the bundle still imports external packages: ${[...new Set(bare)].join(', ')}`);
  for (const absolute of [repo, repo.replaceAll('\\', '/')]) if (text.includes(absolute)) fail('the bundle embeds an absolute path of this checkout');
  console.log(`bundle: ${inputs.length} modules -> server/index.js (${kb(statSync(outfile).size)}), no native modules, no external imports`);
  return outfile;
}

// ---- Agent Skill check (MCPB has no skills field; the optional ZIP is separate from the extension) --------------
function parseSkillFrontmatter(text) {
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!block) fail('skills/odds-data/SKILL.md has no YAML frontmatter.');
  const fields = {};
  for (const line of block[1].split(/\r?\n/)) {
    const m = /^([A-Za-z_-]+):\s*(.*)$/.exec(line);
    if (!m) continue;
    let value = m[2].trim();
    if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1).replaceAll("''", "'");
    else if (value.startsWith('"') && value.endsWith('"')) value = JSON.parse(value);
    fields[m[1]] = value;
  }
  return fields;
}

function checkSkill(writeZip) {
  const fm = parseSkillFrontmatter(readFileSync(join(skillDir, 'SKILL.md'), 'utf8'));
  const dirName = 'odds-data';
  const problems = [];
  if (fm.name !== dirName) problems.push(`name "${fm.name}" must equal the folder name "${dirName}"`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(fm.name ?? '') || fm.name.length > 64) problems.push('name must be lowercase letters, numbers and single hyphens, up to 64 characters');
  if (/anthropic|claude/i.test(`${fm.name} ${fm.description}`)) problems.push('name/description contain a reserved word');
  if (!fm.description) problems.push('description is missing');
  if (/[<>]/.test(fm.description ?? '')) problems.push('description contains XML-like tags');
  const extra = Object.keys(fm).filter((k) => !['name', 'description'].includes(k));
  if (extra.length) problems.push(`frontmatter has fields beyond name and description: ${extra.join(', ')}`);
  // Limit: 1,024 characters in the Agent Skills specification and in Claude's current Skill docs. One older Help Center
  // article still says 200, so anything above that is reported as a warning (the content is never modified).
  if ((fm.description ?? '').length > 1024) problems.push(`description is ${fm.description.length} characters (limit 1,024)`);
  if (problems.length) fail(`Agent Skill is not valid for Claude: ${problems.join('; ')}`);
  console.log(`skill: name "${fm.name}", description ${fm.description.length} characters (limit 1,024${fm.description.length > 200 ? '; above the 200 an older Help Center page mentions' : ''})`);

  if (!writeZip) return null;
  const entries = {};
  for (const file of walk(skillDir).sort()) {
    entries[`${dirName}/${relative(skillDir, file).split('\\').join('/')}`] = [new Uint8Array(readFileSync(file)), { mtime: FIXED, level: 9 }];
  }
  const out = join(distDir, 'odds-data-skill.zip');
  writeFileSync(out, zipSync(entries));
  return out;
}

// ---- build -----------------------------------------------------------------------------------------------------
async function build() {
  const entry = ensureServerBuilt();
  const version = readJson(join(mcpDir, 'package.json')).version;
  const manifest = readJson(join(here, 'manifest.json'));
  if (manifest.version !== version) fail(`manifest.json version ${manifest.version} must equal the server version ${version} (mcp/package.json).`);
  for (const forbidden of ['skills', 'user_config']) if (forbidden in manifest) fail(`manifest.json must not declare "${forbidden}".`);
  if (manifest.server?.mcp_config?.env) fail('manifest.json must not pass environment variables to the server.');

  rmSync(distDir, { recursive: true, force: true });
  mkdirSync(join(stageDir, 'server'), { recursive: true });
  const bundlePath = await bundleServer(entry);

  // The extension's tool metadata comes from the bundled server itself, not from a hand-written list.
  const live = !flag('--offline');
  const info = await inspectServer({ nodeBin: process.execPath, entry: bundlePath, cwd: tmpdir(), live });
  const tools = info.tools.map(({ name, description }) => ({ name, description }));
  if (!info.tools.every((t) => t.annotations?.readOnlyHint === true)) fail('every tool must be annotated read-only.');
  if (info.nonJsonStdout.length) fail(`the server wrote non-protocol output to stdout: ${info.nonJsonStdout[0]}`);
  if (live && !info.liveCall?.ok) fail('the live read-only call (get_trending_markets) did not return markets.');
  console.log(`server: ${info.serverInfo.name} ${info.serverInfo.version}, ${tools.length} read-only tools${live ? `, live call OK (${info.liveCall.markets} markets)` : ''}`);
  if (JSON.stringify(manifest.tools) !== JSON.stringify(tools)) {
    if (!flag('--update-manifest')) fail('manifest.json "tools" differs from the server tools/list. Review and run again with --update-manifest.');
    manifest.tools = tools;
    writeFileSync(join(here, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    console.log('manifest.json: tools updated from the live server');
  }

  cpSync(join(here, 'manifest.json'), join(stageDir, 'manifest.json'));
  cpSync(join(here, 'icon.png'), join(stageDir, 'icon.png'));
  cpSync(join(repo, 'LICENSE'), join(stageDir, 'LICENSE'));

  runMcpb(['validate', join(stageDir, 'manifest.json')]);
  const mcpbFile = join(distDir, `oddsdata-mcp-${version}.mcpb`);
  runMcpb(['pack', stageDir, mcpbFile]);
  console.log(runMcpb(['info', mcpbFile], { capture: true }).trim());
  const skillZip = checkSkill(flag('--skill-zip'));

  const sums = [mcpbFile, skillZip].filter(Boolean).map((f) => `${sha256(f)}  ${f.slice(distDir.length + 1)}`);
  console.log(`\nbuilt (not uploaded):\n  ${sums.join('\n  ')}`);
  console.log(`  contents digest of the .mcpb (stable across rebuilds): ${contentDigest(mcpbFile)}`);
}

// ---- test: unpack the .mcpb into a path with spaces and exercise it independently of this repository ----------
async function test() {
  const file = option('--file') ?? (existsSync(distDir) ? readdirSync(distDir).filter((f) => f.endsWith('.mcpb')).map((f) => join(distDir, f))[0] : undefined);
  if (!file || !existsSync(file)) fail('no .mcpb found. Run `node build.mjs` first or pass --file.');
  const nodeBin = option('--node') ?? process.execPath;
  const nodeVersion = execFileSync(nodeBin, ['-v'], { encoding: 'utf8' }).trim();
  const root = mkdtempSync(join(tmpdir(), 'Odds Data mcpb test '));
  const extracted = join(root, 'Odds Data Extension');
  try {
    runMcpb(['unpack', file, extracted], { capture: true });
    const manifest = readJson(join(extracted, 'manifest.json'));
    const entry = manifest.server.mcp_config.args[0].replace('${__dirname}', extracted);
    const checks = [];
    const check = (name, ok, detail = '') => checks.push({ name, ok, detail });
    check('no node_modules in the package', !existsSync(join(extracted, 'node_modules')));
    check('package files', ['manifest.json', 'icon.png', 'LICENSE', 'server/index.js'].every((f) => existsSync(join(extracted, f))));
    const info = await inspectServer({ nodeBin, entry, cwd: root, live: !flag('--offline') });
    const names = info.tools.map((t) => t.name);
    check('MCP handshake', info.serverInfo?.name === 'oddsdata', `${info.serverInfo?.name} ${info.serverInfo?.version}`);
    check(`tools/list matches manifest (${names.length})`, JSON.stringify(info.tools.map(({ name, description }) => ({ name, description }))) === JSON.stringify(manifest.tools));
    check('every tool read-only', info.tools.every((t) => t.annotations?.readOnlyHint === true));
    check('stdout carries only protocol messages', info.nonJsonStdout.length === 0);
    check('diagnostics on stderr', /running on stdio/.test(info.stderr));
    if (!flag('--offline')) check('live read-only call', info.liveCall?.ok === true, `${info.liveCall?.markets} markets`);
    console.log(`node ${nodeVersion} | ${extracted}`);
    for (const c of checks) console.log(`  ${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.detail ? `  (${c.detail})` : ''}`);
    if (checks.some((c) => !c.ok)) fail(`tests failed on node ${nodeVersion}`);
    console.log('  ALL CHECKS PASSED');
  } finally {
    if (!flag('--keep')) rmSync(root, { recursive: true, force: true });
  }
}

await (command === 'test' ? test() : command === 'build' ? build() : fail(`unknown command "${command}"`));
