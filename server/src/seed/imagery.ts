import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Block, Locale } from '@eg/shared';
import { env } from '../env';
import { list } from '../lib/json';
import { storeImage } from '../lib/media';
import { prisma } from '../lib/prisma';
import { divisionPages } from './divisions';
import { banner, gallery } from './helpers';
import { galleries, mainImages, sectionImages } from './images';
import { pages } from './pages';

interface ManifestEntry {
  file: string;
  category: string;
  altEn: string;
  altPt: string;
  captionEn: string;
  captionPt: string;
  sourceUrl: string;
  creator: string;
  license: string;
}

const imageDir = () => path.join(env.webRoot, 'public', 'images');

/** Adds manifest photographs to the media library once; images deleted in the dashboard stay deleted. */
async function register() {
  const manifest = JSON.parse(await readFile(path.join(imageDir(), 'image-manifest.json'), 'utf8')) as ManifestEntry[];
  const ids = new Map<string, string>();
  for (const item of manifest) {
    const key = item.file.replace(/\.webp$/, '');
    const existing = await prisma.media.findFirst({ where: { sourceUrl: item.sourceUrl } });
    if (existing) {
      if (!existing.deletedAt) ids.set(key, existing.id);
      continue;
    }
    const media = await storeImage(await readFile(path.join(imageDir(), item.file)), path.basename(item.file), {
      altEn: item.altEn,
      altPt: item.altPt,
      captionEn: item.captionEn,
      captionPt: item.captionPt,
      category: item.category,
      credit: item.creator,
      license: item.license,
      sourceUrl: item.sourceUrl,
    });
    ids.set(key, media.id);
    console.log(`Added ${item.file}`);
  }
  return ids;
}

/** The seeded sections of a page with their photographs in place. */
function compose(key: string, locale: Locale, blocks: Block[], id: (name: string) => string): Block[] {
  const pt = locale === 'pt';
  const out = blocks.map((b) => ({ ...b }));
  const first = (type: Block['type']) => out.find((b) => b.type === type);
  const picture = (block: Block | undefined, name: string, type?: Block['type']) => {
    if (!block) return;
    block.imageId = id(name);
    if (type) block.type = type;
  };

  if (key === 'home') {
    picture(first('hero'), mainImages.home!);
    picture(first('prose'), sectionImages.companyIntro, 'split');
    picture(out.find((b) => b.type === 'split' && b.href.endsWith(pt ? '/porto-da-beira' : '/port-of-beira')), sectionImages.beiraPort);
    picture(first('cta'), sectionImages.callToAction);
    const after = out.findIndex((b) => b.type === 'divisions') + 1;
    out.splice(after, 0, banner(
      pt ? 'Da Beira para os mercados internacionais' : 'From Beira to international markets',
      pt
        ? 'A nossa sede está numa cidade portuária na costa do Oceano Índico. A partir daqui apoiamos compradores e fornecedores que negoceiam em Moçambique, na região e além-fronteiras.'
        : 'Our base is a port city on the Indian Ocean coast. From here we work with buyers and suppliers trading within Mozambique, across the region and overseas.',
      pt ? 'Logística e expedição' : 'Logistics and shipping',
      pt ? '/pt/logistica' : '/en/logistics',
      id(sectionImages.globalTrade),
    ));
  }
  if (key === 'about') {
    const intro = first('prose');
    picture(intro, sectionImages.about, 'split');
  }
  if (key === 'logistics') picture(first('prose'), sectionImages.logistics, 'split');
  if (key === 'port') {
    picture(out.filter((b) => b.type === 'prose')[1], sectionImages.beiraPort, 'split');
  }

  const shots = galleries[key]?.map(id).filter(Boolean);
  if (shots?.length) {
    const block = gallery(
      key === 'port' ? (pt ? 'A cidade da Beira' : 'The city of Beira') : '',
      shots,
      key === 'port' ? (pt ? 'Fotografias da Beira de colaboradores do Wikimedia Commons.' : 'Photographs of Beira by Wikimedia Commons contributors.') : '',
    );
    const end = out.findIndex((b) => b.type === 'cta' || b.type === 'enquiry');
    out.splice(end < 0 ? out.length : end, 0, block);
  }
  return out;
}

/** Photographs shipped with the first release, superseded by the bundled set. */
const SUPERSEDED = /commons\.wikimedia\.org\/wiki\/File:(Corn_grains|Aahus_port|Aarhus_container|Admiralty_Chart)/;

export async function applyImagery() {
  const ids = await register();
  const id = (name: string) => ids.get(name) ?? '';
  const seeds = new Map([...pages, ...divisionPages].map((p) => [p.key, p]));
  const old = new Set(
    (await prisma.media.findMany()).filter((m) => SUPERSEDED.test(decodeURIComponent(m.sourceUrl))).map((m) => m.id),
  );

  const rows = await prisma.page.findMany({ where: { deletedAt: null }, include: { translations: true } });
  for (const page of rows) {
    const main = mainImages[page.key];
    if (main && id(main) && (!page.imageId || old.has(page.imageId))) {
      await prisma.page.update({ where: { id: page.id }, data: { imageId: id(main) } });
    }
    const seed = seeds.get(page.key);
    if (!seed) continue;
    for (const t of page.translations) {
      /* Sections that already use a photograph, or were edited in the dashboard, are left alone. */
      const current = list<Block>(t.blocks);
      if (current.some((b) => b.imageId || b.imageIds?.length)) continue;
      const untouched = t.updatedAt.getTime() - page.createdAt.getTime() < 60_000;
      if (!untouched) {
        console.log(`Kept the edited sections of ${page.key} (${t.locale}); add photographs in the dashboard.`);
        continue;
      }
      const source = seed[t.locale];
      await prisma.pageTranslation.update({
        where: { id: t.id },
        data: { blocks: compose(page.key, t.locale, source.blocks, id) as object[] },
      });
    }
  }
}
