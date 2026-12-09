import { Router } from 'express';
import { z } from 'zod';
import { badRequest, conflict, forbidden, handler, notFound, unauthorized } from '../lib/errors.js';
import { hashPassword, passwordProblems, verifyPassword } from '../lib/password.js';
import { randomCode, randomToken, sha256 } from '../lib/tokens.js';
import { COOKIE_NAME, authenticate, cookieOptions, optionalSession, signSession } from '../lib/session.js';
import { writeAudit } from '../lib/audit.js';
import { deliver } from '../lib/mail/deliver.js';
import { resetEmail, verificationEmail } from '../lib/mail/messages.js';
import { LIMITS, accountKey, rateLimit } from '../lib/rateLimit.js';

const router = Router();
const HOUR = 60 * 60 * 1000;

/**
 * Attempt limits on the three doors that take a password.
 *
 * Each one counts by address and by account: one address cannot walk through
 * many accounts, and one account cannot be hammered from many addresses.
 */
const loginByIp = rateLimit({
  ...LIMITS.login,
  message: 'Too many sign-in attempts from this address. Try again in a few minutes.',
});
const loginByAccount = rateLimit({
  ...LIMITS.login,
  key: accountKey,
  message: 'Too many sign-in attempts for this account. Try again in a few minutes.',
});
const registerByIp = rateLimit({
  ...LIMITS.register,
  message: 'Too many accounts created from this address. Try again later.',
});
const forgotByIp = rateLimit({
  ...LIMITS.reset,
  message: 'Too many reset requests from this address. Try again later.',
});
const forgotByAccount = rateLimit({
  ...LIMITS.reset,
  key: accountKey,
  message: 'Too many reset requests for this account. Try again later.',
});
const resetByIp = rateLimit({
  ...LIMITS.reset,
  message: 'Too many reset attempts from this address. Try again later.',
});
const changeByAccount = rateLimit({
  ...LIMITS.changePassword,
  key: accountKey,
  message: 'Too many password changes for this account. Try again later.',
});

const email = z.string().trim().toLowerCase().email();
const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email,
  password: z.string(),
});
const loginSchema = z.object({ email, password: z.string() });
const verifySchema = z.object({ email, code: z.string().trim().regex(/^\d{6}$/) });
const resetRequestSchema = z.object({ email });
const resetSchema = z.object({ token: z.string().min(20), password: z.string() });

router.post('/register', registerByIp, handler(async (req, res) => {
  const { db, config } = req.ctx;
  const body = registerSchema.parse(req.body);
  const problems = passwordProblems(body.password);
  if (problems.length) throw badRequest(`Password needs ${problems.join(', ')}`, { problems });

  const existing = await db.user.findUnique({ where: { email: body.email } });
  if (existing) throw conflict('That email is already registered');

  const user = await db.user.create({
    data: { fullName: body.fullName, email: body.email, passwordHash: await hashPassword(body.password) },
  });

  const code = randomCode();
  await db.emailVerificationToken.create({
    data: { userId: user.id, tokenHash: sha256(randomToken()), codeHash: sha256(code), expiresAt: new Date(Date.now() + HOUR) },
  });
  const delivery = await deliver({
    db,
    mailer: req.ctx.mail,
    kind: 'verification',
    message: { to: user.email, ...verificationEmail({ fullName: user.fullName, code }) },
    actorId: user.id,
    ip: req.ip,
  });
  await writeAudit(db, { actorId: user.id, action: 'user.register', entity: 'user', entityId: user.id, ip: req.ip });

  res.status(201).json({
    userId: user.id,
    emailVerified: false,
    emailSent: delivery.sent,
    provider: delivery.provider,
    message: delivery.sent
      ? 'Check your email for the six-digit code'
      : 'Account created, but the code could not be emailed. Ask for a new code in a minute.',
    // Only the echo transport, and only outside production, returns the code.
    ...(config.exposeDevCodes ? { devVerificationCode: code } : {}),
  });
}));

