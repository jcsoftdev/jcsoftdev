import { useEffect, useRef, useState } from 'react';
import { Button, buttonClass } from './Button.js';

interface ConfirmDeleteProps {
  name: string;
  pending: boolean;
  onConfirm: () => void;
}

export function ConfirmDelete({ name, pending, onConfirm }: ConfirmDeleteProps) {
  const [asking, setAsking] = useState(false);
  const cancel = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (asking) cancel.current?.focus();
  }, [asking]);

  if (!asking) {
    return (
      <Button
        variant="quiet"
        size="sm"
        aria-label={`Delete ${name}`}
        disabled={pending}
        onClick={() => setAsking(true)}
      >
        Delete
      </Button>
    );
  }

  return (
    <fieldset
      className="inline-flex items-center gap-2"
      onKeyDown={(event) => {
        if (event.key === 'Escape') setAsking(false);
      }}
    >
      <legend className="sr-only">Delete {name} permanently?</legend>
      <button
        ref={cancel}
        type="button"
        className={buttonClass('secondary', 'sm')}
        onClick={() => setAsking(false)}
      >
        Keep
      </button>
      <Button
        variant="danger"
        size="sm"
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        Delete forever
      </Button>
    </fieldset>
  );
}
