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

function reportUnfinishedDate(form: HTMLFormElement): boolean {
  const dates = form.querySelectorAll<HTMLInputElement>('input[type="date"]');
  const unfinished = [...dates].find((date) => date.validity.badInput);
  unfinished?.reportValidity();
  return unfinished !== undefined;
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
        if (reportUnfinishedDate(event.currentTarget)) return;
        onSubmit();
      }}
    >
      <div className="grid items-start gap-4 @min-[900px]/page:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">{main}</div>
        <div className="flex min-w-0 flex-col gap-4">{aside}</div>
      </div>
      <div className="-mx-4 sticky bottom-(--app-bottom-bar,0px) z-10 border-line border-t bg-bg px-4 sm:-mx-7 sm:px-7">
        {error && (
          <Banner tone="danger" className="mt-3">
            {error.message}
          </Banner>
        )}
        <FormFooter
          sticky={false}
          className="border-t-0 bg-transparent"
          busy={pending}
          dirty={dirty}
          {...(onCancel ? { onCancel } : {})}
        />
      </div>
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
