import {
  blockSchema, type ArticleSummary, type Block, type Locale, type NavLink, type PageData, type ProductSummary,
  type RenderBlock, type Resolved, type SitePayload,
} from '@eg/shared';
import type { Page, PageTranslation, Prisma } from '@prisma/client';
import { z } from 'zod';
import { list } from '../lib/json';
import { imageLookup } from '../lib/media';
import { prisma } from '../lib/prisma';
import { absolute, buildSeo, truncate } from './seo';
import { getSite } from './site';
import { sitemapEntries } from './sitemap';
import { joinPath, urlFor, visible } from './urls';

export interface ResolveOptions {
  locale: Locale;
  /** Path after the locale prefix, without slashes at either end. */
  path: string;
  query: URLSearchParams;
  /** Include unpublished content (authenticated editors only). */
  preview: boolean;
}

type Row = PageTranslation & { page: Page };

export const parseBlocks = (value: Prisma.JsonValue): Block[] => {
  const parsed = z.array(blockSchema).safeParse(list(value));
  return parsed.success ? parsed.data : [];
};

const crumbs = (site: SitePayload, ...rest: NavLink[]): NavLink[] => [
  { label: site.messages['nav.home']!, href: urlFor(site.locale, '') },
  ...rest,
];

export async function resolve(options: ResolveOptions): Promise<Resolved> {
  const { locale, path, preview } = options;
  const site = await getSite(locale);
  const gate = preview ? { deletedAt: null } : visible();

  const row = await prisma.pageTranslation.findFirst({ where: { locale, path, page: gate }, include: { page: true } });
  if (row) return resolvePage(site, row, options);

  const cut = path.lastIndexOf('/');
  const parent = await prisma.pageTranslation.findFirst({
    where: { locale, path: cut < 0 ? '' : path.slice(0, cut), page: { ...gate, type: { in: ['PRODUCTS', 'INSIGHTS'] } } },
    include: { page: true },
  });
  if (parent) {
    const slug = path.slice(cut + 1);
    const found =
      parent.page.type === 'PRODUCTS'
        ? await resolveProduct(site, parent, slug, preview)
        : await resolveArticle(site, parent, slug, preview);
    if (found) return found;
  }
  return notFoundPage(site);
}

export async function notFoundPage(site: SitePayload): Promise<Resolved> {
  const pt = site.locale === 'pt';
  const title = pt ? 'Página não encontrada' : 'Page not found';
  const intro = pt
    ? 'A página que procura não existe ou foi movida.'
    : 'The page you are looking for does not exist or has moved.';
  const url = urlFor(site.locale, '404');
  return {
    status: 404,
    page: {
      kind: 'notFound', locale: site.locale, title, intro, image: null, blocks: [],
      breadcrumbs: [], alternates: {},
    },
    seo: await buildSeo({
      site, entity: null, schema: 'WebPage', heading: title, summary: intro, url,
      alternates: {}, breadcrumbs: [], noindex: true,
    }),
  };
}

async function renderBlocks(blocks: Block[], locale: Locale): Promise<RenderBlock[]> {
  const image = await imageLookup(blocks.flatMap((b) => [b.imageId, ...b.imageIds]), locale);
  return blocks
    .filter((b) => b.visible)
    .map((b) => ({ ...b, image: image(b.imageId), images: b.imageIds.flatMap((id) => image(id) ?? []) }));
}

async function alternatesFor(pageId: string) {
  const rows = await prisma.pageTranslation.findMany({ where: { pageId } });
  return Object.fromEntries(rows.map((t) => [t.locale, urlFor(t.locale, t.path)])) as Partial<Record<Locale, string>>;
}

/** Breadcrumbs follow the URL: every ancestor path that is itself a page. */
async function trail(site: SitePayload, path: string, title: string, gate: Prisma.PageWhereInput) {
  const parts = path ? path.split('/') : [];
  const ancestors = parts.slice(0, -1).map((_, i) => parts.slice(0, i + 1).join('/'));
  const rows = ancestors.length
    ? await prisma.pageTranslation.findMany({ where: { locale: site.locale, path: { in: ancestors }, page: gate } })
    : [];
  const links = ancestors.flatMap((p) => {
    const found = rows.find((r) => r.path === p);
    return found ? [{ label: found.navLabel, href: urlFor(site.locale, p) }] : [];
  });
  return path ? crumbs(site, ...links, { label: title, href: urlFor(site.locale, path) }) : crumbs(site);
}

