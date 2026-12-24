import type { ReactNode } from 'react';
import { Brand } from './ui/Brand.js';

interface AuthScreenProps {
  title: string;
  intro?: string;
  children: ReactNode;
}

export function AuthScreen({ title, intro, children }: AuthScreenProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center px-5 pt-[12vh] pb-10 md:pt-[20vh]">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <Brand />
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl leading-tight tracking-tight">{title}</h1>
          {intro && <p>{intro}</p>}
        </div>
        {children}
      </div>
    </main>
  );
}
