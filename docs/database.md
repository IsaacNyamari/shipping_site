# Database

MySQL 8 or MariaDB 10.4 or later (use a supported release in production). Schema: `server/prisma/schema.prisma`; migrations: `server/prisma/migrations`.
Lists (image ids, image widths, recipients, page sections) are stored in JSON columns.

```powershell
npm run db:migrate
```

`db:migrate` applies committed migrations (safe for production). To create a migration after editing the schema:

```powershell
npx -w server prisma migrate dev --name describe_change
```

`prisma migrate dev` reads `DATABASE_URL` from the shell or `server/.env`.

`npm run db:seed` (after a build) creates missing roles, permissions, pages, categories and menus and never
overwrites edits. Run it on first installation. Running it again later recreates seed pages you deleted.
