/**
 * Attempt limiting for the endpoints that take a password.
 *
 * Sign-in, registration and password reset are the three doors an attacker
 * pushes on, so each one counts attempts in a fixed window and refuses after a
 * limit. Two keys are counted for the same request: the address it came from and
 * the account it names. Address alone misses a distributed attempt on one
 * account; account alone lets one address walk through many accounts.
 *
 * Counters live in this process's memory. That is enough for one instance and it
 * is honest about its shape: a restart forgets, and a second instance counts
 * separately. A shared store is the upgrade if the deployment ever grows.
 */

import { tooMany } from './errors.js';

/** Defaults, in one place so a limit is never guessed at the call site. */
export const LIMITS = {
  login: { windowMs: 15 * 60 * 1000, max: 10 },
  register: { windowMs: 60 * 60 * 1000, max: 5 },
  reset: { windowMs: 60 * 60 * 1000, max: 5 },
  changePassword: { windowMs: 60 * 60 * 1000, max: 10 },
};

/**
 * A fixed-window counter.
 *
 * `now` is injectable so a test can move the clock instead of sleeping, and the
 * window resets on the first attempt after it expires rather than sliding.
 */
export function createRateLimiter({ windowMs, max, now = Date.now }) {
  const hits = new Map();

  const sweep = (time) => {
    for (const [key, entry] of hits) {
      if (entry.resetAt <= time) hits.delete(key);
    }
  };

  return {
    check(key) {
      const time = now();
      // A busy process should not grow this map without bound.
      if (hits.size > 5000) sweep(time);
      const entry = hits.get(key);
      if (!entry || entry.resetAt <= time) {
        hits.set(key, { count: 1, resetAt: time + windowMs });
        return { allowed: true, retryAfterMs: 0 };
      }
      if (entry.count >= max) {
        return { allowed: false, retryAfterMs: entry.resetAt - time };
      }
      entry.count += 1;
      return { allowed: true, retryAfterMs: 0 };
    },
    clear(key) {
      hits.delete(key);
    },
    get size() {
      return hits.size;
    },
  };
}

/**
 * Express middleware. The returned function also carries `clear`, so a route can
 * forgive an address once the right password finally arrives.
 */
export function rateLimit({ windowMs, max, key, message }) {
  const limiter = createRateLimiter({ windowMs, max });
  const keyOf = typeof key === 'function' ? key : (req) => req.ip;

  const middleware = (req, res, next) => {
    const result = limiter.check(keyOf(req));
    if (result.allowed) return next();
    const seconds = Math.max(1, Math.ceil(result.retryAfterMs / 1000));
    res.setHeader('Retry-After', String(seconds));
    return next(tooMany(message, { retryAfterSeconds: seconds }));
  };

  middleware.clear = (reqOrKey) => limiter.clear(typeof reqOrKey === 'string' ? reqOrKey : keyOf(reqOrKey));
  middleware.limiter = limiter;
  return middleware;
}

/** The account key used by the auth routes: the address being signed in to. */
export const accountKey = (req) => `account:${String(req.body?.email ?? '').trim().toLowerCase()}`;
