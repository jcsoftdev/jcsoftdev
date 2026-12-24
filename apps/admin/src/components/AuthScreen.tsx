import { AuthLayout } from '@jcsoftdev/ui/auth/auth-layout';
import { Stack } from '@jcsoftdev/ui/auth/stack';
import type { ReactNode } from 'react';
import { Brand } from './ui/Brand.js';

export function AuthScreen({ children }: { children: ReactNode }) {
  return (
    <main>
      <AuthLayout panel="solid" className="min-h-dvh">
        <AuthLayout.Brand>
          <Brand />
        </AuthLayout.Brand>
        <AuthLayout.Art look={Stack} />
        <AuthLayout.Panel>{children}</AuthLayout.Panel>
      </AuthLayout>
    </main>
  );
}