router.post('/verify-email', handler(async (req, res) => {
  const { db } = req.ctx;
  const body = verifySchema.parse(req.body);
  const user = await db.user.findUnique({ where: { email: body.email } });
  if (!user) throw notFound('No account for that email');
  if (user.emailVerifiedAt) return res.json({ emailVerified: true, alreadyVerified: true });

  const token = await db.emailVerificationToken.findFirst({
    where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  });
  if (!token || token.codeHash !== sha256(body.code)) throw badRequest('That code is wrong or has expired');

  await db.$transaction([
    db.emailVerificationToken.update({ where: { id: token.id }, data: { usedAt: new Date() } }),
    db.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } }),
  ]);
  await writeAudit(db, { actorId: user.id, action: 'user.verify_email', entity: 'user', entityId: user.id, ip: req.ip });
  res.json({ emailVerified: true });
}));

/**
 * A new code for an account that never got one, or lost it.
 *
 * The answer never says whether the address exists: it is the same 202 either
 * way, which is the same rule the password reset follows.
 */
router.post('/resend-verification', handler(async (req, res) => {
  const { db, config } = req.ctx;
  const body = resetRequestSchema.parse(req.body);
  const user = await db.user.findUnique({ where: { email: body.email } });
  let devCode;
  if (user && !user.emailVerifiedAt && !user.deletedAt) {
    const code = randomCode();
    devCode = code;
    await db.emailVerificationToken.create({
      data: { userId: user.id, tokenHash: sha256(randomToken()), codeHash: sha256(code), expiresAt: new Date(Date.now() + HOUR) },
    });
    await deliver({
      db,
      mailer: req.ctx.mail,
      kind: 'verification',
      message: { to: user.email, ...verificationEmail({ fullName: user.fullName, code }) },
      actorId: user.id,
      ip: req.ip,
    });
    await writeAudit(db, { actorId: user.id, action: 'user.verification_resent', entity: 'user', entityId: user.id, ip: req.ip });
  }
  res.status(202).json({ accepted: true, ...(config.exposeDevCodes && devCode ? { devVerificationCode: devCode } : {}) });
}));

router.post('/login', loginByIp, loginByAccount, handler(async (req, res) => {
  const { db, config } = req.ctx;
  const body = loginSchema.parse(req.body);
  const user = await db.user.findUnique({ where: { email: body.email } });
  if (!user || !(await verifyPassword(body.password, user.passwordHash))) throw unauthorized('Email or password is wrong');
  if (user.deletedAt) throw forbidden('This account is closed');
  if (!user.emailVerifiedAt) throw forbidden('Verify your email before signing in');

  const tokenId = randomToken();
  await db.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: sha256(tokenId),
      expiresAt: new Date(Date.now() + 30 * 24 * HOUR),
      userAgent: req.get('user-agent') ?? null,
      ip: req.ip,
    },
  });
  // The right password forgives the address and the account: a run of typos
  // followed by a success should not leave someone locked out.
  loginByIp.clear(req);
  loginByAccount.clear(req);
  res.cookie(COOKIE_NAME, signSession({ userId: user.id, tokenId }, config.sessionSecret), cookieOptions(config.secureCookies));
  await writeAudit(db, { actorId: user.id, action: 'user.login', entity: 'user', entityId: user.id, ip: req.ip });
  res.json({ user: { id: user.id, fullName: user.fullName, email: user.email, language: user.language, theme: user.theme } });
}));

router.post('/logout', handler(async (req, res) => {
  const { db, config } = req.ctx;
  const { readSession } = await import('../lib/session.js');
  const session = readSession(req.cookies?.[COOKIE_NAME], config.sessionSecret);
  if (session) {
    await db.refreshToken.updateMany({ where: { tokenHash: sha256(session.sid) }, data: { revokedAt: new Date() } });
  }
  res.clearCookie(COOKIE_NAME, { path: '/' });
  res.json({ signedOut: true });
}));

