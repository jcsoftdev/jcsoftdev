import { describe, expect, it, vi } from 'vitest';
import { createCloudflareEmailSender, type SendEmail, sendPasswordReset } from './email.js';

const URL_WITH_TOKEN = 'https://api.jcsoftdev.com/auth/reset-password/tok_xyz?callbackURL=x';
const MESSAGE = {
  from: 'noreply@jcsoftdev.com',
  to: 'inbox@example.com',
  subject: 'Hello',
  text: 'Hello',
  html: '<p>Hello</p>',
};
const DELIVERED = {
  success: true,
  errors: [],
  messages: [],
  result: {
    message_id: '<id@jcsoftdev.com>',
    delivered: [MESSAGE.to],
    queued: [],
    permanent_bounces: [],
    suppressed_recipients: [],
  },
};

function senderAnswering(body: unknown, status = 200) {
  const request = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json(body, { status })
  );
  const send = createCloudflareEmailSender({
    accountId: 'account',
    apiToken: 'secret-token',
    fetch: request,
  });
  return { request, send };
}

describe('sendPasswordReset', () => {
  it('sends the link, in both bodies, to the inbox', async () => {
    const send = vi.fn<SendEmail>().mockResolvedValue(undefined);

    await sendPasswordReset(
      { inbox: 'inbox@example.com', url: URL_WITH_TOKEN, fromEmail: 'noreply@jcsoftdev.com' },
      send
    );

    expect(send).toHaveBeenCalledExactlyOnceWith({
      from: 'noreply@jcsoftdev.com',
      to: 'inbox@example.com',
      subject: 'Set your jcsoftdev password',
      text: expect.stringContaining(URL_WITH_TOKEN),
      html: expect.stringContaining(URL_WITH_TOKEN),
    });
  });
});

describe('createCloudflareEmailSender', () => {
  it('posts the message to the account with its token', async () => {
    const { request, send } = senderAnswering(DELIVERED);

    await send(MESSAGE);

    const [url, init] = request.mock.calls[0] ?? [];
    expect(url).toBe('https://api.cloudflare.com/client/v4/accounts/account/email/sending/send');
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer secret-token');
    expect(JSON.parse(String(init?.body))).toEqual(MESSAGE);
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('accepts a message that Cloudflare queued', async () => {
    const queued = { ...DELIVERED.result, delivered: [], queued: [MESSAGE.to] };
    const { send } = senderAnswering({ ...DELIVERED, result: queued });

    await expect(send(MESSAGE)).resolves.toBeUndefined();
  });

  it.each([
    [
      'a refused token',
      { success: false, errors: [{ code: 10000, message: 'Authentication error' }], result: null },
      401,
      /Authentication error/,
    ],
    ['an answer that is not the documented one', 'gateway down', 502, /status 502/],
    [
      'a bounced recipient',
      { ...DELIVERED, result: { ...DELIVERED.result, permanent_bounces: [MESSAGE.to] } },
      200,
      /bounced/,
    ],
    [
      'a suppressed recipient',
      { ...DELIVERED, result: { ...DELIVERED.result, suppressed_recipients: [MESSAGE.to] } },
      200,
      /suppressed/,
    ],
  ])('fails on %s', async (_case, body, status, message) => {
    const { send } = senderAnswering(body, status);

    await expect(send(MESSAGE)).rejects.toThrow(message);
  });
});
