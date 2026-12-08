import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join, resolve } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin, type ResolvedConfig } from 'vite';
import { resolveRoute } from './src/routes';

const root = fileURLToPath(new URL('.', import.meta.url));

/** A browser navigation to a page (not an asset, HMR or API request). */
function isPageRequest(req: IncomingMessage): boolean {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  const path = (req.url ?? '/').split('?')[0] ?? '/';
  if (path.includes('.') || path.startsWith('/@') || path.startsWith('/node_modules/')) return false;
  return (req.headers.accept ?? '').includes('text/html');
}

function sendHtml(res: ServerResponse, status: number, html: string): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(html);
}

/**
 * Two HTML entries, one per kind of page:
 * - index.html is the home page: static HTML with no React and no module script. scripts/prerender.mjs fills its root with
 *   the home page markup, inlines the stylesheet and the Copy button script (src/home-enhance.ts).
 * - app.html is the React app shell for the documentation pages and the not-found page.
 * Unknown paths get the app shell with HTTP 404, so the site never answers a missing page with 200.
 * - dev server: renders the home page on request (same markup as the build) and serves app.html for every other route.
 * - preview server: serves dist/app.html for the docs routes and dist/404.html for unknown paths.
 * - build: emits dist/index.html, dist/app.html and dist/404.html (a copy of app.html). public/_redirects (Netlify) and
 *   vercel.json (Vercel) send only the known docs routes to app.html and everything else to 404.html.
 */
function notFoundStatus(): Plugin {
  let config: ResolvedConfig;

  return {
    name: 'odds-data-404',
    configResolved(resolved) {
      config = resolved;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!isPageRequest(req)) return next();
        const url = req.url ?? '/';
        const route = resolveRoute(url.split('?')[0] ?? '/');
        try {
          if (route === 'home') {
            const { renderHome } = (await server.ssrLoadModule('/src/entry-server.tsx')) as { renderHome: () => string };
            const markup = renderHome().replace(/^(?:<link rel="preload" as="image"[^>]*\/>)+/, '');
            const page = readFileSync(resolve(root, 'index.html'), 'utf8')
              .replace('<div id="root"></div>', () => `<div id="root">${markup}</div>`)
              .replace('</body>', () => `<script type="module">import '/src/index.css'; import '/src/home-enhance.ts';</script>\n  </body>`);
            return sendHtml(res, 200, await server.transformIndexHtml(url, page));
          }
          const html = await server.transformIndexHtml(url, readFileSync(resolve(root, 'app.html'), 'utf8'));
          sendHtml(res, route === 'not-found' ? 404 : 200, html);
        } catch (error) {
          server.ssrFixStacktrace(error as Error);
          next(error);
        }
      });
    },
    // The home page is rendered on the server, so editing its components cannot be hot-swapped in the browser.
    handleHotUpdate({ file, server }) {
      if (/[\\/]src[\\/](pages|components|config)[\\/]|[\\/]src[\\/]home-enhance\.ts$/.test(file)) {
        server.ws.send({ type: 'full-reload' });
        return [];
      }
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const out = join(root, config.build.outDir);
        if (!isPageRequest(req)) return next();
        const route = resolveRoute((req.url ?? '/').split('?')[0] ?? '/');
        // Docs pages start from the empty-root app shell, never from the home page's static HTML in index.html.
        const shell = join(out, 'app.html');
        if ((route === 'docs' || route === 'mcp-docs') && existsSync(shell)) return sendHtml(res, 200, readFileSync(shell, 'utf8'));
        const page = join(out, '404.html');
        if (route !== 'not-found' || !existsSync(page)) return next();
        sendHtml(res, 404, readFileSync(page, 'utf8'));
      });
    },
    closeBundle() {
      if (config.command !== 'build' || config.build.ssr) return;
      const out = join(root, config.build.outDir);
      if (!existsSync(join(out, 'app.html'))) return;
      copyFileSync(join(out, 'app.html'), join(out, '404.html'));
    },
  };
}

// `base: '/'` keeps asset paths root-relative, so the same build works on a
// temporary host URL (e.g. https://project.vercel.app) and on oddsdata.app.
export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss(), notFoundStatus()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    rollupOptions: {
      input: { index: resolve(root, 'index.html'), app: resolve(root, 'app.html') },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    allowedHosts: true,
  },
  css: {
    postcss: {
      plugins: [],
    },
  },
});
