import { prisma } from '../lib/prisma';
import { storeImage } from '../lib/media';
import { seedImages } from './images';

const agent = { 'user-agent': 'CorporateSiteImageImport/1.0' };
const plain = (v?: { value: string }) => (v?.value ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

async function describe(file: string) {
  const query = new URLSearchParams({
    action: 'query', format: 'json', titles: file, prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '2400',
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${query}`, { headers: agent });
  if (!res.ok) throw new Error(`Commons responded ${res.status}`);
  const data = (await res.json()) as {
    query: { pages: Record<string, { imageinfo?: { thumburl: string; descriptionurl: string; extmetadata: Record<string, { value: string }> }[] }> };
  };
  return Object.values(data.query.pages)[0]?.imageinfo?.[0];
}

async function main() {
  for (const item of seedImages) {
    try {
      const info = await describe(item.file);
      if (!info) throw new Error('File not found on Commons');
      let media = await prisma.media.findFirst({ where: { sourceUrl: info.descriptionurl, deletedAt: null } });
      if (!media) {
        const res = await fetch(info.thumburl, { headers: agent });
        if (!res.ok) throw new Error(`Download failed with ${res.status}`);
        media = await storeImage(Buffer.from(await res.arrayBuffer()), item.file.replace(/^File:/, ''), {
          altEn: item.altEn,
          altPt: item.altPt,
          credit: plain(info.extmetadata.Artist) || 'Wikimedia Commons',
          license: plain(info.extmetadata.LicenseShortName),
          sourceUrl: info.descriptionurl,
        });
      }
      await prisma.page.updateMany({ where: { key: { in: item.pages }, imageId: null }, data: { imageId: media.id } });
      console.log(`Imported ${item.file} (${media.license})`);
    } catch (err) {
      console.error(`Skipped ${item.file}: ${(err as Error).message}`);
      process.exitCode = 1;
    }
    await new Promise((r) => setTimeout(r, 3000));
  }
}

main().finally(() => prisma.$disconnect());
