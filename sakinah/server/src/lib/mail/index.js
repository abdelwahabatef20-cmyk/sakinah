/**
 * Mail, behind one interface.
 *
 * The rest of the server calls `mailer.send({ to, subject, text, html })` and
 * never learns which provider is behind it. The provider comes from the
 * environment, so switching from the development echo to a real sender is a
 * configuration change, not a code change:
 *
 *   MAIL_PROVIDER=resend MAIL_API_KEY=re_... MAIL_FROM="SAKINAH <no-reply@yourdomain>"
 *
 * With no MAIL_PROVIDER, a key means Resend and no key means echo. Adding a
 * second real provider means one new file in this directory and one line in the
 * switch below.
 */
import { createEchoMailer } from './echo.js';
import { createResendMailer } from './resend.js';

export const MAIL_PROVIDERS = ['resend', 'echo'];

/** Which transport the environment asks for. */
export function resolveMailProvider(env = process.env) {
  const explicit = String(env.MAIL_PROVIDER ?? '').trim().toLowerCase();
  if (explicit) return explicit;
  return String(env.MAIL_API_KEY ?? '').trim() ? 'resend' : 'echo';
}

export function createMailer(config = {}) {
  const provider = String(config.mailProvider ?? 'echo').trim().toLowerCase();
  switch (provider) {
    case 'resend':
      return createResendMailer({
        apiKey: config.mailApiKey,
        from: config.mailFrom,
        baseUrl: config.mailBaseUrl || 'https://api.resend.com',
      });
    case 'echo':
      return createEchoMailer();
    default:
      throw new Error(`Unknown mail provider "${provider}". Use one of: ${MAIL_PROVIDERS.join(', ')}`);
  }
}

/** One line for the startup log, so the running transport is never a guess. */
export function describeMailer(mailer) {
  return mailer.provider === 'echo'
    ? 'mail: echo (nothing leaves the server)'
    : `mail: ${mailer.provider}`;
}
