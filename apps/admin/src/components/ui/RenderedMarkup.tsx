import DOMPurify from 'dompurify';
import { useEffect, useRef } from 'react';

export function RenderedMarkup({ html, testId }: { html: string; testId?: string | undefined }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    container.current?.replaceChildren(DOMPurify.sanitize(html, { RETURN_DOM_FRAGMENT: true }));
  }, [html]);

  return <div ref={container} data-testid={testId} className="rendered" />;
}
