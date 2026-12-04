import { renderToString } from 'react-dom/server';
import { StrictMode } from 'react';
import App from './App';

/** The home page as static HTML: the same tree main.tsx hydrates in the browser. Used by scripts/prerender.mjs at build time. */
export function renderHome(): string {
  return renderToString(
    <StrictMode>
      <App pathname="/" />
    </StrictMode>,
  );
}