router.post('/forgot-password', forgotByIp, forgotByAccount, handler(async (req, res) => {
  const { db, config } = req.ctx;
  const body = resetRequestSchema.parse(req.body);
  const user = await db.user.findUnique({ where: { email: body.email } });
  let devToken;
  if (user) {
    const token = randomToken();
    devToken = token;
    await db.passwordResetToken.create({
      data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + HOUR) },
    });
    const link = `${config.appUrl ?? 'http://localhost:5173'}/reset?token=${encodeURIComponent(token)}`;
    await deliver({
      db,
      mailer: req.ctx.mail,
      kind: 'password_reset',
      message: { to: user.email, ...resetEmail({ fullName: user.fullName, link }) },
      actorId: user.id,
      ip: req.ip,
    });
    await writeAudit(db, { actorId: user.id, action: 'user.reset_requested', entity: 'user', entityId: user.id, ip: req.ip });
  }
  // Always the same answer: whether an address exists is not disclosed.
  res.status(202).json({ accepted: true, ...(req.ctx.config.exposeDevCodes && devToken ? { devResetToken: devToken } : {}) });
}));

router.post('/reset-password', resetByIp, handler(async (req, res) => {
  const { db } = req.ctx;
  const body = resetSchema.parse(req.body);
  const problems = passwordProblems(body.password);
  if (problems.length) throw badRequest(`Password needs ${problems.join(', ')}`, { problems });

  const token = await db.passwordResetToken.findUnique({ where: { tokenHash: sha256(body.token) } });
  if (!token || token.usedAt || token.expiresAt < new Date()) throw badRequest('That link is wrong or has expired');

  await db.$transaction([
    db.user.update({ where: { id: token.userId }, data: { passwordHash: await hashPassword(body.password) } }),
    db.passwordResetToken.update({ where: { id: token.id }, data: { usedAt: new Date() } }),
    db.refreshToken.updateMany({ where: { userId: token.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
  await writeAudit(db, { actorId: token.userId, action: 'user.password_reset', entity: 'user', entityId: token.userId, ip: req.ip });
  res.json({ passwordChanged: true });
}));

router.get('/me', optionalSession, handler(async (req, res) => {
  if (!req.user) return res.json(null);
  const { id, fullName, email: mail, language, theme, readerFontSize, emailVerifiedAt } = req.user;
  res.json({ id, fullName, email: mail, language, theme, readerFontSize, emailVerified: Boolean(emailVerifiedAt), permissions: [...req.permissions] });
}));

const profileSchema = z.object({ fullName: z.string().trim().min(2).max(120) });
const changePasswordSchema = z.object({ currentPassword: z.string().min(1), newPassword: z.string() });

/** A signed-in reader changing their own name. */
router.patch('/me', authenticate, handler(async (req, res) => {
  const { db } = req.ctx;
  const body = profileSchema.parse(req.body);
  const user = await db.user.update({ where: { id: req.user.id }, data: { fullName: body.fullName } });
  await writeAudit(db, {
    actorId: req.user.id, action: 'user.profile_updated', entity: 'user', entityId: req.user.id,
    before: { fullName: req.user.fullName }, after: { fullName: body.fullName }, ip: req.ip,
  });
  res.json({
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    emailVerified: Boolean(user.emailVerifiedAt),
  });
}));

/**
 * Changing a password from inside the app.
 *
 * The current password is required: a session left open on a shared machine is
 * not permission to lock the owner out of their own account. The reset email
 * stays for the case where the password really is forgotten.
 */
router.post('/change-password', authenticate, changeByAccount, handler(async (req, res) => {
  const { db } = req.ctx;
  const body = changePasswordSchema.parse(req.body);
  if (!(await verifyPassword(body.currentPassword, req.user.passwordHash))) {
    throw badRequest('Current password is wrong', { field: 'currentPassword' });
  }
  const problems = passwordProblems(body.newPassword);
  if (problems.length) throw badRequest(`Password needs ${problems.join(', ')}`, { problems });
  if (body.newPassword === body.currentPassword) {
    throw badRequest('The new password is the same as the current one', { field: 'newPassword' });
  }
  await db.user.update({
    where: { id: req.user.id },
    data: { passwordHash: await hashPassword(body.newPassword) },
  });
  await writeAudit(db, {
    actorId: req.user.id, action: 'user.password_changed', entity: 'user', entityId: req.user.id, ip: req.ip,
  });
  res.json({ passwordChanged: true });
}));

export default router;
