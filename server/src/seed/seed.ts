import { PERMISSIONS, ROLES } from '@eg/shared';
import { prisma } from '../lib/prisma';
import { divisionPages } from './divisions';
import type { SeedPage } from './helpers';
import { applyImagery } from './imagery';
import { legalPages } from './legal';
import { pages } from './pages';

const categories: [en: string, pt: string, enSlug: string, ptSlug: string][] = [
  ['Cereals and grains', 'Cereais e grãos', 'cereals-grains', 'cereais-graos'],
  ['Seeds', 'Sementes', 'seeds', 'sementes'],
  ['Legumes', 'Leguminosas', 'legumes', 'leguminosas'],
  ['Oilseeds', 'Oleaginosas', 'oilseeds', 'oleaginosas'],
  ['Animal feed', 'Alimentos para animais', 'animal-feed', 'alimentos-para-animais'],
  ['Fertilizers', 'Fertilizantes', 'fertilizers', 'fertilizantes'],
  ['Fish', 'Peixe', 'fish', 'peixe'],
  ['Crustaceans', 'Crustáceos', 'crustaceans', 'crustaceos'],
  ['Molluscs', 'Moluscos', 'molluscs', 'moluscos'],
  ['Fruit', 'Fruta', 'fruit', 'fruta'],
  ['Vegetables', 'Produtos hortícolas', 'vegetables', 'horticolas'],
  ['Oils and fats', 'Óleos e gorduras', 'oils-fats', 'oleos-gorduras'],
  ['General merchandise', 'Mercadorias diversas', 'general-merchandise', 'mercadorias-diversas'],
];

/* Creates missing records only, so re-running never overwrites edits made in the dashboard. */
async function createPage(seed: SeedPage) {
  const existing = await prisma.page.findUnique({ where: { key: seed.key } });
  if (existing) return existing;
  const page = await prisma.page.create({
    data: {
      key: seed.key,
      type: seed.type,
      status: 'PUBLISHED',
      translations: {
        create: (['en', 'pt'] as const).map((locale) => {
          const t = seed[locale];
          return { locale, path: t.path, title: t.title, navLabel: t.nav, intro: t.intro, blocks: t.blocks };
        }),
      },
    },
  });
  await prisma.seoMetadata.createMany({
    data: (['en', 'pt'] as const).map((locale) => ({
      entityType: 'page',
      entityId: page.id,
      locale,
      title: seed[locale].seoTitle,
      description: seed[locale].description,
      focusKeyword: seed[locale].focus,
      secondaryKeywords: seed[locale].secondary,
      noindex: seed.type === 'SEARCH',
      includeInSitemap: seed.type !== 'SEARCH',
    })),
  });
  return page;
}

async function main() {
  for (const key of PERMISSIONS) await prisma.permission.upsert({ where: { key }, create: { key }, update: {} });
  const permissions = await prisma.permission.findMany();
  for (const role of ROLES) {
    const existing = await prisma.role.findUnique({ where: { key: role.key } });
    const row = existing ?? (await prisma.role.create({ data: { key: role.key, name: role.name } }));
    /* New roles get their defaults; the super administrator always receives new permissions. */
    if (!existing || role.key === 'super_admin') {
      await prisma.rolePermission.createMany({
        data: permissions.filter((p) => role.permissions.includes(p.key as never)).map((p) => ({ roleId: row.id, permissionId: p.id })),
        skipDuplicates: true,
      });
    }
  }

  const created = new Map<string, string>();
  for (const seed of [...pages, ...legalPages]) created.set(seed.key, (await createPage(seed)).id);

  for (const [sortOrder, seed] of divisionPages.entries()) {
    const page = await createPage(seed);
    if (await prisma.businessDivision.findUnique({ where: { pageId: page.id } })) continue;
    await prisma.businessDivision.create({
      data: {
        pageId: page.id,
        sortOrder,
        services: {
          create: seed.services.map(([en, enText, pt, ptText], i) => ({
            sortOrder: i,
            translations: {
              create: [
                { locale: 'en', name: en, description: enText },
                { locale: 'pt', name: pt, description: ptText },
              ],
            },
          })),
        },
      },
    });
  }

  if ((await prisma.productCategory.count()) === 0) {
    for (const [sortOrder, [en, pt, enSlug, ptSlug]] of categories.entries()) {
      await prisma.productCategory.create({
        data: {
          sortOrder,
          translations: {
            create: [
              { locale: 'en', name: en, slug: enSlug, description: '' },
              { locale: 'pt', name: pt, slug: ptSlug, description: '' },
            ],
          },
        },
      });
    }
  }

  const menus: [string, string, string[]][] = [
    ['header', 'Header', ['about', 'services', 'products', 'logistics', 'port', 'insights', 'contact']],
    ['footer', 'Footer', ['about', 'logistics', 'port', 'insights', 'contact', 'privacy', 'terms', 'cookies', 'sitemap']],
  ];
  for (const [key, name, keys] of menus) {
    if (await prisma.menu.findUnique({ where: { key } })) continue;
    await prisma.menu.create({
      data: { key, name, items: { create: keys.map((k, sortOrder) => ({ pageId: created.get(k)!, sortOrder })) } },
    });
  }
  await applyImagery();
  console.log('Seed complete.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
