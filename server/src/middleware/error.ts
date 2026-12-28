import { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { HttpError } from '../lib/errors';
import { logger } from '../lib/logger';

export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) return next(err);
  let status = 500;
  let error = 'An unexpected error occurred';
  let fields: Record<string, string> | undefined;

  if (err instanceof HttpError) {
    ({ status, message: error, fields } = err);
  } else if (err instanceof ZodError) {
    status = 400;
    error = 'Please check the highlighted fields';
    fields = Object.fromEntries(err.issues.map((i) => [i.path.join('.'), i.message]));
  } else if (err instanceof multer.MulterError) {
    status = 413;
    error = 'The upload is too large or malformed';
  } else if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    status = 409;
    error = `That value is already in use (${(err.meta?.target as string[] | undefined)?.join(', ') ?? 'unique field'})`;
  } else if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
    status = 404;
    error = 'Record not found';
  } else if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2003') {
    status = 409;
    error = 'This record is still referenced elsewhere';
  } else if (typeof (err as { status?: number }).status === 'number') {
    status = (err as { status: number }).status;
    error = 'The request could not be processed';
  }
  if (status >= 500) logger.error({ err, url: req.originalUrl }, 'Request failed');
  res.status(status).json({ error, fields });
}
