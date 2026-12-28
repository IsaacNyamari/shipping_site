import {
  articleSchema, blogCategorySchema, categorySchema, divisionSchema, menuSchema, messagesFor, pageSchema,
  productSchema, translationKeys, LOCALES,
} from '@eg/shared';
import type { Prisma } from '@prisma/client';
import { Router, type Request } from 'express';
import { z } from 'zod';
import { audit } from '../lib/audit';
import { clearCache } from '../lib/cache';
import { HttpError, notFound } from '../lib/errors';
import { list } from '../lib/json';
import { slugify } from '../lib/media';
import { prisma } from '../lib/prisma';
import { can } from '../middleware/auth';
import { withRedirects } from '../public/urls';

export const contentRouter = Router();
contentRouter.use(
  ['/pages', '/divisions', '/categories', '/products', '/articles', '/blog-categories', '/menus', '/translations'],
  can('content.manage'),
);

const toDate = (v: string | null) => (v ? new Date(v) : null);
const id = (req: Request) => String(req.params.id);

function checkSchedule(status: string, publishAt: string | null) {
  if (status === 'SCHEDULED' && (!publishAt || Number.isNaN(Date.parse(publishAt)))) {
    throw new HttpError(400, 'Choose a publication date', { publishAt: 'validation.required' });
  }
}

async function changed(req: Request, action: string, entity: string, entityId: string, detail = '') {
  clearCache();
  await audit(req, action, entity, entityId, detail);
}

/* ---------- Pages ---------- */

/** A page path must not collide with the product or article URLs under the listing pages. */
async function checkPaths(translations: { locale: 'en' | 'pt'; path: string }[], type: string) {
  for (const t of translations) {
    if ((type === 'HOME') !== (t.path === '')) {
      throw new HttpError(400, 'Only the home page has an empty path', { path: 'validation.slug' });
    }
    if (t.path === '404' || t.path.startsWith('admin')) throw new HttpError(400, `The path "${t.path}" is reserved`);
  }
}

contentRouter.get('/pages', async (_req, res) => {
  res.json(
    await prisma.page.findMany({ where: { deletedAt: null }, include: { translations: true }, orderBy: { createdAt: 'asc' } }),
  );
});

contentRouter.get('/pages/:id', async (req, res) => {
  const page = await prisma.page.findFirst({ where: { id: id(req), deletedAt: null }, include: { translations: true } });
  if (!page) throw notFound('Page');
  res.json({ ...page, translations: page.translations.map((t) => ({ ...t, blocks: list(t.blocks) })) });
});

const pageData = (input: z.infer<typeof pageSchema>) => ({
  key: input.key,
  type: input.type,
  status: input.status,
  publishAt: toDate(input.publishAt),
  imageId: input.imageId || null,
});

contentRouter.post('/pages', async (req, res) => {
  const input = pageSchema.parse(req.body);
  checkSchedule(input.status, input.publishAt);
  if (!['CUSTOM', 'LEGAL', 'DIVISION'].includes(input.type)) {
    const exists = await prisma.page.count({ where: { type: input.type, deletedAt: null } });
    if (exists) throw new HttpError(409, `A ${input.type.toLowerCase()} page already exists`);
  }
  await checkPaths(input.translations, input.type);
  const page = await withRedirects(() =>
    prisma.page.create({ data: { ...pageData(input), translations: { create: input.translations } } }),
  );
  await changed(req, 'page.create', 'page', page.id, input.key);
  res.status(201).json(page);
});

contentRouter.put('/pages/:id', async (req, res) => {
  const input = pageSchema.parse(req.body);
  checkSchedule(input.status, input.publishAt);
  const current = await prisma.page.findFirst({ where: { id: id(req), deletedAt: null } });
  if (!current) throw notFound('Page');
  if (current.type !== input.type) throw new HttpError(400, 'The page type cannot be changed');
  if (current.type === 'HOME' && input.status !== 'PUBLISHED') throw new HttpError(400, 'The home page must stay published');
  await checkPaths(input.translations, input.type);
  await withRedirects(() =>
    prisma.page.update({
      where: { id: current.id },
      data: {
        ...pageData(input),
        translations: {
          upsert: input.translations.map((t) => ({
            where: { pageId_locale: { pageId: current.id, locale: t.locale } },
            create: t,
            update: t,
          })),
        },
      },
    }),
  );
  await changed(req, 'page.update', 'page', current.id, `${input.key} ${input.status}`);
  res.json({ id: current.id });
});

