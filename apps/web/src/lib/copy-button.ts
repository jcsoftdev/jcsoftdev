const CONFIRMATION_MS = 2000;
const COPIED_LABEL = 'Copied';
const FAILED_LABEL = 'Copy failed';

async function tryCopy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function bindCopyButton(button: HTMLButtonElement) {
  const label = button.querySelector<HTMLElement>('[data-copy-label]');
  if (!label) return;
  const idleLabel = label.textContent;
  let restoreTimer: number | undefined;

  button.addEventListener('click', async () => {
    const copied = await tryCopy(button.dataset.copy ?? '');
    label.textContent = copied ? COPIED_LABEL : FAILED_LABEL;
    window.clearTimeout(restoreTimer);
    restoreTimer = window.setTimeout(() => {
      label.textContent = idleLabel;
    }, CONFIRMATION_MS);
  });
}

export function bindCopyButtons(root: ParentNode) {
  for (const button of root.querySelectorAll<HTMLButtonElement>('button[data-copy]')) {
    if (button.dataset.bound === 'true') continue;
    button.dataset.bound = 'true';
    bindCopyButton(button);
  }
}
