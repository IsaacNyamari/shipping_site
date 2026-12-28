import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import type { ImageData, Locale } from '@eg/shared';
import type { Media } from '@prisma/client';
import sharp from 'sharp';
import { env } from '../env';
import { randomToken } from './crypto';
import { HttpError } from './errors';
import { list } from './json';
import { prisma } from './prisma';

const WIDTHS = [480, 960, 1600, 2400];
const ACCEPTED = ['jpeg', 'png', 'webp', 'avif', 'heif'];

export const slugify = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

export interface MediaMeta {
  altEn?: string;
  altPt?: string;
  credit?: string;
  license?: string;
  sourceUrl?: string;
  captionEn?: string;
  captionPt?: string;
  category?: string;
}

/**
 * Decodes the upload with sharp (content is verified, not the client's MIME type) and
 * re-encodes it to responsive WebP files. The original bytes are never stored or served.
 */
async function writeVariants(buffer: Buffer, originalName: string) {
  const image = sharp(buffer, { limitInputPixels: 50_000_000, failOn: 'error' });
  const info = await image.metadata().catch(() => null);
  if (!info?.format || !ACCEPTED.includes(info.format)) {
    throw new HttpError(415, 'Upload a JPEG, PNG, WebP or AVIF image');
  }
  const rotated = (info.orientation ?? 1) >= 5;
  const sourceWidth = (rotated ? info.height : info.width) ?? 0;
  const sourceHeight = (rotated ? info.width : info.height) ?? 0;
  const widths = WIDTHS.filter((w) => w < sourceWidth);
  if (sourceWidth <= WIDTHS.at(-1)!) widths.push(sourceWidth);

  const stem = slugify(path.parse(originalName).name) || 'image';
  const baseName = `${stem}-${randomToken(4).replace(/[^a-zA-Z0-9]/g, '0').toLowerCase()}`;
  await mkdir(env.uploadDir, { recursive: true });
  let size = 0;
  for (const width of widths) {
    const out = await sharp(buffer)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(path.join(env.uploadDir, `${baseName}-${width}.webp`));
    const avif = await sharp(buffer)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .avif({ quality: 52, effort: 3 })
      .toFile(path.join(env.uploadDir, `${baseName}-${width}.avif`));
    size += out.size + avif.size;
  }
  const largest = widths.at(-1)!;
  return {
    baseName,
    originalName: originalName.slice(0, 200),
    width: largest,
    height: Math.round((sourceHeight * largest) / sourceWidth),
    size,
    widths,
    avif: true,
  };
}

export async function storeImage(buffer: Buffer, originalName: string, meta: MediaMeta = {}): Promise<Media> {
  const file = await writeVariants(buffer, originalName);
  return prisma.media.create({ data: { ...file, ...meta } });
}

/** Swaps the picture behind an existing record, so every page that uses it shows the new file. */
export async function replaceImage(media: Media, buffer: Buffer, originalName: string): Promise<Media> {
  const file = await writeVariants(buffer, originalName);
  const updated = await prisma.media.update({ where: { id: media.id }, data: file });
  await removeImageFiles(media);
  return updated;
}

export async function removeImageFiles(media: Media) {
  await Promise.all(
    list<number>(media.widths).flatMap((w) => ['webp', 'avif'].map((ext) => rm(path.join(env.uploadDir, `${media.baseName}-${w}.${ext}`), { force: true }))),
  );
}

export function toImageData(media: Media, locale: Locale): ImageData {
  const widths = list<number>(media.widths);
  const url = (w: number) => `/uploads/${media.baseName}-${w}.webp`;
  return {
    src: url(widths.find((w) => w >= 960) ?? widths.at(-1)!),
    srcSet: widths.map((w) => `${url(w)} ${w}w`).join(', '),
    width: media.width,
    height: media.height,
    avifSrcSet: media.avif ? widths.map((w) => `/uploads/${media.baseName}-${w}.avif ${w}w`).join(', ') : '',
    caption: locale === 'pt' ? media.captionPt || media.captionEn : media.captionEn,
    alt: locale === 'pt' ? media.altPt || media.altEn : media.altEn,
    credit: media.credit,
    license: media.license,
    sourceUrl: media.sourceUrl,
  };
}

/** Loads images by id and returns a lookup that yields null for missing or deleted ones. */
export async function imageLookup(ids: (string | null | undefined)[], locale: Locale) {
  const wanted = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  const rows = wanted.length ? await prisma.media.findMany({ where: { id: { in: wanted }, deletedAt: null } }) : [];
  const map = new Map(rows.map((m) => [m.id, toImageData(m, locale)]));
  return (id: string | null | undefined): ImageData | null => (id ? (map.get(id) ?? null) : null);
}
