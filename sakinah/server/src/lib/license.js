/**
 * The publishing gate.
 *
 * One rule, in one place: a content row is publishable only when it has a
 * ContentLicense row in `cleared` status. Reads filter on it, writes check it,
 * and the database refuses the publish transition without it (migration 0002).
 */
export const LICENSE_STATUSES = ['unverified', 'cleared', 'rejected'];

export function isCleared(license) {
  return Boolean(license) && license.status === 'cleared';
}

/** True when every licence attached to a row is cleared and there is at least one. */
export function isPublishable(licenses) {
  if (!Array.isArray(licenses) || licenses.length === 0) return false;
  return licenses.every(isCleared);
}

export function assertPublishable(licenses, label = 'content') {
  if (!isPublishable(licenses)) {
    const error = new Error(
      `publish blocked: ${label} has no cleared licence row`,
    );
    error.code = 'LICENCE_NOT_CLEARED';
    error.status = 409;
    throw error;
  }
}

/**
 * The same rule as a Prisma where-clause, so a read can never return a row that
 * the gate would refuse. Use it on every public content query.
 */
export const clearedOnly = () => ({
  publishedAt: { not: null },
  licenses: { some: { status: 'cleared' } },
});

/** Licence transitions the admin API may perform. */
export const ALLOWED_TRANSITIONS = {
  unverified: ['cleared', 'rejected'],
  rejected: ['unverified'],
  cleared: ['rejected'],
};

export function canTransition(from, to) {
  return (ALLOWED_TRANSITIONS[from] ?? []).includes(to);
}
