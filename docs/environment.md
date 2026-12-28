# Environment variables

See `.env.example`. In production the file is `<deploy-path>/shared/.env` (mode 600).

| Variable | Required | Notes |
|---|---|---|
| `NODE_ENV` | yes | `production` on the server |
| `SITE_ENV` | yes | Only `production` allows indexing. Anything else sends `noindex` and a disallow-all robots.txt |
| `SITE_URL` | yes | Canonical origin, `https://…`, no trailing slash |
| `PORT` | no | Default 4000. Write it in `.env`: the health check reads it |
| `DATABASE_URL` | yes | MySQL connection string (percent-encode special characters) |
| `APP_ENCRYPTION_KEY` | yes | 64 hex characters. Back it up separately |
| `UPLOAD_DIR` | production | `<deploy-path>/shared/uploads` |
| `TRUST_PROXY` | no | Proxy hops, default 1 |
| `GITHUB_TOKEN` | no | Alternative to saving the token in the dashboard |
| `DEPLOY_REPORT_SECRET` | no | Verifies workflow status reports |
| `GOOGLE_SERVICE_ACCOUNT_FILE` | no | Search Console data |

Analytics and verification identifiers are set in the dashboard, not here.
