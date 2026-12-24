import { Button } from '@jcsoftdev/ui/atoms/button';
import { Banner } from '@jcsoftdev/ui/containers/banner';
import type { ReactNode } from 'react';

interface AuthMessageProps {
  title: string;
  description: string;
  children: ReactNode;
}

export function AuthMessage({ title, description, children }: AuthMessageProps) {
  return (
    <div className="mx-auto grid w-full max-w-110 gap-5">
      <div className="grid gap-1.5">
        <h1 className="m-0 font-extrabold text-4xl tracking-tight text-balance">{title}</h1>
        <p className="m-0 text-control font-normal text-ink-3 text-pretty wrap-anywhere">
          {description}
        </p>
      </div>
      {children}
    </div>
  );
}

interface AuthFormProps extends AuthMessageProps {
  onSubmit: () => void;
  submitLabel: string;
  pendingLabel: string;
  pending: boolean;
  error: Error | null;
}

export function AuthForm(props: AuthFormProps) {
  const { title, description, onSubmit, submitLabel, pendingLabel, pending, error, children } =
    props;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onSubmit();
      }}
    >
      <AuthMessage title={title} description={description}>
        {error && <Banner tone="danger">{error.message}</Banner>}
        {children}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          block
          loading={pending}
          loadingLabel={pendingLabel}
        >
          {submitLabel}
        </Button>
      </AuthMessage>
    </form>
  );
}
