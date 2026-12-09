import { writeAudit } from '../audit.js';

/**
 * Send one message and say whether it left.
 *
 * A failed send is recorded and returned, never thrown: someone who just
 * registered should still have their account, and the response tells them the
 * email did not go out so they can ask for another. The audit row is best
 * effort, because an audit failure must not hide the mail failure.
 */
export async function deliver({ db, mailer, message, kind, actorId = null, ip = null }) {
  try {
    const result = await mailer.send(message);
    return { sent: true, provider: mailer.provider, id: result?.id ?? null };
  } catch (error) {
    console.error(`[mail] ${kind} to ${message.to} failed via ${mailer.provider}: ${error.message}`);
    try {
      await writeAudit(db, {
        actorId,
        action: 'mail.failed',
        entity: 'mail',
        entityId: kind,
        after: { provider: mailer.provider, error: error.message },
        ip,
      });
    } catch {
      // Nothing useful to do: the mail failure above is already reported.
    }
    return { sent: false, provider: mailer.provider, error: error.message };
  }
}
