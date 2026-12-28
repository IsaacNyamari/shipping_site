import { notificationSchema } from '@eg/shared';
import { Router } from 'express';
import { audit } from '../lib/audit';
import { encrypt } from '../lib/crypto';
import { HttpError, notFound } from '../lib/errors';
import { list } from '../lib/json';
import { sendMail } from '../lib/mailer';
import { prisma } from '../lib/prisma';
import { getSetting, isSettingGroup, putSetting, settingSchema } from '../lib/settings';
import { can, canAny } from '../middleware/auth';

export const settingsRouter = Router();

settingsRouter.get('/settings/:group', canAny('settings.manage', 'seo.manage', 'content.manage'), async (req, res) => {
  const group = String(req.params.group);
  if (!isSettingGroup(group)) throw notFound('Settings');
  res.json(await getSetting(group));
});

settingsRouter.put('/settings/:group', canAny('settings.manage', 'seo.manage', 'content.manage'), async (req, res) => {
  const group = String(req.params.group);
  if (!isSettingGroup(group)) throw notFound('Settings');
  /* Company and contact details may be edited by content managers; site-wide SEO by SEO managers. */
  const needed = group === 'site' ? ['settings.manage', 'seo.manage'] : ['settings.manage', 'content.manage'];
  if (!needed.some((p) => req.user!.permissions.includes(p))) throw new HttpError(403, 'You do not have permission to do this');
  const value = settingSchema(group).parse(req.body);
  await putSetting(group, value);
  await audit(req, 'settings.update', 'setting', group);
  res.json(value);
});

settingsRouter.get('/notifications', can('settings.manage'), async (_req, res) => {
  const row = await prisma.notificationSetting.findUnique({ where: { id: 'default' } });
  const { smtpPassEnc, ...rest } = row ?? {
    smtpHost: '', smtpPort: 587, smtpSecure: false, smtpUser: '', smtpPassEnc: null,
    fromAddress: '', recipients: [], notifyOnEnquiry: true,
  };
  res.json({ ...rest, recipients: list<string>(rest.recipients), smtpPass: '', hasPassword: Boolean(smtpPassEnc) });
});

settingsRouter.put('/notifications', can('settings.manage'), async (req, res) => {
  const { smtpPass, ...input } = notificationSchema.parse(req.body);
  const data = { ...input, ...(smtpPass && { smtpPassEnc: encrypt(smtpPass) }) };
  await prisma.notificationSetting.upsert({ where: { id: 'default' }, create: data, update: data });
  await audit(req, 'notifications.update');
  res.json({ ok: true });
});

settingsRouter.post('/notifications/test', can('settings.manage'), async (req, res) => {
  const sent = await sendMail({ to: req.user!.email, subject: 'SMTP test', text: 'Email notifications are working.' });
  if (!sent) throw new HttpError(502, 'The test message could not be sent. Check the SMTP settings.');
  res.json({ ok: true });
});
