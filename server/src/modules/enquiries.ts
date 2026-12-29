import { ENQUIRY_STATUSES, ENQUIRY_TYPES, enquirySchema, enquiryUpdateSchema, noteSchema } from '@eg/shared';
import type { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../env';
import { audit } from '../lib/audit';
import { randomToken } from '../lib/crypto';
import { notFound } from '../lib/errors';
import { sendMail } from '../lib/mailer';
import { prisma } from '../lib/prisma';
import { can } from '../middleware/auth';
import { enquiryLimiter } from '../middleware/security';

export const publicEnquiryRouter = Router();

publicEnquiryRouter.post('/enquiries', enquiryLimiter, async (req, res) => {
  const { consent: _c, website, elapsed, ...input } = enquirySchema.parse(req.body);
  const reference = `EG-${new Date().getFullYear()}-${randomToken(5).replace(/[^a-zA-Z0-9]/g, 'X').toUpperCase()}`;
  /* Honeypot, implausibly fast submission or link stuffing: acknowledge but discard. */
  const spam = website !== '' || elapsed < 2500 || (input.message.match(/https?:\/\//gi)?.length ?? 0) > 3;
  if (spam) {
    res.status(201).json({ reference });
    return;
  }
  const enquiry = await prisma.enquiry.create({ data: { ...input, reference } });
  res.status(201).json({ reference });

  const settings = await prisma.notificationSetting.findUnique({ where: { id: 'default' } });
  if (settings?.notifyOnEnquiry) {
    const sent = await sendMail({
      replyTo: enquiry.email,
      subject: `New enquiry ${reference}`,
      text: `A new enquiry was received.\n\nName: ${enquiry.name}\nCompany: ${enquiry.company}\nType: ${enquiry.type}\n\nOpen it in the dashboard: ${env.SITE_URL}/admin/enquiries/${enquiry.id}`,
    });
    if (sent) await prisma.enquiry.update({ where: { id: enquiry.id }, data: { notifiedAt: new Date() } });
  }
});

export const enquiriesRouter = Router();
enquiriesRouter.use('/enquiries', can('enquiries.manage'));

const filterSchema = z.object({
  q: z.string().trim().max(100).default(''),
  status: z.union([z.enum(ENQUIRY_STATUSES), z.literal('')]).default(''),
  type: z.union([z.enum(ENQUIRY_TYPES), z.literal('')]).default(''),
  page: z.coerce.number().int().min(1).default(1),
});

function where({ q, status, type }: z.infer<typeof filterSchema>): Prisma.EnquiryWhereInput {
  const has = { contains: q, mode: 'insensitive' as const };
  return {
    deletedAt: null,
    ...(status && { status }),
    ...(type && { type }),
    ...(q && { OR: [{ name: has }, { email: has }, { company: has }, { reference: has }, { message: has }] }),
  };
}

enquiriesRouter.get('/enquiries', async (req, res) => {
  const filter = filterSchema.parse(req.query);
  const pageSize = 25;
  const [items, total] = await Promise.all([
    prisma.enquiry.findMany({
      where: where(filter),
      orderBy: { createdAt: 'desc' },
      skip: (filter.page - 1) * pageSize,
      take: pageSize,
      include: { assignedTo: { select: { name: true } } },
    }),
    prisma.enquiry.count({ where: where(filter) }),
  ]);
  res.json({ items, total, page: filter.page, pageSize });
});

/** Quote every cell and neutralise spreadsheet formulae. */
const cell = (value: unknown) => {
  const text = String(value ?? '');
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};

enquiriesRouter.get('/enquiries/export.csv', async (req, res) => {
  const rows = await prisma.enquiry.findMany({
    where: where(filterSchema.parse(req.query)),
    orderBy: { createdAt: 'desc' },
    take: 10_000,
  });
  const header = ['reference', 'createdAt', 'status', 'type', 'name', 'company', 'email', 'phone', 'country', 'subject', 'message'] as const;
  const lines = rows.map((r) => header.map((k) => cell(k === 'createdAt' ? r.createdAt.toISOString() : r[k])).join(','));
  await audit(req, 'enquiry.export', 'enquiry', '', `${rows.length} rows`);
  res.type('text/csv; charset=utf-8').attachment('enquiries.csv').send(`\uFEFF${[header.join(','), ...lines].join('\r\n')}`);
});

enquiriesRouter.get('/enquiries/assignees', async (_req, res) => {
  res.json(
    await prisma.user.findMany({
      where: { isActive: true, deletedAt: null, role: { permissions: { some: { permission: { key: 'enquiries.manage' } } } } },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  );
});

enquiriesRouter.get('/enquiries/:id', async (req, res) => {
  const row = await prisma.enquiry.findFirst({
    where: { id: String(req.params.id), deletedAt: null },
    include: { notes: { include: { author: { select: { name: true } } }, orderBy: { createdAt: 'asc' } } },
  });
  if (!row) throw notFound('Enquiry');
  res.json(row);
});

enquiriesRouter.put('/enquiries/:id', async (req, res) => {
  const input = enquiryUpdateSchema.parse(req.body);
  const row = await prisma.enquiry.update({ where: { id: String(req.params.id) }, data: input });
  await audit(req, 'enquiry.update', 'enquiry', row.id, input.status);
  res.json(row);
});

enquiriesRouter.post('/enquiries/:id/notes', async (req, res) => {
  const { body } = noteSchema.parse(req.body);
  await prisma.enquiryNote.create({ data: { body, enquiryId: String(req.params.id), authorId: req.user!.id } });
  await audit(req, 'enquiry.note', 'enquiry', String(req.params.id));
  res.status(201).json({ ok: true });
});

enquiriesRouter.delete('/enquiries/:id', async (req, res) => {
  await prisma.enquiry.update({ where: { id: String(req.params.id) }, data: { deletedAt: new Date() } });
  await audit(req, 'enquiry.delete', 'enquiry', String(req.params.id));
  res.json({ ok: true });
});
