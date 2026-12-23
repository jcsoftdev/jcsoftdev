import { describe, expect, it, type Mock, vi } from 'vitest';
import { type ResendEmailsClient, sendMagicLink } from './email.js';

type SendEmail = ResendEmailsClient['emails']['send'];

// Fake Resend client — mirrors the shape we use (emails.send)
function makeFakeResend(spy: Mock<SendEmail>): ResendEmailsClient {
  return {
    emails: {
      send: spy,
    },
  };
}

describe('sendMagicLink', () => {
  it('calls resend.emails.send with correct recipient and subject', async () => {
    const spy = vi.fn<SendEmail>().mockResolvedValue({ data: { id: 'msg_123' }, error: null });
    const fakeResend = makeFakeResend(spy);

    await sendMagicLink(
      {
        email: 'admin@jcsoftdev.com',
        url: 'https://api.jcsoftdev.com/auth/magic-link/verify?token=abc123',
        fromEmail: 'noreply@jcsoftdev.com',
      },
      fakeResend
    );

    expect(spy).toHaveBeenCalledOnce();
    const call = spy.mock.calls[0]?.[0];
    expect(call?.to).toBe('admin@jcsoftdev.com');
    expect(call?.from).toBe('noreply@jcsoftdev.com');
    expect(call?.subject).toBe('Your sign-in link for jcsoftdev');
  });

  it('includes the callback URL in both text and html body', async () => {
    const spy = vi.fn<SendEmail>().mockResolvedValue({ data: { id: 'msg_124' }, error: null });
    const fakeResend = makeFakeResend(spy);
    const url = 'https://api.jcsoftdev.com/auth/magic-link/verify?token=tok_xyz';

    await sendMagicLink(
      {
        email: 'admin@jcsoftdev.com',
        url,
        fromEmail: 'noreply@jcsoftdev.com',
      },
      fakeResend
    );

    const call = spy.mock.calls[0]?.[0];
    expect(call?.text).toContain(url);
    expect(call?.html).toContain(url);
  });

  it('includes text and html fields in the payload', async () => {
    const spy = vi.fn<SendEmail>().mockResolvedValue({ data: { id: 'msg_125' }, error: null });
    const fakeResend = makeFakeResend(spy);

    await sendMagicLink(
      {
        email: 'admin@jcsoftdev.com',
        url: 'https://api.jcsoftdev.com/auth/magic-link/verify?token=tok',
        fromEmail: 'noreply@jcsoftdev.com',
      },
      fakeResend
    );

    const call = spy.mock.calls[0]?.[0];
    expect(typeof call?.text).toBe('string');
    expect(typeof call?.html).toBe('string');
    expect(call?.text.length).toBeGreaterThan(0);
    expect(call?.html.length).toBeGreaterThan(0);
  });

  it('throws if resend returns an error', async () => {
    const apiError = { message: 'Invalid API key', statusCode: 401 };
    const spy = vi.fn<SendEmail>().mockResolvedValue({ data: null, error: apiError });
    const fakeResend = makeFakeResend(spy);

    await expect(
      sendMagicLink(
        {
          email: 'admin@jcsoftdev.com',
          url: 'https://api.jcsoftdev.com/auth/magic-link/verify?token=tok',
          fromEmail: 'noreply@jcsoftdev.com',
        },
        fakeResend
      )
    ).rejects.toThrow(/Invalid API key/);
  });
});

describe('sendMagicLink — timeout', () => {
  it('rejects after SEND_TIMEOUT_MS when Resend never answers', async () => {
    // Regression: the previous implementation passed an AbortSignal that the
    // Resend SDK does not accept, so a hung upstream was never bounded.
    vi.useFakeTimers();
    try {
      const spy = vi.fn<SendEmail>().mockReturnValue(new Promise<never>(() => {}));
      const pending = sendMagicLink(
        { email: 'a@b.c', url: 'https://x/verify?token=t', fromEmail: 'n@b.c' },
        makeFakeResend(spy)
      );
      const assertion = expect(pending).rejects.toThrow(/timed out after 10000ms/);
      await vi.advanceTimersByTimeAsync(10_000);
      await assertion;
    } finally {
      vi.useRealTimers();
    }
  });
});
