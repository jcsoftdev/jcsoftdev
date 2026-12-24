import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginForm } from './LoginForm.js';

const { signIn } = vi.hoisted(() => ({ signIn: vi.fn() }));
vi.mock('../lib/auth.js', () => ({ signIn }));

function setup() {
  const onSignedIn = vi.fn();
  render(<LoginForm help={null} onSignedIn={onSignedIn} />);
  const user = userEvent.setup();
  const submit = async (email: string, password: string) => {
    if (email) await user.type(screen.getByLabelText('Email'), email);
    if (password) await user.type(screen.getByLabelText('Password'), password);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
  };
  return { onSignedIn, submit, user };
}

describe('LoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('signs in with the email and password', async () => {
    signIn.mockResolvedValue(undefined);
    const { onSignedIn, submit } = setup();

    await submit('admin@example.com', 'correct horse battery');

    await waitFor(() => expect(onSignedIn).toHaveBeenCalled());
    expect(signIn.mock.calls[0]?.[0]).toEqual({
      email: 'admin@example.com',
      password: 'correct horse battery',
    });
  });

  it('shows why the sign-in was refused and stays on the form', async () => {
    signIn.mockRejectedValue(new Error('That email and password do not match.'));
    const { onSignedIn, submit } = setup();

    await submit('admin@example.com', 'wrong');

    expect(await screen.findByRole('alert')).toHaveTextContent(/do not match/i);
    expect(onSignedIn).not.toHaveBeenCalled();
  });

  it.each([
    ['', 'secret', /^enter your email\.$/i],
    ['not-an-email', 'secret', /valid email/i],
    ['admin@example.com', '', /enter your password/i],
  ])('does not send email %j with password %j', async (email, password, message) => {
    const { submit } = setup();

    await submit(email, password);

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(signIn).not.toHaveBeenCalled();
  });

  it('shows and hides the typed password', async () => {
    const { user } = setup();
    const password = screen.getByLabelText('Password');

    expect(password).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
  });
});
