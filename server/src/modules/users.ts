import { PERMISSIONS, userSchema } from '@eg/shared';
import { Router } from 'express';
import { z } from 'zod';
import { audit } from '../lib/audit';
import { hashPassword } from '../lib/crypto';
import { HttpError, notFound } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { can } from '../middleware/auth';

export const usersRouter = Router();
usersRouter.use(['/users', '/roles'], can('users.manage'));

const select = {
  id: true, name: true, email: true, roleId: true, isActive: true, totpEnabled: true, lastLoginAt: true,
  role: { select: { name: true } },
} as const;

/** Only super administrators may touch super administrator accounts or hand out that role. */
async function guardSuperAdmin(actorRole: string, roleIds: string[]) {
  if (actorRole === 'super_admin') return;
  const protectedRole = await prisma.role.count({ where: { id: { in: roleIds }, key: 'super_admin' } });
  if (protectedRole) throw new HttpError(403, 'Only a Super Administrator can manage Super Administrator accounts');
}

usersRouter.get('/users', async (_req, res) => {
  res.json(await prisma.user.findMany({ where: { deletedAt: null }, select, orderBy: { name: 'asc' } }));
});

usersRouter.post('/users', async (req, res) => {
  const { password, ...input } = userSchema.parse(req.body);
  if (!password) throw new HttpError(400, 'Set a password', { password: 'validation.required' });
  await guardSuperAdmin(req.user!.roleKey, [input.roleId]);
  const user = await prisma.user.create({
    data: { ...input, email: input.email.toLowerCase(), passwordHash: await hashPassword(password) },
    select,
  });
  await audit(req, 'user.create', 'user', user.id, user.email);
  res.status(201).json(user);
});

usersRouter.put('/users/:id', async (req, res) => {
  const { password, ...input } = userSchema.parse(req.body);
  const current = await prisma.user.findFirst({ where: { id: req.params.id, deletedAt: null } });
  if (!current) throw notFound('User');
  await guardSuperAdmin(req.user!.roleKey, [current.roleId, input.roleId]);
  if (current.id === req.user!.id && (!input.isActive || input.roleId !== current.roleId)) {
    throw new HttpError(400, 'You cannot deactivate or change the role of your own account');
  }
  const user = await prisma.user.update({
    where: { id: current.id },
    data: {
      ...input,
      email: input.email.toLowerCase(),
      ...(password && { passwordHash: await hashPassword(password) }),
    },
    select,
  });
  if (password || !input.isActive || input.roleId !== current.roleId) {
    await prisma.session.deleteMany({ where: { userId: user.id, id: { not: req.user!.sessionId } } });
  }
  await audit(req, 'user.update', 'user', user.id, user.email);
  res.json(user);
});

usersRouter.post('/users/:id/reset-2fa', async (req, res) => {
  const current = await prisma.user.findUniqueOrThrow({ where: { id: String(req.params.id) } });
  await guardSuperAdmin(req.user!.roleKey, [current.roleId]);
  await prisma.user.update({ where: { id: current.id }, data: { totpEnabled: false, totpSecretEnc: null } });
  await audit(req, 'user.2fa_reset', 'user', current.id);
  res.json({ ok: true });
});

usersRouter.delete('/users/:id', async (req, res) => {
  if (req.params.id === req.user!.id) throw new HttpError(400, 'You cannot delete your own account');
  const current = await prisma.user.findUniqueOrThrow({ where: { id: req.params.id } });
  await guardSuperAdmin(req.user!.roleKey, [current.roleId]);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: current.id },
      /* Soft delete; the address is released for reuse. */
      data: { deletedAt: new Date(), isActive: false, email: `deleted-${current.id}@invalid.local` },
    }),
    prisma.session.deleteMany({ where: { userId: current.id } }),
  ]);
  await audit(req, 'user.delete', 'user', current.id, current.email);
  res.json({ ok: true });
});

usersRouter.get('/roles', async (_req, res) => {
  const roles = await prisma.role.findMany({
    include: { permissions: { include: { permission: true } } },
    orderBy: { name: 'asc' },
  });
  res.json(roles.map((r) => ({ id: r.id, key: r.key, name: r.name, permissions: r.permissions.map((p) => p.permission.key) })));
});

usersRouter.put('/roles/:id', async (req, res) => {
  if (req.user!.roleKey !== 'super_admin') throw new HttpError(403, 'Only a Super Administrator can change role permissions');
  const { permissions } = z.object({ permissions: z.array(z.enum(PERMISSIONS)) }).parse(req.body);
  const role = await prisma.role.findUniqueOrThrow({ where: { id: req.params.id } });
  if (role.key === 'super_admin') throw new HttpError(400, 'The Super Administrator role always has every permission');
  const rows = await prisma.permission.findMany({ where: { key: { in: permissions } } });
  await prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { roleId: role.id } }),
    prisma.rolePermission.createMany({ data: rows.map((p) => ({ roleId: role.id, permissionId: p.id })) }),
  ]);
  await audit(req, 'role.update', 'role', role.id, permissions.join(','));
  res.json({ ok: true });
});
