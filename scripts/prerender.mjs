// Build step: turn the home page into a finished static page in dist/index.html. No React runs in the browser on `/`:
// the markup is rendered here, the stylesheet is inlined, and the one piece of behavior (the Copy button, see
// src/home-enhance.ts) is inlined as a tiny classic script.
//
//   vite build                                           -> dist/index.html (empty root, no script), dist/app.html (React shell),
//                                                           dist/404.html (copy of app.html), dist/assets/*
//   vite build --ssr src/entry-server.tsx --outDir dist-ssr
//   node scripts/prerender.mjs                           -> this file
//
// dist/app.html and dist/404.html keep loading the React bundle: the docs routes and unknown paths are rendered on
// the client (see vite.config.ts, vercel.json and public/_redirects).
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { transformWithEsbuild } from 'vite';

const root = resolve(import.meta.dirname, '..');
const dist = resolve(root, 'dist');
const ssrDir = resolve(root, 'dist-ssr');
const EMPTY_ROOT = '<div id="root"></div>';

function fail(message) {
  console.error(`prerender: ${message}`);
  process.exit(1);
}

const shellPath = resolve(dist, 'index.html');
const appShellPath = resolve(dist, 'app.html');
if (!existsSync(shellPath) || !existsSync(appShellPath)) fail('dist/index.html or dist/app.html is missing. Run `vite build` first.');

// index.html and app.html must carry the same head and body: app.html is index.html plus the React entry script. A
// difference would make the docs pages start from different metadata than the home page.
const withoutEntry = (file) => readFileSync(resolve(root, file), 'utf8').replace(/ *<script type="module" src="\/src\/main\.tsx"><\/script>\r?\n/, '');
if (withoutEntry('index.html') !== withoutEntry('app.html')) fail('index.html and app.html differ by more than the React entry script. Keep them in sync.');
if (readFileSync(resolve(root, 'index.html'), 'utf8').includes('<script')) fail('index.html (the home page) must not contain a script: it is static HTML.');

const shell = readFileSync(shellPath, 'utf8');
const appShell = readFileSync(appShellPath, 'utf8');
if (shell.split(EMPTY_ROOT).length !== 2) fail(`dist/index.html must contain ${EMPTY_ROOT} exactly once.`);
if (/<script|modulepreload/.test(shell)) fail('dist/index.html must not reference any script: the home page is static HTML.');
if (!/<script type="module"[^>]*src="\/assets\/[^"]+\.js"/.test(appShell)) fail('dist/app.html must load the React bundle.');
if (appShell.includes('data-launchpoly') || !appShell.includes(EMPTY_ROOT)) fail('dist/app.html must be the empty-root app shell.');

const { renderHome } = await import(pathToFileURL(resolve(ssrDir, 'entry-server.js')).href);
let html = renderHome();

// React 19 prepends a <link rel="preload" as="image"> hint for the badge image to the rendered string. It is a resource
// hint for <head>, not page content, so it is dropped here.
html = html.replace(/^(?:<link rel="preload" as="image"[^>]*\/>)+/, '');

// React escapes "&" in attribute values as "&amp;". Browsers read both forms identically, but write the LaunchPoly
// badge image URL exactly as LaunchPoly publishes it so a plain-text scan of the HTML finds the same string.
const BADGE_ID = 'beOZT68HVlw57o7FdVke04DwK4u4BLkw';
const BADGE_SRC = `https://launchpoly.com/api/badges/claim/${BADGE_ID}.svg?theme=dark&size=small`;
html = html.replaceAll(BADGE_SRC.replace('&', '&amp;'), BADGE_SRC);

// The build fails rather than shipping a page without the badge, or with it duplicated or in the wrong place.
const count = (needle) => html.split(needle).length - 1;
if (count(`data-launchpoly="${BADGE_ID}"`) !== 1) fail('the LaunchPoly badge must appear exactly once in the home page HTML.');
if (count(`href="https://launchpoly.com/?ref=${BADGE_ID}"`) !== 1) fail('the LaunchPoly badge link is missing or duplicated.');
if (count(`src="${BADGE_SRC}"`) !== 1) fail('the LaunchPoly badge image URL is missing or was rewritten.');
const at = (needle) => html.indexOf(needle);
if (!(at('Made with') >= 0 && at('Made with') < at('data-launchpoly') && at('data-launchpoly') < at('All rights reserved'))) {
  fail('the LaunchPoly badge is not between the footer links row and the copyright line.');
}
if (!html.includes('<footer') || /<(html|head|body)[\s>]/.test(html) || html.includes('<link') || html.includes('<script')) fail('unexpected markup in the rendered home page.');
// The behavior script finds the Copy button through these attributes.
for (const hook of ['data-copy-button', 'data-copy-text="npx -y oddsdata-mcp"', 'data-copy-label', 'data-copy-status']) {
  if (count(hook) !== 1) fail(`the home page must contain ${hook} exactly once.`);
}

// Inline the stylesheet into the home page so the first paint needs one request (the HTML). The CSS file stays in dist/
// for dist/app.html, which the docs routes use. The stylesheet is the one Vite built for the React shell.
const cssLink = appShell.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/);
if (!cssLink) fail('the stylesheet link was not found in dist/app.html.');
const css = readFileSync(resolve(dist, cssLink[1].slice(1)), 'utf8');
if (css.includes('</style')) fail('the stylesheet cannot be inlined: it contains "</style".');

// Inline the Copy button behavior as a classic script, compiled from src/home-enhance.ts.
const enhance = await transformWithEsbuild(readFileSync(resolve(root, 'src/home-enhance.ts'), 'utf8'), 'home-enhance.ts', {
  loader: 'ts',
  minify: true,
  format: 'iife',
  target: 'es2019',
});
const script = enhance.code.trim();
if (script.includes('</script')) fail('the home page script cannot be inlined: it contains "</script".');

// The shell is Vite's output for index.html: head, `<div id="root"></div>` and nothing that loads script.
const headEnd = shell.indexOf('</head>');
const bodyEnd = shell.lastIndexOf('</body>');
if (headEnd < 0 || bodyEnd < 0) fail('dist/index.html is missing </head> or </body>.');
let page = `${shell.slice(0, headEnd)}<style>${css}</style>\n  ${shell.slice(headEnd, bodyEnd)}`.replace(EMPTY_ROOT, () => `<div id="root">${html}</div>`);
page += `<script>${script}</script>\n  ${shell.slice(bodyEnd)}`;

// Final guarantees for `/`: static markup, one inline classic script, no module script, no React bundle.
if (/type="module"|modulepreload|\/assets\/[^"' ]+\.js|hydrat/i.test(page)) fail('the finished home page must not load or reference the React bundle.');
if (page.split('<script').length !== 2) fail('the finished home page must contain exactly one script.');
if (page.split('<style>').length !== 2) fail('the finished home page must contain exactly one inline stylesheet.');
if (/rel="stylesheet"/.test(page)) fail('the finished home page must not link an external stylesheet.');

writeFileSync(shellPath, page);
rmSync(ssrDir, { recursive: true, force: true });
console.log(`prerender: dist/index.html is static (${html.length} bytes of markup, ${css.length} bytes of CSS and ${script.length} bytes of script inlined).`);
