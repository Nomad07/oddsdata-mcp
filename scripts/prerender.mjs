// Build step: turn the home page into static HTML inside dist/index.html, so its content (including the footer)
// is in the initial HTML response. The browser then hydrates it in place (src/main.tsx): no second copy, no flash.
//
//   vite build                                           -> dist/ (client bundle, shell with an empty root)
//   vite build --ssr src/entry-server.tsx --outDir dist-ssr
//   node scripts/prerender.mjs                           -> this file
//
// dist/app.html and dist/404.html keep the empty-root shell: the docs routes and unknown paths must not
// start from the home page's markup (see vite.config.ts, vercel.json and public/_redirects).
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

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

const shell = readFileSync(shellPath, 'utf8');
if (shell.split(EMPTY_ROOT).length !== 2) fail(`dist/index.html must contain ${EMPTY_ROOT} exactly once.`);

const { renderHome } = await import(pathToFileURL(resolve(ssrDir, 'entry-server.js')).href);
let html = renderHome();

// React 19 prepends a <link rel="preload" as="image"> hint for the badge image to the rendered string. It is a resource
// hint for <head>, not page content, so it is dropped here: the root must hold exactly the markup the browser hydrates.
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
if (!html.includes('<footer') || /<(html|head|body)[\s>]/.test(html) || html.includes('<link')) fail('unexpected markup in the rendered home page.');

writeFileSync(shellPath, shell.replace(EMPTY_ROOT, `<div id="root">${html}</div>`));
rmSync(ssrDir, { recursive: true, force: true });
console.log(`prerender: dist/index.html now contains the home page (${html.length} bytes of HTML).`);
