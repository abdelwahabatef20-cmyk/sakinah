/**
 * One place that turns a failed request into words a person can read.
 *
 * The server answers in English and its messages are written for a developer
 * reading a log, so the two cases a reader can act on are translated here: no
 * connection, and too many attempts. Everything else is a specific sentence
 * about what went wrong (a wrong password, a taken address) and is shown as it
 * came.
 */
export function errorMessage(problem, t) {
  if (!problem) return '';
  if (problem.status === 0) return t('auth.offline');
  if (problem.status === 429) return t('auth.tooMany');
  return problem.message;
}
