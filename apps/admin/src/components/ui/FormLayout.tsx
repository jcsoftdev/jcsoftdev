import type { ReactNode } from 'react';
import { Alert } from './Alert.js';
import { Button } from './Button.js';

interface FormLayoutProps {
  onSubmit: () => void;
  main: ReactNode;
  aside: ReactNode;
  pending: boolean;
  error: Error | null;
}

export function FormLayout({ onSubmit, main, aside, pending, error }: FormLayoutProps) {
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onSubmit();
      }}
    >
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="flex min-w-0 flex-col gap-6">{main}</div>
        <div className="flex min-w-0 flex-col gap-6">{aside}</div>
      </div>
      <div className="sticky bottom-[var(--tab-bar)] z-10 mt-8 flex flex-wrap items-center gap-3 border-t border-line bg-canvas py-3 md:py-4">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : 'Save'}
        </Button>
        {error && <Alert>{error.message}</Alert>}
      </div>
    </form>
  );
}
