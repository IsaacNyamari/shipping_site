import { LOCALES, type Locale } from '@eg/shared';
import { list } from '../lib/json';
import { imageLookup } from '../lib/media';
import { prisma } from '../lib/prisma';
import { absolute } from './seo';
import { joinPath, parentPaths, urlFor, visible } from './urls';

export type SitemapKind = 'pages' | 'products' | 'articles';
export const SITEMAP_KINDS: SitemapKind[] = ['pages', 'products', 'articles'];

export interface SitemapEntry {
  loc: string;
  locale: Locale;
  lastmod: Date;
  alternates: Partial<Record<Locale, string>>;
  images: string[];
}

interface Item {
  id: string;
  updatedAt: Date;
  imageId: string | null | undefined;
  translations: { locale: Locale; url: string; updatedAt?: Date }[];
}

async function items(kind: SitemapKind): Promise<Item[]> {
  if (kind === 'pages') {
    const rows = await prisma.page.findMany({
      where: { ...visible(), type: { not: 'SEARCH' } },
      include: { translations: true },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((p) => ({
      id: p.id,
      updatedAt: p.updatedAt,
      imageId: p.imageId,
      translations: p.translations.map((t) => ({ locale: t.locale, url: urlFor(t.locale, t.path), updatedAt: t.updatedAt })),
    }));
  }
  if (kind === 'products') {
    const base = await parentPaths('PRODUCTS');
    const rows = await prisma.product.findMany({
      where: { ...visible(), category: { isVisible: true } },
      include: { translations: true },
    });
    return rows.map((p) => ({
      id: p.id,
      updatedAt: p.updatedAt,
      imageId: list<string>(p.imageIds)[0],
      translations: p.translations.flatMap((t) =>
        base[t.locale] === undefined ? [] : [{ locale: t.locale, url: urlFor(t.locale, joinPath(base[t.locale]!, t.slug)) }],
      ),
    }));
  }
  const base = await parentPaths('INSIGHTS');
  const rows = await prisma.article.findMany({ where: visible(), include: { translations: true } });
  return rows.map((a) => ({
    id: a.id,
    updatedAt: a.updatedAt,
    imageId: a.featuredImageId,
    translations: a.translations.flatMap((t) =>
      base[t.locale] === undefined ? [] : [{ locale: t.locale, url: urlFor(t.locale, joinPath(base[t.locale]!, t.slug)) }],
    ),
  }));
}

/** Canonical, indexable, published URLs only. */
export async function sitemapEntries(kind: SitemapKind): Promise<SitemapEntry[]> {
  const list = await items(kind);
  const entityType = kind.slice(0, -1);
  const metas = await prisma.seoMetadata.findMany({ where: { entityType } });
  const metaFor = (id: string, locale: Locale) => metas.find((m) => m.entityId === id && m.locale === locale);
  const image = await imageLookup(list.map((i) => i.imageId), 'en');

  return list.flatMap((item) => {
    const eligible = item.translations.filter((t) => {
      const m = metaFor(item.id, t.locale);
      const canonicalElsewhere = m?.canonicalUrl && absolute(m.canonicalUrl) !== absolute(t.url);
      return !m?.noindex && m?.includeInSitemap !== false && !canonicalElsewhere;
    });
    const alternates = Object.fromEntries(eligible.map((t) => [t.locale, absolute(t.url)]));
    const picture = image(item.imageId);
    return eligible.map((t) => ({
      loc: absolute(t.url),
      locale: t.locale,
      lastmod: t.updatedAt && t.updatedAt > item.updatedAt ? t.updatedAt : item.updatedAt,
      alternates,
      images: picture ? [absolute(picture.src)] : [],
    }));
  });
}

const xml = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function renderSitemap(entries: SitemapEntry[]) {
  const urls = entries.map((e) => {
    const links = LOCALES.flatMap((l) =>
      e.alternates[l] ? [`<xhtml:link rel="alternate" hreflang="${l}" href="${xml(e.alternates[l])}"/>`] : [],
    );
    if (e.alternates.en) {
      links.push(`<xhtml:link rel="alternate" hreflang="x-default" href="${xml(e.alternates.en)}"/>`);
    }
    const images = e.images.map((src) => `<image:image><image:loc>${xml(src)}</image:loc></image:image>`);
    return `<url><loc>${xml(e.loc)}</loc><lastmod>${e.lastmod.toISOString()}</lastmod>${links.join('')}${images.join('')}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>`;
}

export const renderSitemapIndex = () => `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${SITEMAP_KINDS.map((k) => `<sitemap><loc>${xml(absolute(`/sitemaps/${k}.xml`))}</loc></sitemap>`).join('\n')}
</sitemapindex>`;

export const robotsTxt = (indexable: boolean) =>
  indexable
    ? `User-agent: *\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${absolute('/sitemap.xml')}\n`
    : 'User-agent: *\nDisallow: /\n';
