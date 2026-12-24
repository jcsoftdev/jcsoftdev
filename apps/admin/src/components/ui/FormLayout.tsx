import { Banner } from '@jcsoftdev/ui/containers/banner';
import { Card, CardBody, CardHeader } from '@jcsoftdev/ui/containers/card';
import { FormFooter } from '@jcsoftdev/ui/forms/form-footer';
import type { ReactNode } from 'react';

interface FormLayoutProps {
  onSubmit: () => void;
  onCancel?: (() => void) | undefined;
  main: ReactNode;
  aside: ReactNode;
  pending: boolean;
  dirty: boolean;
  error: Error | null;
}

export function FormLayout(props: FormLayoutProps) {
  const { onSubmit, onCancel, main, aside, pending, dirty, error } = props;

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onSubmit();
      }}
    >
      <div className="grid items-start gap-4 @min-[900px]/page:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">{main}</div>
        <div className="flex min-w-0 flex-col gap-4">{aside}</div>
      </div>
      {error && <Banner tone="danger">{error.message}</Banner>}
      <FormFooter
        className="-mx-4 bottom-(--app-bottom-bar,0px) bg-bg px-4 sm:-mx-7 sm:px-7"
        busy={pending}
        dirty={dirty}
        {...(onCancel ? { onCancel } : {})}
      />
    </form>
  );
}

export function FormCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader title={<h2 className="m-0 text-body font-semibold">{title}</h2>} />
      <CardBody className="flex flex-col gap-4">{children}</CardBody>
    </Card>
  );
}
