import { changeEmailSchema, changePasswordSchema, forgotSchema, loginSchema, resetSchema, type SessionUser } from '@eg/shared';
import { Router, type Request, type Response } from 'express';
import QRCode from 'qrcode';
import { z } from 'zod';
import { env } from '../env';
import { audit } from '../lib/audit';
import { decrypt, encrypt, hashPassword, newTotpSecret, randomToken, sha256, verifyPassword, verifyTotp } from '../lib/crypto';
import { HttpError } from '../lib/errors';
import { inBackground } from '../lib/background';
import { sendMail } from '../lib/mailer';
import { prisma } from '../lib/prisma';
import { loadUser, requireAuth, SESSION_COOKIE, type AuthUser } from '../middleware/auth';
import { loginLimiter } from '../middleware/security';

const SESSION_HOURS = 8;
const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;
/* Verified against when the account does not exist, so both cases take similar time. */
const DUMMY_HASH = hashPassword(randomToken());

const cookieOptions = { httpOnly: true, sameSite: 'strict' as const, secure: env.isProd, path: '/' };
const publicUser = ({ sessionId: _s, roleKey: _r, ...user }: AuthUser): SessionUser => user;

export const authRouter = Router();

authRouter.post('/login', loginLimiter, async (req: Request, res: Response) => {
  const input = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  const locked = !!user?.lockedUntil && user.lockedUntil > new Date();
  const passwordOk = await verifyPassword(input.password, user?.passwordHash ?? (await DUMMY_HASH));
  const invalid = new HttpError(401, 'Incorrect email or password, or the account is temporarily locked');
  if (!user || !user.isActive || user.deletedAt || locked) throw invalid;

  const fail = async (error: HttpError) => {
    const failures = user.failedLogins + 1;
    await prisma.user.update({
      where: { id: user.id },
      data:
        failures >= MAX_FAILURES
          ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) }
          : { failedLogins: failures },
    });
    await audit(req, 'auth.login_failed', 'user', user.id, '', user.id);
    throw error;
  };

  if (!passwordOk) await fail(invalid);
  if (user.totpEnabled && user.totpSecretEnc) {
    if (!input.code) {
      res.status(401).json({ error: 'Enter your authentication code', needsCode: true });
      return;
    }
    if (!verifyTotp(decrypt(user.totpSecretEnc), input.code)) await fail(new HttpError(401, 'Incorrect authentication code'));
  }

  const token = randomToken();
  await prisma.$transaction([
    prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
    prisma.session.create({
      data: {
        id: sha256(token),
        userId: user.id,
        csrfToken: randomToken(),
        ip: req.ip,
        userAgent: req.get('user-agent')?.slice(0, 300),
        expiresAt: new Date(Date.now() + SESSION_HOURS * 3_600_000),
      },
    }),
    prisma.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } }),
  ]);
  await audit(req, 'auth.login', 'user', user.id, '', user.id);
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_HOURS * 3_600_000 }).json({ ok: true });
});

authRouter.get('/me', async (req, res) => {
  const user = await loadUser(req);
  res.json({ user: user ? publicUser(user) : null });
});

authRouter.post('/logout', requireAuth, async (req, res) => {
  await prisma.session.delete({ where: { id: req.user!.sessionId } });
  await audit(req, 'auth.logout');
  res.clearCookie(SESSION_COOKIE, cookieOptions).json({ ok: true });
});

authRouter.post('/forgot', loginLimiter, async (req, res) => {
  const { email } = forgotSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (user?.isActive && !user.deletedAt) {
    const token = randomToken();
    await prisma.passwordReset.create({
      data: { tokenHash: sha256(token), userId: user.id, expiresAt: new Date(Date.now() + 3_600_000) },
    });
    /* Token in the fragment so it never reaches server or proxy logs. Not awaited: constant response time. */
    inBackground(sendMail({
      to: user.email,
      subject: 'Reset your password',
      text: `Use this link within one hour to set a new password:\n\n${env.SITE_URL}/admin/reset#${token}\n\nIf you did not ask for this, ignore this email.`,
    }));
  }
  res.json({ ok: true });
});

