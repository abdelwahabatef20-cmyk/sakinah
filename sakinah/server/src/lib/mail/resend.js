/**
 * The Resend transport.
 *
 * One HTTPS call per message: POST {baseUrl}/emails with a bearer key, the
 * sender, the recipient, the subject and both bodies. The base URL is a config
 * value so a test can point it at a stub and read exactly what would have gone
 * out; production leaves it at https://api.resend.com.
 *
 * A refusal from Resend is raised as an error with the provider's own words in
 * it, because "the email did not send" is useless without the reason.
 */
export function createResendMailer({ apiKey, from, baseUrl = 'https://api.resend.com', timeoutMs = 15_000 } = {}) {
  if (!apiKey) throw new Error('The Resend transport needs MAIL_API_KEY');
  if (!from) throw new Error('The Resend transport needs MAIL_FROM, for example "SAKINAH <no-reply@yourdomain>"');

  const endpoint = `${String(baseUrl).replace(/\/+$/, '')}/emails`;

  return {
    provider: 'resend',
    async send({ to, subject, text, html }) {
      let response;
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
          body: JSON.stringify({ from, to: [to], subject, text, html }),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (error) {
        throw new Error(`Resend could not be reached: ${error.message}`);
      }

      const raw = await response.text();
      let payload = null;
      try {
        payload = raw ? JSON.parse(raw) : null;
      } catch {
        payload = null;
      }

      if (!response.ok) {
        const detail = payload?.message ?? payload?.error ?? raw.slice(0, 200) ?? 'no detail';
        const error = new Error(`Resend refused the message (${response.status}): ${detail}`);
        error.status = response.status;
        error.detail = detail;
        throw error;
      }

      return { id: payload?.id ?? null, provider: 'resend' };
    },
  };
}
