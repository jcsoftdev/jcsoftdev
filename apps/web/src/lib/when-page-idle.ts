const IDLE_TIMEOUT_MS = 1500;

function requestIdle(callback: () => void): () => void {
  if (typeof window.requestIdleCallback !== 'function') {
    const timer = window.setTimeout(callback, 0);
    return () => window.clearTimeout(timer);
  }
  const handle = window.requestIdleCallback(callback, { timeout: IDLE_TIMEOUT_MS });
  return () => window.cancelIdleCallback(handle);
}

export function whenPageIdle(callback: () => void): () => void {
  if (document.readyState === 'complete') return requestIdle(callback);

  let cancelIdle = () => {};
  const onLoad = () => {
    cancelIdle = requestIdle(callback);
  };
  window.addEventListener('load', onLoad, { once: true });
  return () => {
    window.removeEventListener('load', onLoad);
    cancelIdle();
  };
}
