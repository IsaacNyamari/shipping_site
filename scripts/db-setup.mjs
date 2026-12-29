/*
 * First-time setup of the hosted database. Reads DATABASE_URL from .env.production.local.
 *   node scripts/db-setup.mjs          migrate, seed, import photographs
 *   node scripts/db-setup.mjs admin    create the first administrator (asks for the details)
 */
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
for (const file of ['.env.production.local', '.env.local']) {
  if (existsSync(path.join(root, file))) process.loadEnvFile(path.join(root, file));
}
if (!process.env.DATABASE_URL) throw new Error('Paste the connection string after DATABASE_URL= in .env.production.local and save.');

/* Required at startup; nothing is encrypted during setup. */
const env = { ...process.env, APP_ENCRYPTION_KEY: randomBytes(32).toString('hex') };
const admin = process.argv[2] === 'admin';
if (!admin && !env.BLOB_READ_WRITE_TOKEN) throw new Error('BLOB_READ_WRITE_TOKEN is missing. Run: vercel env pull');

const steps = admin
  ? [['server/dist/create-admin.js']]
  : [
      ['node_modules/prisma/build/index.js', 'migrate', 'deploy', '--schema', 'server/prisma/schema.prisma'],
      ['server/dist/seed.js'],
      ['server/dist/import-images.js'],
    ];
for (const args of steps) {
  const { status } = spawnSync(process.execPath, args, { cwd: root, env, stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
}
