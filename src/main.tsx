import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App';
import './index.css';

const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

// The home page is delivered as static HTML (see scripts/prerender.mjs), so its markup is hydrated in place.
// Every other page, and the dev server, starts from an empty root and renders on the client.
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