contentRouter.delete('/pages/:id', async (req, res) => {
  const current = await prisma.page.findUniqueOrThrow({ where: { id: id(req) } });
  if (!['CUSTOM', 'LEGAL', 'DIVISION'].includes(current.type)) throw new HttpError(400, 'System pages cannot be deleted');
  /* Soft delete. Translations are removed so the paths can be reused. */
  await prisma.$transaction([
    prisma.businessDivision.deleteMany({ where: { pageId: current.id } }),
    prisma.menuItem.deleteMany({ where: { pageId: current.id } }),
    prisma.pageTranslation.deleteMany({ where: { pageId: current.id } }),
    prisma.page.update({
      where: { id: current.id },
      data: { deletedAt: new Date(), status: 'ARCHIVED', key: `${current.key}-deleted-${current.id}` },
    }),
  ]);
  await changed(req, 'page.delete', 'page', current.id, current.key);
  res.json({ ok: true });
});

/* ---------- Business divisions and services ---------- */

const divisionInclude = {
  page: { include: { translations: true } },
  services: { include: { translations: true }, orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.BusinessDivisionInclude;

const serviceData = (services: z.infer<typeof divisionSchema>['services']) =>
  services.map((s, sortOrder) => ({ sortOrder, isVisible: s.isVisible, translations: { create: s.translations } }));

contentRouter.get('/divisions', async (_req, res) => {
  res.json(await prisma.businessDivision.findMany({ include: divisionInclude, orderBy: { sortOrder: 'asc' } }));
});

contentRouter.get('/divisions/:id', async (req, res) => {
  const row = await prisma.businessDivision.findUnique({ where: { id: id(req) }, include: divisionInclude });
  if (!row) throw notFound('Division');
  res.json(row);
});

async function requireDivisionPage(pageId: string) {
  const page = await prisma.page.findFirst({ where: { id: pageId, type: 'DIVISION', deletedAt: null } });
  if (!page) throw new HttpError(400, 'Choose a page of type Division', { pageId: 'validation.required' });
}

contentRouter.post('/divisions', async (req, res) => {
  const { services, ...input } = divisionSchema.parse(req.body);
  await requireDivisionPage(input.pageId);
  const row = await prisma.businessDivision.create({ data: { ...input, services: { create: serviceData(services) } } });
  await changed(req, 'division.create', 'division', row.id);
  res.status(201).json(row);
});

contentRouter.put('/divisions/:id', async (req, res) => {
  const { services, ...input } = divisionSchema.parse(req.body);
  await requireDivisionPage(input.pageId);
  await prisma.businessDivision.update({
    where: { id: id(req) },
    data: { ...input, services: { deleteMany: {}, create: serviceData(services) } },
  });
  await changed(req, 'division.update', 'division', id(req));
  res.json({ id: id(req) });
});

contentRouter.delete('/divisions/:id', async (req, res) => {
  await prisma.businessDivision.delete({ where: { id: id(req) } });
  await changed(req, 'division.delete', 'division', id(req));
  res.json({ ok: true });
});

/* ---------- Product categories ---------- */

contentRouter.get('/categories', async (_req, res) => {
  res.json(
    await prisma.productCategory.findMany({
      include: { translations: true, _count: { select: { products: { where: { deletedAt: null } } } } },
      orderBy: { sortOrder: 'asc' },
    }),
  );
});

contentRouter.get('/categories/:id', async (req, res) => {
  const row = await prisma.productCategory.findUnique({ where: { id: id(req) }, include: { translations: true } });
  if (!row) throw notFound('Category');
  res.json(row);
});

contentRouter.post('/categories', async (req, res) => {
  const { translations, ...input } = categorySchema.parse(req.body);
  const row = await prisma.productCategory.create({ data: { ...input, translations: { create: translations } } });
  await changed(req, 'category.create', 'category', row.id);
  res.status(201).json(row);
});

contentRouter.put('/categories/:id', async (req, res) => {
  const { translations, ...input } = categorySchema.parse(req.body);
  await prisma.productCategory.update({
    where: { id: id(req) },
    data: { ...input, translations: { deleteMany: {}, create: translations } },
  });
  await changed(req, 'category.update', 'category', id(req));
  res.json({ id: id(req) });
});

contentRouter.delete('/categories/:id', async (req, res) => {
  const used = await prisma.product.count({ where: { categoryId: id(req), deletedAt: null } });
  if (used) throw new HttpError(409, 'Move the products in this category first, or hide the category');
  await prisma.$transaction([
    prisma.product.deleteMany({ where: { categoryId: id(req), deletedAt: { not: null } } }),
    prisma.productCategory.delete({ where: { id: id(req) } }),
  ]);
  await changed(req, 'category.delete', 'category', id(req));
  res.json({ ok: true });
});

/* ---------- Products ---------- */

contentRouter.get('/products', async (_req, res) => {
  res.json(
    await prisma.product.findMany({
      where: { deletedAt: null },
      include: { translations: true, category: { include: { translations: true } } },
      orderBy: { updatedAt: 'desc' },
    }),
  );
});

contentRouter.get('/products/:id', async (req, res) => {
  const row = await prisma.product.findFirst({ where: { id: id(req), deletedAt: null }, include: { translations: true } });
  if (!row) throw notFound('Product');
  res.json({
    ...row,
    imageIds: list<string>(row.imageIds),
    translations: row.translations.map((t) => ({ ...t, specifications: list(t.specifications) })),
  });
});

contentRouter.post('/products', async (req, res) => {
  const { translations, publishAt, ...input } = productSchema.parse(req.body);
  checkSchedule(input.status, publishAt);
  const row = await prisma.product.create({
    data: { ...input, publishAt: toDate(publishAt), translations: { create: translations } },
  });
  await changed(req, 'product.create', 'product', row.id);
  res.status(201).json(row);
});

contentRouter.put('/products/:id', async (req, res) => {
  const { translations, publishAt, ...input } = productSchema.parse(req.body);
  checkSchedule(input.status, publishAt);
  await withRedirects(() =>
    prisma.product.update({
      where: { id: id(req) },
      data: { ...input, publishAt: toDate(publishAt), translations: { deleteMany: {}, create: translations } },
    }),
  );
  await changed(req, 'product.update', 'product', id(req), input.status);
  res.json({ id: id(req) });
});

contentRouter.delete('/products/:id', async (req, res) => {
  await prisma.$transaction([
    prisma.productTranslation.deleteMany({ where: { productId: id(req) } }),
    prisma.product.update({ where: { id: id(req) }, data: { deletedAt: new Date(), status: 'ARCHIVED' } }),
  ]);
  await changed(req, 'product.delete', 'product', id(req));
  res.json({ ok: true });
});

/* ---------- Articles ---------- */

const articleInclude = { translations: true, categories: true, tags: true } satisfies Prisma.ArticleInclude;

contentRouter.get('/articles', async (_req, res) => {
  res.json(await prisma.article.findMany({ where: { deletedAt: null }, include: articleInclude, orderBy: { updatedAt: 'desc' } }));
});

contentRouter.get('/articles/:id', async (req, res) => {
  const row = await prisma.article.findFirst({ where: { id: id(req), deletedAt: null }, include: articleInclude });
  if (!row) throw notFound('Article');
  res.json({ ...row, categoryIds: row.categories.map((c) => c.id), tagNames: row.tags.map((t) => t.name) });
});

function articleData(input: z.infer<typeof articleSchema>, firstPublished: Date | null) {
  checkSchedule(input.status, input.publishAt);
  const live = input.status === 'PUBLISHED' || input.status === 'SCHEDULED';
  if (live && !input.factChecked) {
    throw new HttpError(400, 'Confirm that the article has been checked for accuracy before publishing', {
      factChecked: 'validation.required',
    });
  }
  if (new Set(input.translations.map((t) => t.locale)).size !== input.translations.length) {
    throw new HttpError(400, 'Each language can appear only once');
  }
  return {
    fields: {
      status: input.status,
      publishAt: toDate(input.publishAt),
      publishedAt: firstPublished ?? (input.status === 'SCHEDULED' ? toDate(input.publishAt) : live ? new Date() : null),
      authorName: input.authorName,
      featuredImageId: input.featuredImageId || null,
      factChecked: input.factChecked,
    },
    tags: input.tagNames.map((name) => ({ where: { slug: slugify(name) }, create: { slug: slugify(name), name } })),
    categories: input.categoryIds.map((categoryId) => ({ id: categoryId })),
  };
}

contentRouter.post('/articles', async (req, res) => {
  const input = articleSchema.parse(req.body);
  const data = articleData(input, null);
  const row = await prisma.article.create({
    data: {
      ...data.fields,
      translations: { create: input.translations },
      categories: { connect: data.categories },
      tags: { connectOrCreate: data.tags },
    },
  });
  await changed(req, 'article.create', 'article', row.id);
  res.status(201).json(row);
});

contentRouter.put('/articles/:id', async (req, res) => {
  const input = articleSchema.parse(req.body);
  const current = await prisma.article.findFirst({ where: { id: id(req), deletedAt: null } });
  if (!current) throw notFound('Article');
  const data = articleData(input, current.status === 'PUBLISHED' ? current.publishedAt : null);
  await withRedirects(() =>
    prisma.article.update({
      where: { id: current.id },
      data: {
        ...data.fields,
        translations: { deleteMany: {}, create: input.translations },
        categories: { set: data.categories },
        tags: { set: [], connectOrCreate: data.tags },
      },
    }),
  );
  await changed(req, 'article.update', 'article', current.id, input.status);
  res.json({ id: current.id });
});

contentRouter.delete('/articles/:id', async (req, res) => {
  await prisma.$transaction([
    prisma.articleTranslation.deleteMany({ where: { articleId: id(req) } }),
    prisma.article.update({ where: { id: id(req) }, data: { deletedAt: new Date(), status: 'ARCHIVED' } }),
  ]);
  await changed(req, 'article.delete', 'article', id(req));
  res.json({ ok: true });
});

contentRouter.get('/blog-categories', async (_req, res) => {
  res.json(await prisma.blogCategory.findMany({ orderBy: { nameEn: 'asc' } }));
});
contentRouter.get('/blog-categories/:id', async (req, res) => {
  res.json(await prisma.blogCategory.findUniqueOrThrow({ where: { id: id(req) } }));
});
contentRouter.post('/blog-categories', async (req, res) => {
  const row = await prisma.blogCategory.create({ data: blogCategorySchema.parse(req.body) });
  await changed(req, 'blog_category.create', 'blog_category', row.id);
  res.status(201).json(row);
});
contentRouter.put('/blog-categories/:id', async (req, res) => {
  await prisma.blogCategory.update({ where: { id: id(req) }, data: blogCategorySchema.parse(req.body) });
  await changed(req, 'blog_category.update', 'blog_category', id(req));
  res.json({ id: id(req) });
});
contentRouter.delete('/blog-categories/:id', async (req, res) => {
  await prisma.blogCategory.delete({ where: { id: id(req) } });
  await changed(req, 'blog_category.delete', 'blog_category', id(req));
  res.json({ ok: true });
});

/* ---------- Navigation menus ---------- */

contentRouter.get('/menus', async (_req, res) => {
  res.json(await prisma.menu.findMany({ include: { items: { orderBy: { sortOrder: 'asc' } } }, orderBy: { key: 'asc' } }));
});

contentRouter.put('/menus/:key', async (req, res) => {
  const { items } = menuSchema.parse(req.body);
  const menu = await prisma.menu.findUnique({ where: { key: String(req.params.key) } });
  if (!menu) throw notFound('Menu');
  await prisma.menu.update({
    where: { id: menu.id },
    data: { items: { deleteMany: {}, create: items.map((item, sortOrder) => ({ ...item, pageId: item.pageId || null, sortOrder })) } },
  });
  await changed(req, 'menu.update', 'menu', menu.id, menu.key);
  res.json({ ok: true });
});

/* ---------- Interface translations ---------- */

contentRouter.get('/translations', async (_req, res) => {
  const overrides = await prisma.translationOverride.findMany();
  const defaults = { en: messagesFor('en'), pt: messagesFor('pt') };
  const value = (locale: 'en' | 'pt', key: string) => overrides.find((o) => o.locale === locale && o.key === key)?.value ?? '';
  res.json(
    translationKeys.map((key) => ({
      key,
      defaultEn: defaults.en[key],
      defaultPt: defaults.pt[key],
      en: value('en', key),
      pt: value('pt', key),
    })),
  );
});

contentRouter.put('/translations', async (req, res) => {
  const input = z
    .array(z.object({ key: z.string(), locale: z.enum(LOCALES), value: z.string().trim().max(600) }))
    .max(1000)
    .parse(req.body);
  const known = new Set(translationKeys);
  await prisma.$transaction(
    input
      .filter((i) => known.has(i.key))
      .map((i) =>
        i.value
          ? prisma.translationOverride.upsert({
              where: { locale_key: { locale: i.locale, key: i.key } },
              create: i,
              update: { value: i.value },
            })
          : prisma.translationOverride.deleteMany({ where: { locale: i.locale, key: i.key } }),
      ),
  );
  await changed(req, 'translations.update', 'translation', '', `${input.length} entries`);
  res.json({ ok: true });
});

