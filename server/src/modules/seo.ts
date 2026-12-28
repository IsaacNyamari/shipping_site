import { LOCALES, redirectSchema, seoSchema, type Locale } from '@eg/shared';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../env';
import { audit } from '../lib/audit';
import { clearCache } from '../lib/cache';
import { HttpError } from '../lib/errors';
import { list } from '../lib/json';
import { prisma } from '../lib/prisma';
import { getSetting } from '../lib/settings';
import { can } from '../middleware/auth';
import { parseBlocks } from '../public/resolve';
import { truncate } from '../public/seo';
import { SITEMAP_KINDS, sitemapEntries, robotsTxt } from '../public/sitemap';
import { isVisible, joinPath, parentPaths, urlFor, urlSnapshot } from '../public/urls';
import { searchConsoleConfigured, searchConsoleReport } from './searchConsole';

export const seoRouter = Router();
seoRouter.use(['/seo', '/redirects'], can('seo.manage'));

interface Target {
  type: 'page' | 'product' | 'article';
  id: string;
  locale: Locale;
  name: string;
  url: string;
  published: boolean;
  summary: string;
  body: string;
  imageId: string | null;
  isSearch: boolean;
}

async function targets(): Promise<Target[]> {
  const [pages, products, articles, productBase, articleBase] = await Promise.all([
    prisma.page.findMany({ where: { deletedAt: null }, include: { translations: true }, orderBy: { createdAt: 'asc' } }),
    prisma.product.findMany({ where: { deletedAt: null }, include: { translations: true } }),
    prisma.article.findMany({ where: { deletedAt: null }, include: { translations: true } }),
    parentPaths('PRODUCTS'),
    parentPaths('INSIGHTS'),
  ]);
  return [
    ...pages.flatMap((p) =>
      p.translations.map((t): Target => ({
        type: 'page', id: p.id, locale: t.locale, name: t.title, url: urlFor(t.locale, t.path),
        published: isVisible(p), summary: t.intro,
        body: parseBlocks(t.blocks)
          .map((b) => [b.body, b.href && `[x](${b.href})`, b.href2 && `[x](${b.href2})`,
            ...b.items.map((i) => (i.href ? `[x](${i.href})` : ''))].join(' '))
          .join(' '),
        imageId: p.imageId, isSearch: p.type === 'SEARCH',
      })),
    ),
    ...products.flatMap((p) =>
      p.translations.map((t): Target => ({
        type: 'product', id: p.id, locale: t.locale, name: t.name,
        url: urlFor(t.locale, joinPath(productBase[t.locale] ?? 'products', t.slug)),
        published: isVisible(p), summary: t.description, body: t.description, imageId: list<string>(p.imageIds)[0] ?? null, isSearch: false,
      })),
    ),
    ...articles.flatMap((a) =>
      a.translations.map((t): Target => ({
        type: 'article', id: a.id, locale: t.locale, name: t.title,
        url: urlFor(t.locale, joinPath(articleBase[t.locale] ?? 'insights', t.slug)),
        published: isVisible(a), summary: t.excerpt || t.body, body: t.body, imageId: a.featuredImageId, isSearch: false,
      })),
    ),
  ];
}

