import { password as passwordRule } from '@eg/shared';
import { createInterface } from 'node:readline/promises';
import { hashPassword } from '../lib/crypto';
import { prisma } from '../lib/prisma';

/** Creates a Super Administrator, or resets the password and 2FA of an existing account. */
async function main() {
  const io = createInterface({ input: process.stdin, output: process.stdout });
  const email = (process.env.ADMIN_EMAIL ?? (await io.question('Email: '))).trim().toLowerCase();
  const name = (process.env.ADMIN_NAME ?? (await io.question('Name: '))).trim();
  const secret = process.env.ADMIN_PASSWORD ?? (await io.question('Password (12+ characters, shown as typed): '));
  io.close();
  if (!email.includes('@') || !name) throw new Error('A valid email and name are required');
  if (!passwordRule.safeParse(secret).success) throw new Error('The password must be at least 12 characters');
  const role = await prisma.role.findUnique({ where: { key: 'super_admin' } });
  if (!role) throw new Error('Run the seed first: npm run db:seed');
  const data = {
    name, roleId: role.id, passwordHash: await hashPassword(secret), isActive: true, deletedAt: null,
    totpEnabled: false, totpSecretEnc: null, failedLogins: 0, lockedUntil: null,
  };
  const user = await prisma.user.upsert({ where: { email }, create: { email, ...data }, update: data });
  await prisma.session.deleteMany({ where: { userId: user.id } });
  console.log(`Super Administrator ready: ${email}`);
}

main()
  .catch((err: Error) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
