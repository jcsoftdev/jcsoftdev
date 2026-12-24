import { useCallback, useEffect, useRef, useState } from 'react';

type RenderSource = (source: string) => Promise<string | null>;

export function useLivePreview(initialSource: string, render: RenderSource, delayMs: number) {
  const [html, setHtml] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const firstSource = useRef(initialSource);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latestRun = useRef(0);

  const compile = useCallback(
    async (source: string) => {
      latestRun.current += 1;
      const run = latestRun.current;
      if (!source.trim()) {
        setHtml(null);
        setPending(false);
        return;
      }
      setPending(true);
      const rendered = await render(source).catch(() => null);
      if (run !== latestRun.current) return;
      setHtml(rendered);
      setPending(false);
    },
    [render]
  );

  const schedule = useCallback(
    (source: string) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => compile(source), delayMs);
    },
    [compile, delayMs]
  );

  useEffect(() => {
    compile(firstSource.current);
    return () => clearTimeout(timer.current);
  }, [compile]);

  return { html, pending, schedule };
}
