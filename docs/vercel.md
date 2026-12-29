# Deploying to Vercel

The same code runs on a VPS (see deployment.md) and on Vercel. `vercel.json`, `api/index.mjs` and
`server/src/vercel.ts` are used only by Vercel.

## Services
- A PostgreSQL database (Prisma Postgres from the Vercel Marketplace sets `DATABASE_URL`).
- A public Vercel Blob store connected to the project. It sets `BLOB_READ_WRITE_TOKEN`.

## Environment variables
`DATABASE_URL`, `APP_ENCRYPTION_KEY`, `SITE_ENV`, and `SITE_URL` once a custom domain is used
(otherwise the Vercel production address is used).

## First setup
Builds do not change the database. With the production `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN`
in the environment, after `npm run build`:

    npm run db:migrate && npm run db:seed && npm run admin:create && npm run images:import

The VPS guide, `deploy/backup.sh`, `deploy/restore.sh` and `deploy/db-env.sh` were written for MySQL
and no longer work with this schema.

## Differences from the VPS
- Page settings are cached per function instance, so an edit can take up to a minute to appear everywhere.
- Login and enquiry rate limits are counted per instance, so they are weaker than on one server.
- Images over 4 MB are scaled down in the browser before upload (Vercel's request limit is 4.5 MB).
- The dashboard's GitHub deployment screen and `.github/workflows/deploy.yml` target the VPS.
