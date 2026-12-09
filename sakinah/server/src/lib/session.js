import { createHmac } from 'node:crypto';
import { forbidden, unauthorized } from './errors.js';
import { safeEqual } from './tokens.js';

export const COOKIE_NAME = 'sakinah_session';
const TTL_MS = 1000 * 60 * 60 * 24 * 30;

export function signSession({ userId, tokenId }, secret, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ uid: userId, sid: tokenId, exp: now + TTL_MS })).toString('base64url');
  const mac = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${mac}`;
}

export function readSession(value, secret, now = Date.now()) {
  if (typeof value !== 'string' || !value.includes('.')) return null;
  const [payload, mac] = value.split('.');
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  if (!safeEqual(mac, expected)) return null;
  let data;
  try {
    data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!data?.uid || !data?.sid || data.exp < now) return null;
  return data;
}

export const cookieOptions = (secure) => ({
  httpOnly: true,
  sameSite: 'lax',
  secure,
  path: '/',
  maxAge: TTL_MS,
});

/** Loads req.user and req.permissions, or throws 401. */
export function requireAuth(db, secret) {
  return async (req, _res, next) => {
    try {
      const session = readSession(req.cookies?.[COOKIE_NAME], secret);
      if (!session) throw unauthorized();
      const user = await db.user.findUnique({
        where: { id: session.uid },
        include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
      });
      if (!user || user.deletedAt || user.status !== 'active') throw unauthorized();
      req.user = user;
      req.permissions = new Set(
        user.roles.flatMap((entry) => entry.role.permissions.map((rp) => rp.permission.key)),
      );
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function requirePermission(key) {
  return (req, _res, next) => {
    if (!req.permissions?.has(key)) return next(forbidden(`Missing permission: ${key}`));
    next();
  };
}

/** The same lookup, but nobody signed in is an answer, not an error. */
export function optionalAuth(db, secret) {
  const required = requireAuth(db, secret);
  return (req, res, next) => {
    if (!req.cookies?.[COOKIE_NAME]) {
      req.user = null;
      req.permissions = new Set();
      return next();
    }
    return required(req, res, (error) => {
      if (error && error.status === 401) {
        req.user = null;
        req.permissions = new Set();
        return next();
      }
      return next(error);
    });
  };
}

/** Middleware bound to the request context, for routes that did not get one. */
export const authenticate = (req, res, next) => requireAuth(req.ctx.db, req.ctx.config.sessionSecret)(req, res, next);
export const optionalSession = (req, res, next) => optionalAuth(req.ctx.db, req.ctx.config.sessionSecret)(req, res, next);
