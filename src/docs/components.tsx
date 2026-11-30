import { ArrowUpRight, Link2 } from 'lucide-react';
import type { ReactNode } from 'react';

export { CodeBlock } from '@/docs/CodeBlock';

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div style={{ marginBottom: 36 }}>
      <div className="adoc-eyebrow">{eyebrow}</div>
      <h1 className="adoc-h1">{title}</h1>
      {children}
    </div>
  );
}

function Anchor({ id }: { id: string }) {
  return (
    <a className="adoc-anchor" href={`#${id}`} aria-label="Link to this section">
      <Link2 size={14} aria-hidden="true" />
    </a>
  );
}

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="adoc-section">
      <h2 className="adoc-h2">
        {title}
        <Anchor id={id} />
      </h2>
      {children}
    </section>
  );
}

export function Sub({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <div id={id} className="adoc-sub">
      <h3 className="adoc-h3">
        {title}
        <Anchor id={id} />
      </h3>
      {children}
    </div>
  );
}

export function H4({ children }: { children: ReactNode }) {
  return <h4 className="adoc-h4">{children}</h4>;
}

export const P = ({ children }: { children: ReactNode }) => <p className="adoc-p">{children}</p>;
export const C = ({ children }: { children: ReactNode }) => <code className="adoc-icode">{children}</code>;
export const B = ({ children }: { children: ReactNode }) => <strong className="adoc-strong">{children}</strong>;

export function List({ children, ordered = false }: { children: ReactNode; ordered?: boolean }) {
  const Tag = ordered ? 'ol' : 'ul';
  return <Tag className={`adoc-list${ordered ? ' is-ordered' : ''}`}>{children}</Tag>;
}

export function A({ href, children, external = false }: { href: string; children: ReactNode; external?: boolean }) {
  return (
    <a className="adoc-link" href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  );
}

export function KV({ rows }: { rows: Array<[string, ReactNode]> }) {
  return (
    <dl className="adoc-kv">
      {rows.map(([k, v]) => (
        <div className="adoc-kv-row" key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** `mono` lists column indexes set in the monospace face; `nowrap` lists columns that never wrap. */
export function Table({
  columns,
  rows,
  mono = [],
  nowrap = [],
}: {
  columns: string[];
  rows: ReactNode[][];
  mono?: number[];
  nowrap?: number[];
}) {
  return (
    <div className="adoc-scroll">
      <table className="adoc-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j} className={[mono.includes(j) && 'is-mono', nowrap.includes(j) && 'is-nowrap'].filter(Boolean).join(' ') || undefined}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Callout({ title, tone = 'info', children }: { title?: string; tone?: 'info' | 'warn'; children: ReactNode }) {
  return (
    <div className={`adoc-callout${tone === 'warn' ? ' is-warn' : ''}`}>
      {title && <div className="adoc-callout-title">{title}</div>}
      <p className="adoc-p">{children}</p>
    </div>
  );
}

export function ExternalMark() {
  return <ArrowUpRight size={12} aria-hidden="true" />;
}