authRouter.post('/reset', loginLimiter, async (req, res) => {
  const input = resetSchema.parse(req.body);
  const reset = await prisma.passwordReset.findUnique({ where: { tokenHash: sha256(input.token) } });
  if (!reset || reset.usedAt || reset.expiresAt < new Date()) throw new HttpError(400, 'This reset link is invalid or has expired');
  await prisma.$transaction([
    prisma.user.update({
      where: { id: reset.userId },
      data: { passwordHash: await hashPassword(input.password), failedLogins: 0, lockedUntil: null },
    }),
    prisma.passwordReset.updateMany({ where: { userId: reset.userId, usedAt: null }, data: { usedAt: new Date() } }),
    prisma.session.deleteMany({ where: { userId: reset.userId } }),
  ]);
  await audit(req, 'auth.password_reset', 'user', reset.userId, '', reset.userId);
  res.json({ ok: true });
});

authRouter.post('/change-password', requireAuth, loginLimiter, async (req, res) => {
  const input = changePasswordSchema.parse(req.body);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
  if (!(await verifyPassword(input.current, user.passwordHash))) throw new HttpError(400, 'Your current password is incorrect');
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(input.password) } }),
    prisma.session.deleteMany({ where: { userId: user.id, id: { not: req.user!.sessionId } } }),
  ]);
  await audit(req, 'auth.password_changed', 'user', user.id);
  res.json({ ok: true });
});

authRouter.post('/change-email', requireAuth, loginLimiter, async (req, res) => {
  const input = changeEmailSchema.parse(req.body);
  const email = input.email.toLowerCase();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
  if (!(await verifyPassword(input.current, user.passwordHash))) throw new HttpError(400, 'Your current password is incorrect');
  if (email === user.email) throw new HttpError(400, 'That is already your email address');
  /* Reset links sent to the old address stop working, and so do other sessions. */
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { email } }),
    prisma.passwordReset.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
    prisma.session.deleteMany({ where: { userId: user.id, id: { not: req.user!.sessionId } } }),
  ]);
  await audit(req, 'auth.email_changed', 'user', user.id, email);
  res.json({ ok: true });
});

const codeSchema = z.object({ code: z.string().trim() });

authRouter.post('/2fa/setup', requireAuth, async (req, res) => {
  if (req.user!.totpEnabled) throw new HttpError(409, 'Two-factor authentication is already on');
  const secret = newTotpSecret();
  await prisma.user.update({ where: { id: req.user!.id }, data: { totpSecretEnc: encrypt(secret) } });
  const uri = `otpauth://totp/${encodeURIComponent(`EG Agri:${req.user!.email}`)}?secret=${secret}&issuer=${encodeURIComponent('EG Agri')}`;
  res.json({ secret, qr: await QRCode.toDataURL(uri) });
});

authRouter.post('/2fa/enable', requireAuth, loginLimiter, async (req, res) => {
  const { code } = codeSchema.parse(req.body);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
  if (!user.totpSecretEnc || !verifyTotp(decrypt(user.totpSecretEnc), code)) throw new HttpError(400, 'Incorrect code');
  await prisma.user.update({ where: { id: user.id }, data: { totpEnabled: true } });
  await audit(req, 'auth.2fa_enabled', 'user', user.id);
  res.json({ ok: true });
});

authRouter.post('/2fa/disable', requireAuth, loginLimiter, async (req, res) => {
  const { code } = codeSchema.parse(req.body);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
  if (!user.totpSecretEnc || !verifyTotp(decrypt(user.totpSecretEnc), code)) throw new HttpError(400, 'Incorrect code');
  await prisma.user.update({ where: { id: user.id }, data: { totpEnabled: false, totpSecretEnc: null } });
  await audit(req, 'auth.2fa_disabled', 'user', user.id);
  res.json({ ok: true });
});
