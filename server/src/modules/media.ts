import { mediaMetaSchema } from '@eg/shared';
import { Router } from 'express';
import multer from 'multer';
import { audit } from '../lib/audit';
import { clearCache } from '../lib/cache';
import { HttpError } from '../lib/errors';
import { list } from '../lib/json';
import { removeImageFiles, replaceImage, storeImage } from '../lib/media';
import { prisma } from '../lib/prisma';
import { can, canAny } from '../middleware/auth';

export const mediaRouter = Router();

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 10 } });

mediaRouter.get('/media', canAny('media.manage', 'content.manage', 'seo.manage', 'settings.manage'), async (_req, res) => {
  const rows = await prisma.media.findMany({ where: { deletedAt: null }, orderBy: { createdAt: 'desc' }, take: 500 });
  res.json(rows.map((m) => ({ ...m, widths: list<number>(m.widths) })));
});

mediaRouter.post('/media', can('media.manage'), upload.single('file'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose an image to upload');
  const meta = mediaMetaSchema.parse(req.body);
  const media = await storeImage(req.file.buffer, req.file.originalname, meta);
  await audit(req, 'media.upload', 'media', media.id, media.originalName);
  res.status(201).json(media);
});

mediaRouter.put('/media/:id', can('media.manage'), async (req, res) => {
  const media = await prisma.media.update({ where: { id: String(req.params.id) }, data: mediaMetaSchema.parse(req.body) });
  clearCache();
  await audit(req, 'media.update', 'media', media.id);
  res.json(media);
});

mediaRouter.post('/media/:id/file', can('media.manage'), upload.single('file'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose an image to upload');
  const current = await prisma.media.findFirstOrThrow({ where: { id: String(req.params.id), deletedAt: null } });
  const media = await replaceImage(current, req.file.buffer, req.file.originalname);
  clearCache();
  await audit(req, 'media.replace', 'media', media.id, media.originalName);
  res.json(media);
});

mediaRouter.delete('/media/:id', can('media.manage'), async (req, res) => {
  const media = await prisma.media.update({ where: { id: String(req.params.id) }, data: { deletedAt: new Date() } });
  await removeImageFiles(media);
  clearCache();
  await audit(req, 'media.delete', 'media', media.id);
  res.json({ ok: true });
});
