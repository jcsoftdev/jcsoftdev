import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bindCopyButtons } from './copy-button.js';

const writeText = vi.fn();

function mountButton(): HTMLButtonElement {
  document.body.innerHTML =
    '<button data-copy="hello@example.com"><span data-copy-label>Copy address</span></button>';
  bindCopyButtons(document);
  return document.querySelector('button') as HTMLButtonElement;
}

describe('bindCopyButtons', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    writeText.mockReset().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('copies the value, confirms it and restores the label', async () => {
    const button = mountButton();
    button.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledWith('hello@example.com');
    expect(button).toHaveTextContent('Copied');

    await vi.advanceTimersByTimeAsync(2000);
    expect(button).toHaveTextContent('Copy address');
  });

  it('says so when the clipboard refuses', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    const button = mountButton();
    button.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(button).toHaveTextContent('Copy failed');
  });

  it('copies once per click after a client-side navigation binds again', async () => {
    const button = mountButton();
    bindCopyButtons(document);
    button.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledTimes(1);
  });
});
