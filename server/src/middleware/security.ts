import type { NextFunction, Request, Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../env';
import { HttpError } from '../lib/errors';

const limiter = (limit: number, minutes: number) =>
  rateLimit({
    windowMs: minutes * 60_000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many requests. Please try again later.' },
  });

export const apiLimiter = limiter(600, 5);
export const loginLimiter = limiter(10, 15);
export const enquiryLimiter = limiter(5, 15);

/** Rejects cross-site state-changing requests. Requests without Origin (server-to-server) pass. */
export function sameOrigin(req: Request, _res: Response, next: NextFunction) {
  const origin = req.get('origin');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin) {
    const allowed = [new URL(env.SITE_URL).host, ...(env.isProd ? [] : [req.get('host')])];
    if (!URL.canParse(origin) || !allowed.includes(new URL(origin).host)) {
      throw new HttpError(403, 'Cross-origin request refused');
    }
  }
  next();
}