/** Checks computed from stored content. They describe completeness, not expected ranking. */
async function report() {
  const [list, metas, media, redirects, live, settings] = await Promise.all([
    targets(),
    prisma.seoMetadata.findMany(),
    prisma.media.findMany({ where: { deletedAt: null } }),
    prisma.redirect.findMany(),
    urlSnapshot(),
    getSetting('site'),
  ]);
  const known = new Set([...live.values(), ...redirects.map((r) => r.fromPath)]);
  const rows = list.map((t) => {
    const meta = metas.find((m) => m.entityType === t.type && m.entityId === t.id && m.locale === t.locale);
    const title = meta?.title || [t.name, settings.titleSuffix].filter(Boolean).join(' | ');
    const description = meta?.description || truncate(t.summary);
    const picture = media.find((m) => m.id === (meta?.ogImageId || t.imageId));
    const main = media.find((m) => m.id === t.imageId);
    const links = [...t.body.matchAll(/\]\((\/[^)\s]*)\)/g)].map((m) => m[1]!.split(/[?#]/)[0]!);
    const broken = [...new Set(links.filter((l) => !known.has(l) && !l.startsWith('/uploads/')))];
    return { t, meta, title, description, picture, main, broken };
  });
  const count = (values: string[]) => values.reduce((m, v) => m.set(v, (m.get(v) ?? 0) + 1), new Map<string, number>());
  const published = rows.filter((r) => r.t.published && !r.t.isSearch && !r.meta?.noindex);
  const titles = count(published.map((r) => `${r.t.locale}:${r.title}`));
  const descriptions = count(published.map((r) => `${r.t.locale}:${r.description}`));

  return rows.map(({ t, meta, title, description, picture, main, broken }) => {
    const issues: string[] = [];
    if (!t.name.trim()) issues.push('Missing H1 heading');
    if (!title.trim()) issues.push('Missing title');
    if (title.length > 60) issues.push(`Title is ${title.length} characters (over 60 may be cut off)`);
    if (!meta?.title) issues.push('No custom title');
    if (!description) issues.push('Missing meta description');
    else if (!meta?.description) issues.push('No custom meta description');
    else if (description.length > 160) issues.push(`Description is ${description.length} characters (over 160 may be cut off)`);
    if (meta?.canonicalUrl) issues.push('Custom canonical set: excluded from sitemap if it points elsewhere');
    if (!picture && !settings.defaultOgImageId) issues.push('Missing social sharing image');
    if (main && !(t.locale === 'pt' ? main.altPt : main.altEn)) issues.push('Main image is missing alt text');
    if (t.published && titles.get(`${t.locale}:${title}`)! > 1) issues.push('Duplicate title');
    if (t.published && description && descriptions.get(`${t.locale}:${description}`)! > 1) issues.push('Duplicate description');
    for (const link of broken) issues.push(`Broken internal link: ${link}`);
    if (!t.published) issues.push('Not published (excluded from sitemap)');
    return {
      type: t.type, id: t.id, locale: t.locale, name: t.name, url: t.url, published: t.published,
      title, description, issues, seo: meta ?? null,
    };
  });
}

seoRouter.get('/seo', async (_req, res) => {
  res.json({ siteUrl: env.SITE_URL, rows: await report() });
});

const params = z.object({ type: z.enum(['page', 'product', 'article']), id: z.string(), locale: z.enum(LOCALES) });

seoRouter.put('/seo/:type/:id/:locale', async (req, res) => {
  const { type, id, locale } = params.parse(req.params);
  const input = seoSchema.parse(req.body);
  const key = { entityType: type, entityId: id, locale };
  await prisma.seoMetadata.upsert({
    where: { entityType_entityId_locale: key },
    create: { ...key, ...input },
    update: input,
  });
  clearCache();
  await audit(req, 'seo.update', type, id, locale);
  res.json({ ok: true });
});

seoRouter.get('/seo/status', async (_req, res) => {
  const [settings, counts, redirects, rows] = await Promise.all([
    getSetting('site'),
    Promise.all(SITEMAP_KINDS.map(async (k) => [k, (await sitemapEntries(k)).length] as const)),
    prisma.redirect.count(),
    report(),
  ]);
  res.json({
    indexable: env.indexable,
    sitemapUrl: `${env.SITE_URL}/sitemap.xml`,
    sitemapCounts: Object.fromEntries(counts),
    robots: robotsTxt(env.indexable),
    redirects,
    pagesChecked: rows.length,
    pagesWithCustomMetadata: rows.filter((r) => r.seo?.title && r.seo.description).length,
    brokenLinks: rows.flatMap((r) =>
      r.issues.filter((i) => i.startsWith('Broken internal link')).map((i) => ({ page: r.url, issue: i })),
    ),
    integrations: {
      googleVerification: Boolean(settings.googleVerification),
      bingVerification: Boolean(settings.bingVerification),
      ga4: Boolean(settings.ga4Id),
      gtm: Boolean(settings.gtmId),
      searchConsole: searchConsoleConfigured() && Boolean(settings.searchConsoleProperty),
    },
  });
});

seoRouter.get('/seo/search-console', async (_req, res) => {
  const { searchConsoleProperty } = await getSetting('site');
  if (!searchConsoleConfigured() || !searchConsoleProperty) {
    res.json({ configured: false });
    return;
  }
  res.json({ configured: true, ...(await searchConsoleReport(searchConsoleProperty)) });
});

seoRouter.get('/redirects', async (_req, res) => {
  res.json(await prisma.redirect.findMany({ orderBy: { createdAt: 'desc' } }));
});

seoRouter.post('/redirects', async (req, res) => {
  const input = redirectSchema.parse(req.body);
  const live = new Set((await urlSnapshot()).values());
  if (live.has(input.fromPath)) throw new HttpError(409, 'That address is a live page and cannot be redirected');
  /* Resolve the destination so no chain or loop can be created. */
  const next = await prisma.redirect.findUnique({ where: { fromPath: input.toPath } });
  const toPath = next?.toPath ?? input.toPath;
  if (toPath === input.fromPath) throw new HttpError(400, 'This redirect would loop');
  await prisma.redirect.updateMany({ where: { toPath: input.fromPath }, data: { toPath } });
  const row = await prisma.redirect.upsert({
    where: { fromPath: input.fromPath },
    create: { ...input, toPath },
    update: { toPath, statusCode: input.statusCode },
  });
  await audit(req, 'redirect.save', 'redirect', row.id, `${row.fromPath} -> ${row.toPath}`);
  res.status(201).json(row);
});

seoRouter.delete('/redirects/:id', async (req, res) => {
  await prisma.redirect.delete({ where: { id: String(req.params.id) } });
  await audit(req, 'redirect.delete', 'redirect', String(req.params.id));
  res.json({ ok: true });
});
