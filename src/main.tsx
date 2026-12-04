import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Entry of the React app shell (app.html): the documentation pages and the not-found page. The home page is static
// HTML with no React (see index.html, scripts/prerender.mjs and src/home-enhance.ts).
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
