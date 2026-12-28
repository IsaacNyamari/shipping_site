import type { Request } from 'express';
import { logger } from './logger';
import { prisma } from './prisma';

export async function audit(req: Request, action: string, entity = '', entityId = '', detail = '', userId?: string) {
  try {
    await prisma.auditLog.create({
      data: { userId: userId ?? req.user?.id ?? null, action, entity, entityId, detail: detail.slice(0, 500), ip: req.ip },
    });
  } catch (err) {
    logger.error({ err }, 'Could not write audit log');
  }
}
