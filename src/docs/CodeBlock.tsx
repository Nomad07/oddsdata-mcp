import { Check, Copy } from 'lucide-react';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';

export type CodeLang = 'json' | 'bash' | 'text';

const PATTERNS: Record<Exclude<CodeLang, 'text'>, RegExp> = {
  // 1 string, 2 colon (=> key), 3 literal, 4 number
  json: /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?)/g,
  // 1 comment, 2 string, 3 flag, 4 command at line start
  bash: /(#.*$)|("(?:\\.|[^"\\])*"|'[^']*')|(\s--?[A-Za-z][\w-]*)|(^\s*\$?\s*[A-Za-z][\w.-]*)/gm,
};

/** `<package-name>` placeholders are always highlighted so they cannot be mistaken for a real value. */
const PLACEHOLDER = /(<[a-z][a-z-]*>|\/absolute\/path\/to)/g;

function withPlaceholders(text: string, keyBase: string): ReactNode[] {
  const parts = text.split(PLACEHOLDER);
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <span key={`${keyBase}-${i}`} className="tok-placeholder">
        {part}
      </span>
    ) : (
      <Fragment key={`${keyBase}-${i}`}>{part}</Fragment>
    ),
  );
}

function highlight(code: string, lang: CodeLang): ReactNode[] {
  if (lang === 'text') return withPlaceholders(code, 't');
  const re = new RegExp(PATTERNS[lang].source, PATTERNS[lang].flags);
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  let m: RegExpExecArray | null;

  const push = (text: string, cls?: string) => {
    if (!text) return;
    out.push(
      cls ? (
        <span key={key++} className={cls}>
          {withPlaceholders(text, String(key))}
        </span>
      ) : (
        <Fragment key={key++}>{withPlaceholders(text, String(key))}</Fragment>
      ),
    );
  };

  while ((m = re.exec(code)) !== null) {
    if (m.index > last) push(code.slice(last, m.index));
    const text = m[0];
    if (lang === 'json') {
      if (m[1] !== undefined) {
        if (m[2] !== undefined) {
          push(m[1], 'tok-key');
          push(m[2], 'tok-punct');
        } else {
          push(m[1], 'tok-str');
        }
      } else if (m[3] !== undefined) push(text, 'tok-lit');
      else push(text, 'tok-num');
    } else if (m[1] !== undefined) push(text, 'tok-comment');
    else if (m[2] !== undefined) push(text, 'tok-str');
    else if (m[3] !== undefined) push(text, 'tok-flag');
    else if (m.index === 0) push(text, 'tok-cmd');
    else push(text);
    last = m.index + text.length;
    if (text.length === 0) re.lastIndex++;
  }
  if (last < code.length) push(code.slice(last));
  return out;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    el.remove();
    return ok;
  }
}

function CopyButton({ value }: { value: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onClick = async () => {
    setState((await copyText(value)) ? 'copied' : 'failed');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 1800);
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`adoc-copy${state === 'copied' ? ' is-copied' : state === 'failed' ? ' is-failed' : ''}`}
      aria-label={state === 'copied' ? 'Code copied' : 'Copy code'}
    >
      {state === 'copied' ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
      <span aria-live="polite">{state === 'copied' ? 'Copied' : state === 'failed' ? 'Copy failed' : 'Copy'}</span>
    </button>
  );
}

interface CodeBlockProps {
  code: string;
  lang?: CodeLang;
  title?: string;
  maxHeight?: number;
}

export function CodeBlock({ code, lang = 'text', title, maxHeight }: CodeBlockProps) {
  const value = code.replace(/^\n+|\s+$/g, '');
  return (
    <div className="adoc-codeblock">
      <div className="adoc-codehead">
        <span className="adoc-codetitle">{title ?? lang}</span>
        <CopyButton value={value} />
      </div>
      <pre className="adoc-code" tabIndex={0} style={maxHeight ? { maxHeight } : undefined}>
        <code>{highlight(value, lang)}</code>
      </pre>
    </div>
  );
}
