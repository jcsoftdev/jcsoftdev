import { z } from 'zod';

const SEND_TIMEOUT_MS = 10_000;

const SendResponseSchema = z.object({
  success: z.boolean(),
  errors: z.array(z.object({ message: z.string() })).default([]),
  result: z
    .object({
      permanent_bounces: z.array(z.string()),
      suppressed_recipients: z.array(z.string()),
    })
    .nullish(),
});

export interface EmailMessage {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
}

export type SendEmail = (message: EmailMessage) => Promise<void>;

export interface CloudflareEmailConfig {
  accountId: string;
  apiToken: string;
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
}

export function createCloudflareEmailSender(config: CloudflareEmailConfig): SendEmail {
  const { accountId, apiToken, fetch: request = fetch } = config;
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/email/sending/send`;

  return async (message) => {
    const response = await request(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    const body = SendResponseSchema.safeParse(await response.json().catch(() => null));
    const refusal = describeRefusal(response, body.data);
    if (refusal) throw new Error(`Cloudflare email error: ${refusal}`);
  };
}

function describeRefusal(
  response: Response,
  body: z.infer<typeof SendResponseSchema> | undefined
): string | null {
  if (!response.ok || !body?.success || !body.result) {
    return body?.errors[0]?.message ?? `unexpected answer with status ${response.status}`;
  }
  if (body.result.permanent_bounces.length > 0) return 'the recipient bounced';
  if (body.result.suppressed_recipients.length > 0) return 'the recipient is suppressed';
  return null;
}

export interface PasswordResetEmailInput {
  inbox: string;
  url: string;
  fromEmail: string;
}

export async function sendPasswordReset(
  input: PasswordResetEmailInput,
  send: SendEmail
): Promise<void> {
  const { inbox, url, fromEmail } = input;
  await send({
    from: fromEmail,
    to: inbox,
    subject: 'Set your jcsoftdev password',
    text: buildPlainText(url),
    html: buildHtml(url),
  });
}

// ---------------------------------------------------------------------------
// Template helpers
// ---------------------------------------------------------------------------

function buildPlainText(url: string): string {
  return [
    'Set your jcsoftdev password',
    '',
    'Open the link below to choose a password. The link expires in 15 minutes and can only be used once.',
    '',
    url,
    '',
    "If you didn't request this link, you can safely ignore this email.",
  ].join('\n');
}

function buildHtml(url: string): string {
  return /* html */ `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Set your jcsoftdev password</title>
</head>
<body style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111;">
  <h1 style="font-size:20px;margin-bottom:8px;">Set your jcsoftdev password</h1>
  <p style="margin-bottom:24px;color:#444;">
    Open the link below to choose a password. The link expires in <strong>15 minutes</strong>
    and can only be used once.
  </p>
  <a href="${url}"
     style="display:inline-block;padding:12px 24px;background:#111;color:#fff;
            text-decoration:none;border-radius:4px;font-weight:600;">
    Choose a password
  </a>
  <p style="margin-top:24px;font-size:13px;color:#888;">
    Or copy and paste this URL into your browser:<br />
    <a href="${url}" style="color:#555;word-break:break-all;">${url}</a>
  </p>
  <hr style="margin-top:32px;border:none;border-top:1px solid #eee;" />
  <p style="font-size:12px;color:#aaa;">
    If you didn't request this link, you can safely ignore this email.
  </p>
</body>
</html>`;
}
