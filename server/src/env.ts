import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production']).default('development'),
  /** Only "production" may be indexed by search engines. */
  SITE_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  PORT: z.coerce.number().int().default(4000),
  SITE_URL: z.string().url().default('http://localhost:4000'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  APP_ENCRYPTION_KEY: z
    .string()
    .trim()
    .regex(/^[0-9a-fA-F]{64}$/, 'APP_ENCRYPTION_KEY must be 64 hexadecimal characters (32 bytes)'),
  UPLOAD_DIR: z.string().default(''),
  /** Set by Vercel when a Blob store is connected. Uploads then go to Blob instead of disk. */
  BLOB_READ_WRITE_TOKEN: z.string().default(''),
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(1),
  GITHUB_TOKEN: z.string().default(''),
  DEPLOY_REPORT_SECRET: z.string().default(''),
  GOOGLE_SERVICE_ACCOUNT_FILE: z.string().default(''),
  APP_COMMIT: z.string().default(''),
});

/* Vercel supplies the production host and commit, so they need not be configured by hand. */
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const parsed = schema.safeParse({
  ...process.env,
  SITE_URL: process.env.SITE_URL || (vercelHost ? `https://${vercelHost}` : undefined),
  APP_COMMIT: process.env.APP_COMMIT || process.env.VERCEL_GIT_COMMIT_SHA,
});
if (!parsed.success) {
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) console.error(`  ${issue.path.join('.')}: ${issue.message}`);
  process.exit(1);
}

/* Source files live in src/ and bundles in dist/: both are one level below the server folder. */
const here = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.basename(here) === 'lib' ? path.resolve(here, '../..') : path.resolve(here, '..');
const repoRoot = path.resolve(serverRoot, '..');

export const env = {
  ...parsed.data,
  SITE_URL: parsed.data.SITE_URL.replace(/\/+$/, ''),
  repoRoot,
  webRoot: path.join(repoRoot, 'web'),
  uploadDir: path.resolve(repoRoot, parsed.data.UPLOAD_DIR || 'uploads'),
  isProd: parsed.data.NODE_ENV === 'production',
  indexable: parsed.data.SITE_ENV === 'production',
};
