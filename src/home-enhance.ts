/**
 * The only JavaScript the home page runs: the Copy button on the install command. The home page is static HTML (see
 * scripts/prerender.mjs, which inlines this file), so there is no framework and no hydration. The markup carries the
 * state: `data-copied="true"` on the button switches its colors and icon in CSS, and the label, aria-label and the
 * live region are updated here.
 */
const RESET_MS = 2000;

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for contexts where the async clipboard API is blocked (e.g. iframes).
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    el.remove();
    return ok;
  }
}

const button = document.querySelector<HTMLButtonElement>('[data-copy-button]');
if (button) {
  const label = button.querySelector<HTMLElement>('[data-copy-label]');
  const status = document.querySelector<HTMLElement>('[data-copy-status]');
  let timer: ReturnType<typeof setTimeout> | undefined;

  const setCopied = (copied: boolean) => {
    if (copied) button.dataset.copied = 'true';
    else delete button.dataset.copied;
    button.setAttribute('aria-label', copied ? 'Command copied' : 'Copy installation command');
    if (label) label.textContent = copied ? 'Copied' : 'Copy';
    if (status) status.textContent = copied ? 'Installation command copied to clipboard' : '';
  };

  button.addEventListener('click', async () => {
    if (!(await writeClipboard(button.dataset.copyText ?? ''))) return;
    setCopied(true);
    clearTimeout(timer);
    timer = setTimeout(() => setCopied(false), RESET_MS);
  });
}

export {};
