# EG Agri Import & Export Lda: corporate website and administration

Bilingual (English and Portuguese) server-rendered website, CMS, enquiry management, SEO tooling and
GitHub-based deployment for EG AGRI IMPORT & EXPORT, LIMITADA, Beira, Mozambique.

React, TypeScript, Vite, Tailwind, Express, Prisma, MySQL 8 or MariaDB 10.4+. Node 22 or later.

## Local setup (PowerShell)

```powershell
npm ci
Copy-Item .env.example .env      # then set APP_ENCRYPTION_KEY and DATABASE_URL
# start MySQL (XAMPP Control Panel) and create an empty database called eg_agri
npm run db:generate
npm run db:migrate
npm run build
npm run db:seed                  # pages, divisions, categories, roles, menus
npm run admin:create             # first Super Administrator
npm run images:import            # adds the bundled photographs (db:seed also does this)
npm run dev
```

Site: http://localhost:4000/en/ · Dashboard: http://localhost:4000/admin

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Server with Vite middleware and hot reload |
| `npm run typecheck` / `npm run lint` | Static validation |
| `npm run build` / `npm start` | Production build and start (set `NODE_ENV=production`) |
| `npm run verify` | Type check, lint and build |

There is no automated test suite.

## Layout

- `shared/`: validation schemas, types, constants, interface translations
- `server/`: API, rendering, SEO files, Prisma schema, migrations, seed content
- `web/`: public site and admin dashboard
- `deploy/`, `.github/workflows/`: deployment

## Documentation

[Architecture](docs/architecture.md) · [Environment](docs/environment.md) · [Database](docs/database.md) ·
[Administration](docs/admin-guide.md) · [GitHub and CI/CD](docs/github-cicd.md) · [Server deployment](docs/deployment.md) ·
[Backup and recovery](docs/backup-recovery.md) · [SEO](docs/seo.md) · [Keyword research](docs/keyword-research.md) ·
[Search Console](docs/google-search-console.md) · [Analytics](docs/google-analytics.md) ·
[Business Profile](docs/google-business-profile.md) · [Launch checklist](docs/launch-checklist.md)

## Before launch

Confirm the address against the licence documents, add real contact details, and confirm which activities
the company is authorised to perform. See the launch checklist.
