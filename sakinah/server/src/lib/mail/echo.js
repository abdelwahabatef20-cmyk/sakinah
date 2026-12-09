/**
 * The development transport.
 *
 * It sends nothing. It keeps the last messages in memory, prints a one-line
 * summary, and prints the body too when NODE_ENV is not production, so a
 * developer can copy the code out of the terminal. `outbox` is what the tests
 * read; nothing in the API exposes it over HTTP.
 */
export function createEchoMailer({ limit = 50, log = console } = {}) {
  const outbox = [];
  // The body is printed for a developer reading the terminal, not for a test
  // run or a production log.
  const verbose = process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test';

  return {
    provider: 'echo',
    outbox,
    async send(message) {
      const record = {
        id: `echo-${Date.now()}-${outbox.length + 1}`,
        provider: 'echo',
        to: message.to,
        subject: message.subject,
        text: message.text ?? '',
        html: message.html ?? '',
        sentAt: new Date().toISOString(),
      };
      outbox.push(record);
      if (outbox.length > limit) outbox.shift();
      log.log(`[mail:echo] to=${record.to} subject="${record.subject}" (nothing was sent)`);
      if (verbose) log.log(`[mail:echo] body:\n${record.text}`);
      return { id: record.id, provider: 'echo' };
    },
  };
}
