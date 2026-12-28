import { isLocale, type Locale } from '@eg/shared';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import express, { Router, type Request, type Response } from 'express';
import helmet from 'helmet';
import path from 'node:path';
import { pinoHttp } from 'pino-http';
import type { ViteDevServer } from 'vite';
import { env } from './env';
import { logger } from './lib/logger';
import { prisma } from './lib/prisma';
import { getSetting } from './lib/settings';
import { loadUser, requireAuth } from './middleware/auth';
import { errorHandler } from './middleware/error';
import { apiLimiter, sameOrigin } from './middleware/security';
import { authRouter } from './modules/auth';
import { contentRouter } from './modules/content';
import { dashboardRouter } from './modules/dashboard';
import { enquiriesRouter, publicEnquiryRouter } from './modules/enquiries';
import { deployReportRouter, githubRouter } from './modules/github';
import { mediaRouter } from './modules/media';
import { seoRouter } from './modules/seo';
import { settingsRouter } from './modules/settings';
import { usersRouter } from './modules/users';
import { notFoundPage, resolve } from './public/resolve';
import { getSite } from './public/site';
import { renderSitemap, renderSitemapIndex, robotsTxt, SITEMAP_KINDS, sitemapEntries } from './public/sitemap';
import { createRenderer } from './render';

function parseLocation(raw: string) {
  const url = new URL(raw, 'http://local');
  const [, first = '', ...rest] = url.pathname.split('/');
  return { url, locale: isLocale(first) ? first : null, path: rest.filter(Boolean).join('/') };
}

/** Preview of unpublished content is limited to signed-in content editors. */
async function wantsPreview(req: Request, query: URLSearchParams) {
  if (query.get('preview') !== '1') return false;
  const user = await loadUser(req);
  return Boolean(user?.permissions.includes('content.manage'));
}

async function payload(req: Request, locale: Locale, pagePath: string, url: URL) {
  const preview = await wantsPreview(req, url.searchParams);
  const [site, resolved] = await Promise.all([
    getSite(locale),
    resolve({ locale, path: pagePath, query: url.searchParams, preview }),
  ]);
  return { site, resolved, url: url.pathname + url.search, preview };
}

async function findRedirect(pathname: string) {
  const bare = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const found = await prisma.redirect.findFirst({ where: { fromPath: { in: [pathname, bare, `${bare}/`] } } });
  if (found) await prisma.redirect.update({ where: { id: found.id }, data: { hits: { increment: 1 } } });
  return found;
}

export function createApp(vite: ViteDevServer | null) {
  const app = express();
  const renderer = createRenderer(vite);
  app.set('trust proxy', env.TRUST_PROXY);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: env.isProd
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'", 'https://www.googletagmanager.com'],
              styleSrc: ["'self'", "'unsafe-inline'"],
              imgSrc: ["'self'", 'data:', 'https://www.google-analytics.com', 'https://www.googletagmanager.com'],
              connectSrc: ["'self'", 'https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://www.googletagmanager.com'],
              frameSrc: ['https://www.google.com', 'https://www.googletagmanager.com'],
              objectSrc: ["'none'"],
              baseUri: ["'self'"],
              formAction: ["'self'"],
              frameAncestors: ["'none'"],
              upgradeInsecureRequests: env.SITE_URL.startsWith('https') ? [] : null,
            },
          }
        : false,
      crossOriginEmbedderPolicy: false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      strictTransportSecurity: env.SITE_URL.startsWith('https') ? { maxAge: 31_536_000 } : false,
    }),
  );
  app.use((_req, res, next) => {
    if (!env.indexable) res.set('X-Robots-Tag', 'noindex, nofollow');
    next();
  });
  app.use(compression());
  if (env.isProd) app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === '/api/health' } }));

  /* ---------- API ---------- */
  const api = Router();
  api.use((_req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
    next();
  });
  api.get('/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ok', commit: env.APP_COMMIT });
    } catch {
      res.status(503).json({ status: 'database unavailable' });
    }
  });
  api.use(deployReportRouter);
  api.use(apiLimiter, cookieParser(), sameOrigin, express.json({ limit: '600kb' }));
  api.get('/public/page', async (req, res) => {
    const { url, locale, path: pagePath } = parseLocation(String(req.query.url ?? '/en/'));
    const { preview: _p, ...data } = await payload(req, locale ?? 'en', locale ? pagePath : 'not-found', url);
    res.json(data);
  });
  api.use('/public', publicEnquiryRouter);
  api.use('/auth', authRouter);
  const admin = Router();
  admin.use(requireAuth);
  admin.use(
    dashboardRouter, usersRouter, contentRouter, mediaRouter, enquiriesRouter, seoRouter, settingsRouter, githubRouter,
  );
  api.use('/admin', admin);
  api.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });
  app.use('/api', api);

  /* ---------- SEO files and static assets ---------- */
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(robotsTxt(env.indexable));
  });
  app.get('/sitemap.xml', (_req, res) => {
    res.type('application/xml').send(renderSitemapIndex());
  });
  app.get('/sitemaps/:file', async (req, res, next) => {
    const kind = SITEMAP_KINDS.find((k) => `${k}.xml` === req.params.file);
    if (!kind) return next();
    res.type('application/xml').send(renderSitemap(await sitemapEntries(kind)));
  });

  app.use('/uploads', express.static(env.uploadDir, { immutable: true, maxAge: '30d', fallthrough: false, index: false }));
  if (vite) app.use(vite.middlewares);
  else {
    const client = path.join(env.webRoot, 'dist/client');
    app.use('/assets', express.static(path.join(client, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
    app.use(express.static(client, { index: false, maxAge: '1h', redirect: false }));
  }

  /* ---------- HTML ---------- */
  app.use(cookieParser(), async (req: Request, res: Response) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.status(405).set('Allow', 'GET, HEAD').end();
      return;
    }
    const { url, locale, path: pagePath } = parseLocation(req.originalUrl);
    res.set('Cache-Control', 'no-cache');

    if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) {
      res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }).type('html');
      res.send(await renderer.admin(req.originalUrl));
      return;
    }

    /* One hop: an explicit redirect wins, otherwise normalise case and slashes. */
    const moved = await findRedirect(url.pathname);
    if (moved) {
      res.redirect(moved.statusCode, moved.toPath + url.search);
      return;
    }
    if (url.pathname === '/') {
      const { defaultLocale } = await getSetting('site');
      res.redirect(302, `/${defaultLocale}/${url.search}`);
      return;
    }
    const lower = url.pathname.toLowerCase().replace(/\/{2,}/g, '/');
    const target = /^\/(en|pt)\/?$/.test(lower) ? `${lower.slice(0, 3)}/` : lower.replace(/\/+$/, '');
    if (target !== url.pathname && /^\/(en|pt)(\/|$)/.test(target)) {
      const further = await findRedirect(target);
      res.redirect(301, (further?.toPath ?? target) + url.search);
      return;
    }

    if (!locale) {
      const site = await getSite('en');
      const missing = await notFoundPage(site);
      res.status(404).type('html').send(await renderer.page({ site, resolved: missing, url: url.pathname }));
      return;
    }
    const data = await payload(req, locale, pagePath, url);
    if (data.preview) res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' });
    const { preview: _p, ...appPayload } = data;
    res.status(data.resolved.status).type('html').send(await renderer.page(appPayload));
  });

  app.use(errorHandler);
  return app;
}
