import type { Locale } from '@eg/shared';
import { prisma } from '../lib/prisma';

export const urlFor = (locale: Locale, path: string) => (path ? `/${locale}/${path}` : `/${locale}/`);
export const joinPath = (parent: string, slug: string) => (parent ? `${parent}/${slug}` : slug);

/** Prisma filter for content that the public may see. */
export const visible = () => ({
  deletedAt: null,
  OR: [{ status: 'PUBLISHED' as const }, { status: 'SCHEDULED' as const, publishAt: { lte: new Date() } }],
});

export function isVisible(item: { status: string; publishAt: Date | null; deletedAt: Date | null }) {
  if (item.deletedAt) return false;
  return item.status === 'PUBLISHED' || (item.status === 'SCHEDULED' && !!item.publishAt && item.publishAt <= new Date());
}

/** Base path of the listing page that holds products or articles, per locale. */
export async function parentPaths(type: 'PRODUCTS' | 'INSIGHTS') {
  const rows = await prisma.pageTranslation.findMany({ where: { page: { type, deletedAt: null } } });
  return Object.fromEntries(rows.map((r) => [r.locale, r.path])) as Partial<Record<Locale, string>>;
}

/** Every published URL keyed by entity and locale; used to create redirects when URLs change. */
export async function urlSnapshot(): Promise<Map<string, string>> {
  const [pages, products, articles, productBase, articleBase] = await Promise.all([
    prisma.pageTranslation.findMany({ where: { page: visible() } }),
    prisma.productTranslation.findMany({ where: { product: visible() } }),
    prisma.articleTranslation.findMany({ where: { article: visible() } }),
    parentPaths('PRODUCTS'),
    parentPaths('INSIGHTS'),
  ]);
  const map = new Map<string, string>();
  for (const p of pages) map.set(`page:${p.pageId}:${p.locale}`, urlFor(p.locale, p.path));
  for (const p of products) {
    const base = productBase[p.locale];
    if (base !== undefined) map.set(`product:${p.productId}:${p.locale}`, urlFor(p.locale, joinPath(base, p.slug)));
  }
  for (const a of articles) {
    const base = articleBase[a.locale];
    if (base !== undefined) map.set(`article:${a.articleId}:${a.locale}`, urlFor(a.locale, joinPath(base, a.slug)));
  }
  return map;
}

/** Runs a content write and adds 301 redirects for every published URL that moved, without chains. */
export async function withRedirects<T>(write: () => Promise<T>): Promise<T> {
  const before = await urlSnapshot();
  const result = await write();
  const after = await urlSnapshot();
  for (const [key, from] of before) {
    const to = after.get(key);
    if (!to || to === from) continue;
    await prisma.$transaction([
      prisma.redirect.deleteMany({ where: { fromPath: to } }),
      prisma.redirect.updateMany({ where: { toPath: from }, data: { toPath: to } }),
      prisma.redirect.upsert({ where: { fromPath: from }, create: { fromPath: from, toPath: to }, update: { toPath: to } }),
    ]);
  }
  /* A live URL must never also be a redirect source. */
  await prisma.redirect.deleteMany({ where: { fromPath: { in: [...after.values()] } } });
  return result;
}