async function productSummaries(site: SitePayload, basePath: string, where: Prisma.ProductWhereInput) {
  const rows = await prisma.product.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: {
      translations: { where: { locale: site.locale } },
      category: { include: { translations: { where: { locale: site.locale } } } },
    },
  });
  const image = await imageLookup(rows.map((r) => list<string>(r.imageIds)[0]), site.locale);
  return rows.flatMap((r): ProductSummary[] => {
    const t = r.translations[0];
    const c = r.category.translations[0];
    return t && c
      ? [{
          name: t.name,
          href: urlFor(site.locale, joinPath(basePath, t.slug)),
          category: c.name,
          categorySlug: c.slug,
          availability: r.availability,
          excerpt: truncate(t.description, 140),
          image: image(list<string>(r.imageIds)[0]),
        }]
      : [];
  });
}

async function articleSummaries(site: SitePayload, basePath: string) {
  const rows = await prisma.article.findMany({
    where: { ...visible(), translations: { some: { locale: site.locale } } },
    orderBy: { publishedAt: 'desc' },
    take: 100,
    include: { translations: { where: { locale: site.locale } }, categories: true },
  });
  const image = await imageLookup(rows.map((r) => r.featuredImageId), site.locale);
  return rows.map((r): ArticleSummary => {
    const t = r.translations[0]!;
    return {
      title: t.title,
      href: urlFor(site.locale, joinPath(basePath, t.slug)),
      excerpt: t.excerpt || truncate(t.body, 180),
      author: r.authorName,
      publishedAt: (r.publishedAt ?? r.createdAt).toISOString(),
      categories: r.categories.map((c) => (site.locale === 'pt' ? c.namePt : c.nameEn)),
      image: image(r.featuredImageId),
    };
  });
}

