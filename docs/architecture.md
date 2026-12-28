# Architecture

One Node process serves the REST API, server-rendered HTML, sitemaps, uploads and the built assets.

```
Browser ─ Nginx (TLS) ─ Express ─┬─ /api/*            JSON API
                                 ├─ /en/*, /pt/*      SSR (React) from database content
                                 ├─ /sitemap*, /robots.txt
                                 ├─ /admin/*          client-rendered dashboard, noindex
                                 └─ /uploads, /assets
                        MySQL / MariaDB (Prisma)
```

## Rendering
`server/src/public/resolve.ts` turns a URL into page data plus SEO data. The server renders it with
`web/src/entry-server.tsx` and embeds the same payload for hydration. Client navigation calls
`GET /api/public/page`, which uses the same resolver, so both paths cannot diverge.

## Content model
- `Page` + `PageTranslation`: every static and division page; content is an ordered list of typed sections.
  The homepage sections are the home page's sections.
- `BusinessDivision` and `Service` extend division pages.
- `Product`, `Article` and their translations hang under the Products and Insights pages.
- `SeoMetadata` is keyed by (entity, id, language).
- Pages, products, articles, users and enquiries are soft deleted.

## Caching and background work
Site chrome and settings are cached in memory for one minute and cleared on every admin write. Scheduled
publication is evaluated at query time, so no worker or queue is needed, and therefore no Redis.
Run a single process. To scale to several, move the cache and rate-limit store to Redis first.

## Security
- Sessions: random token in an HttpOnly, SameSite=Strict cookie; only its hash is stored; 8 hour lifetime.
- CSRF: per-session token header plus an Origin check.
- Passwords: scrypt. Optional TOTP two-factor. Account lock after 5 failures; rate limits on login and forms.
- Secrets (SMTP password, GitHub token, TOTP keys): AES-256-GCM with `APP_ENCRYPTION_KEY`.
- Uploads: decoded and re-encoded to WebP with sharp; originals and SVG are never served.
- Rich text is rendered as React elements, never injected as HTML. Helmet sets a content security policy.
- Permissions are enforced on the server for every admin route and written to an audit log.
