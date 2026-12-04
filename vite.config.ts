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

function sendNotFound(res: ServerResponse, html: string): void {
  res.statusCode = 404;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(html);
}

/**
 * Unknown paths get the app shell with HTTP 404, so the site never answers a missing page with 200.
 * - dev and preview servers: handled here.
 * - build: emits dist/404.html and dist/app.html, both copies of the empty-root app shell. scripts/prerender.mjs then
 *   fills dist/index.html with the home page's static HTML. public/_redirects (Netlify) and vercel.json (Vercel)
 *   send only the known docs routes to app.html and everything else to 404.html.
 */
function notFoundStatus(): Plugin {
  let config: ResolvedConfig;
  const isUnknown = (req: IncomingMessage) => resolveRoute((req.url ?? '/').split('?')[0] ?? '/') === 'not-found';

  return {
    name: 'odds-data-404',
    configResolved(resolved) {
      config = resolved;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!isPageRequest(req) || !isUnknown(req)) return next();
        const html = await server.transformIndexHtml(req.url ?? '/', readFileSync(resolve(root, 'index.html'), 'utf8'));
        sendNotFound(res, html);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const out = join(root, config.build.outDir);
        if (!isPageRequest(req)) return next();
        const route = resolveRoute((req.url ?? '/').split('?')[0] ?? '/');
        // Docs pages start from the empty-root shell, never from the home page's static HTML in index.html.
        const shell = join(out, 'app.html');
        if ((route === 'docs' || route === 'mcp-docs') && existsSync(shell)) {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(readFileSync(shell, 'utf8'));
          return;
        }
        const page = join(out, '404.html');
        if (route !== 'not-found' || !existsSync(page)) return next();
        sendNotFound(res, readFileSync(page, 'utf8'));
      });
    },
    closeBundle() {
      if (config.command !== 'build' || config.build.ssr) return;
      const out = join(root, config.build.outDir);
      if (!existsSync(join(out, 'index.html'))) return;
      copyFileSync(join(out, 'index.html'), join(out, '404.html'));
      copyFileSync(join(out, 'index.html'), join(out, 'app.html'));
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
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    allowedHosts: true,
  },
});