async function resolvePage(site: SitePayload, row: Row, options: ResolveOptions): Promise<Resolved> {
  const { locale, preview } = options;
  const { page } = row;
  const url = urlFor(locale, row.path);
  const [blocks, alternates, image, breadcrumbs] = await Promise.all([
    renderBlocks(parseBlocks(row.blocks), locale),
    alternatesFor(page.id),
    imageLookup([page.imageId], locale),
    trail(site, row.path, row.navLabel, preview ? { deletedAt: null } : visible()),
  ]);
  const base = {
    locale, title: row.title, intro: row.intro, image: image(page.imageId), breadcrumbs, blocks, alternates,
  };
  const extra: Record<string, unknown>[] = [];
  let data: PageData;

  switch (page.type) {
    case 'PRODUCTS': {
      const categories = await prisma.productCategory.findMany({
        where: { isVisible: true },
        orderBy: { sortOrder: 'asc' },
        include: { translations: { where: { locale } } },
      });
      data = {
        ...base,
        kind: 'products',
        categories: categories.flatMap((c) => c.translations),
        products: await productSummaries(site, row.path, { ...visible(), category: { isVisible: true } }),
      };
      break;
    }
    case 'INSIGHTS':
      data = { ...base, kind: 'insights', articles: await articleSummaries(site, row.path) };
      break;
    case 'SITEMAP': {
      const [entries, titles] = await Promise.all([sitemapEntries('pages'), prisma.pageTranslation.findMany({
        where: { locale, page: visible() }, include: { page: true },
      })]);
      const listed = new Set(entries.map((e) => e.loc));
      const link = (t: (typeof titles)[number]) => ({ label: t.title, href: urlFor(locale, t.path) });
      const shown = titles.filter((t) => listed.has(absolute(urlFor(locale, t.path))));
      const products = await productSummaries(site, site.paths.PRODUCTS?.slice(4) ?? 'products', { ...visible() });
      const articles = await articleSummaries(site, site.paths.INSIGHTS?.slice(4) ?? 'insights');
      data = {
        ...base,
        kind: 'sitemap',
        groups: [
          { heading: site.messages['sitemap.pages']!, links: shown.filter((t) => t.page.type !== 'DIVISION').map(link) },
          { heading: site.messages['sitemap.divisions']!, links: shown.filter((t) => t.page.type === 'DIVISION').map(link) },
          { heading: site.messages['sitemap.products']!, links: products.map((p) => ({ label: p.name, href: p.href })) },
          { heading: site.messages['sitemap.articles']!, links: articles.map((a) => ({ label: a.title, href: a.href })) },
        ].filter((g) => g.links.length),
      };
      break;
    }
    case 'SEARCH': {
      const query = (options.query.get('q') ?? '').trim().slice(0, 80);
      data = { ...base, kind: 'search', query, results: query.length >= 2 ? await search(site, query) : [] };
      break;
    }
    default: {
      const division = page.type === 'DIVISION'
        ? await prisma.businessDivision.findUnique({
            where: { pageId: page.id },
            include: {
              services: {
                where: { isVisible: true },
                orderBy: { sortOrder: 'asc' },
                include: { translations: { where: { locale } } },
              },
            },
          })
        : null;
      const services = division?.services.flatMap((s) => s.translations.map(({ name, description }) => ({ name, description }))) ?? [];
      if (page.type === 'DIVISION') {
        extra.push({
          '@type': 'Service',
          name: row.title,
          description: truncate(row.intro, 300),
          provider: { '@id': `${absolute('/#organisation')}` },
          url: absolute(url),
        });
      }
      data = { ...base, kind: 'page', pageType: page.type, services };
    }
  }

  const schema =
    page.type === 'ABOUT' ? 'AboutPage'
    : page.type === 'CONTACT' ? 'ContactPage'
    : page.type === 'PRODUCTS' || page.type === 'INSIGHTS' || page.type === 'SERVICES' ? 'CollectionPage'
    : 'WebPage';

  return {
    status: 200,
    page: data,
    seo: await buildSeo({
      site, entity: { type: 'page', id: page.id }, schema, heading: row.title, summary: row.intro,
      imageId: page.imageId, url, alternates, breadcrumbs, extra,
      noindex: preview || page.type === 'SEARCH',
    }),
  };
}

async function resolveProduct(site: SitePayload, parent: Row, slug: string, preview: boolean): Promise<Resolved | null> {
  const { locale } = site;
  const found = await prisma.productTranslation.findFirst({
    where: { locale, slug, product: preview ? { deletedAt: null } : { ...visible(), category: { isVisible: true } } },
    include: {
      product: { include: { translations: true, category: { include: { translations: { where: { locale } } } } } },
    },
  });
  if (!found) return null;
  const { product } = found;
  const imageIds = list<string>(product.imageIds);
  const image = await imageLookup(imageIds, locale);
  const images = imageIds.flatMap((id) => image(id) ?? []);
  const url = urlFor(locale, joinPath(parent.path, found.slug));
  const listing = await alternatesFor(parent.pageId);
  const alternates = Object.fromEntries(
    product.translations.flatMap((t) => {
      const base = listing[t.locale];
      return base ? [[t.locale, `${base}/${t.slug}`]] : [];
    }),
  ) as Partial<Record<Locale, string>>;
  const category = product.category.translations[0]?.name ?? '';
  const breadcrumbs = crumbs(site, { label: parent.navLabel, href: urlFor(locale, parent.path) }, { label: found.name, href: url });
  const specifications = z
    .array(z.object({ label: z.string(), value: z.string() }))
    .catch([])
    .parse(list(found.specifications));

  return {
    status: 200,
    page: {
      kind: 'product', locale, title: found.name, intro: '', image: images[0] ?? null, breadcrumbs, blocks: [], alternates,
      product: {
        name: found.name, category, availability: product.availability, description: found.description,
        specifications, origin: found.origin, packaging: found.packaging, minimumOrder: found.minimumOrder, images,
      },
    },
    seo: await buildSeo({
      site, entity: { type: 'product', id: product.id }, schema: 'WebPage', heading: found.name,
      summary: found.description, imageId: imageIds[0], url, alternates, breadcrumbs, noindex: preview,
      /* No price, rating or stock claims: only what the listing states. */
      extra: [{
        '@type': 'Product',
        name: found.name,
        description: truncate(found.description, 300) || found.name,
        category,
        url: absolute(url),
        ...(images.length && { image: images.map((i) => absolute(i.src)) }),
      }],
    }),
  };
}

