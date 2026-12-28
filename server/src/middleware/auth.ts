import type { Permission } from '@eg/shared';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../env';
import { safeEqual, sha256 } from '../lib/crypto';
import { HttpError } from '../lib/errors';
import { prisma } from '../lib/prisma';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  roleKey: string;
  permissions: string[];
  totpEnabled: boolean;
  csrfToken: string;
  sessionId: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

export const SESSION_COOKIE = env.isProd ? '__Host-eg_session' : 'eg_session';

export async function loadUser(req: Request): Promise<AuthUser | undefined> {
  const token: unknown = req.cookies?.[SESSION_COOKIE];
  if (typeof token !== 'string') return undefined;
  const session = await prisma.session.findUnique({
    where: { id: sha256(token) },
    include: { user: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
  });
  if (!session || session.expiresAt < new Date()) return undefined;
  const { user } = session;
  if (!user.isActive || user.deletedAt) return undefined;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role.name,
    roleKey: user.role.key,
    permissions: user.role.permissions.map((p) => p.permission.key),
    totpEnabled: user.totpEnabled,
    csrfToken: session.csrfToken,
    sessionId: session.id,
  };
}

/** Requires a session, and a matching CSRF token on state-changing requests. */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const user = await loadUser(req);
  if (!user) throw new HttpError(401, 'Please sign in');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !safeEqual(req.get('x-csrf-token') ?? '', user.csrfToken)) {
    throw new HttpError(403, 'Your session has changed. Reload the page and try again.');
  }
  req.user = user;
  next();
}

export const can = (permission: Permission) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user?.permissions.includes(permission)) throw new HttpError(403, 'You do not have permission to do this');
  next();
};

export const canAny = (...permissions: Permission[]) => (req: Request, _res: Response, next: NextFunction) => {
  if (!permissions.some((p) => req.user?.permissions.includes(p))) {
    throw new HttpError(403, 'You do not have permission to do this');
  }
  next();
};
