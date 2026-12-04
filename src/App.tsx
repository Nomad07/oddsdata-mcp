import { useEffect } from 'react';
import { Layout } from '@/components/Layout';
import { SITE } from '@/config/site';
import { GeneralDocs } from '@/docs/GeneralDocs';
import { McpDocs } from '@/docs/McpDocs';
import { Home } from '@/pages/Home';
import { NotFound } from '@/pages/NotFound';
import { resolveRoute } from '@/routes';
import { applyCanonical } from '@/seo';

/** `pathname` is only passed when the home page is rendered to static HTML at build time; in the browser it is the current URL. */
export default function App({ pathname = window.location.pathname }: { pathname?: string }) {
  const route = resolveRoute(pathname);
  useEffect(() => applyCanonical(route), [route]);

  if (route === 'docs') return <GeneralDocs />;
  if (route === 'mcp-docs') return <McpDocs />;

  return (
    <Layout subtitle={SITE.tagline}>{route === 'home' ? <Home /> : <NotFound />}</Layout>
  );
}