async function resolveArticle(site: SitePayload, parent: Row, slug: string, preview: boolean): Promise<Resolved | null> {
  const { locale } = site;
  const found = await prisma.articleTranslation.findFirst({
    where: { locale, slug, article: preview ? { deletedAt: null } : visible() },
    include: { article: { include: { translations: true, categories: true, tags: true } } },
  });
  if (!found) return null;
  const { article } = found;
  const image = await imageLookup([article.featuredImageId], locale);
  const url = urlFor(locale, joinPath(parent.path, found.slug));
  const listing = await alternatesFor(parent.pageId);
  const alternates = Object.fromEntries(
    article.translations.flatMap((t) => {
      const base = listing[t.locale];
      return base ? [[t.locale, `${base}/${t.slug}`]] : [];
    }),
  ) as Partial<Record<Locale, string>>;
  const breadcrumbs = crumbs(site, { label: parent.navLabel, href: urlFor(locale, parent.path) }, { label: found.title, href: url });
  const publishedAt = (article.publishedAt ?? article.createdAt).toISOString();
  const picture = image(article.featuredImageId);

  return {
    status: 200,
    page: {
      kind: 'article', locale, title: found.title, intro: found.excerpt, image: picture, breadcrumbs, blocks: [], alternates,
      article: {
        body: found.body,
        author: article.authorName,
        publishedAt,
        updatedAt: article.updatedAt.toISOString(),
        categories: article.categories.map((c) => (locale === 'pt' ? c.namePt : c.nameEn)),
        tags: article.tags.map((t) => t.name),
      },
    },
    seo: await buildSeo({
      site, entity: { type: 'article', id: article.id }, schema: 'WebPage', heading: found.title,
      summary: found.excerpt || found.body, imageId: article.featuredImageId, url, alternates, breadcrumbs,
      noindex: preview, ogType: 'article',
      extra: [{
        '@type': 'BlogPosting',
        headline: found.title,
        datePublished: publishedAt,
        dateModified: article.updatedAt.toISOString(),
        author: { '@type': 'Person', name: article.authorName },
        publisher: { '@id': absolute('/#organisation') },
        inLanguage: locale,
        mainEntityOfPage: absolute(url),
        ...(picture && { image: absolute(picture.src) }),
      }],
    }),
  };
}

async function search(site: SitePayload, query: string) {
  const { locale } = site;
  /* Postgres compares case-sensitively unless asked not to. */
  const has = { contains: query, mode: 'insensitive' as const };
  const [pages, products, articles] = await Promise.all([
    prisma.pageTranslation.findMany({
      where: { locale, page: { ...visible(), type: { not: 'SEARCH' } }, OR: [{ title: has }, { intro: has }] },
      take: 20,
    }),
    prisma.productTranslation.findMany({
      where: { locale, product: visible(), OR: [{ name: has }, { description: has }] },
      take: 20,
    }),
    prisma.articleTranslation.findMany({
      where: { locale, article: visible(), OR: [{ title: has }, { excerpt: has }, { body: has }] },
      take: 20,
    }),
  ]);
  const productBase = site.paths.PRODUCTS ?? '';
  const articleBase = site.paths.INSIGHTS ?? '';
  return [
    ...pages.map((p) => ({ title: p.title, href: urlFor(locale, p.path), excerpt: truncate(p.intro) })),
    ...products.map((p) => ({ title: p.name, href: `${productBase}/${p.slug}`, excerpt: truncate(p.description) })),
    ...articles.map((a) => ({ title: a.title, href: `${articleBase}/${a.slug}`, excerpt: truncate(a.excerpt || a.body) })),
  ];
}
