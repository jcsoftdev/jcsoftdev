import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { AuthScreen } from '../components/AuthScreen.js';
import { PasswordLinkForm } from '../components/PasswordLinkForm.js';
import { textLink } from '../components/ui/text-link.js';

export const Route = createFileRoute('/forgot-password')({
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (sentTo) {
    return (
      <AuthScreen
        title="Check your email"
        intro={`If ${sentTo} is the admin account, a link is on its way. It works once and expires in 15 minutes.`}
      >
        <BackToSignIn />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title="Choose a password"
      intro="We will email you a link to set a new password for the admin."
    >
      <PasswordLinkForm onSent={setSentTo} />
      <BackToSignIn />
    </AuthScreen>
  );
}

function BackToSignIn() {
  return (
    <p>
      <Link to="/login" className={textLink}>
        Back to sign in
      </Link>
    </p>
  );
}
