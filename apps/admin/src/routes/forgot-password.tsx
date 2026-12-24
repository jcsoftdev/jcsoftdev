import { Banner } from '@jcsoftdev/ui/containers/banner';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { AuthScreen } from '../components/AuthScreen.js';
import { PasswordLinkForm } from '../components/PasswordLinkForm.js';
import { AuthMessage } from '../components/ui/AuthForm.js';
import { authLink } from '../components/ui/auth-link.js';

export const Route = createFileRoute('/forgot-password')({
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState<string | null>(null);

  return (
    <AuthScreen>
      {sentTo ? <LinkSent email={sentTo} /> : <PasswordLinkForm onSent={setSentTo} />}
      <div className="mx-auto mt-5 w-full max-w-110">
        <Link to="/login" className={authLink}>
          Back to sign in
        </Link>
      </div>
    </AuthScreen>
  );
}

function LinkSent({ email }: { email: string }) {
  return (
    <AuthMessage
      title="Check your email"
      description={`If ${email} is the admin account, a link is on its way.`}
    >
      <Banner tone="info">The link works once and expires in 15 minutes.</Banner>
    </AuthMessage>
  );
}
