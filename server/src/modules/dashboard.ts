import { Router } from 'express';
import { z } from 'zod';
import { env } from '../env';
import { prisma } from '../lib/prisma';
import { getSetting } from '../lib/settings';
import { can } from '../middleware/auth';
import { visible } from '../public/urls';

export const dashboardRouter = Router();

dashboardRouter.get('/dashboard', can('dashboard.view'), async (req, res) => {
  const allowed = (p: string) => req.user!.permissions.includes(p);
  const [total, fresh, pages, products, articles, activity, deployment, site, company, contact, smtp, github] =
    await Promise.all([
      prisma.enquiry.count({ where: { deletedAt: null } }),
      prisma.enquiry.count({ where: { deletedAt: null, status: 'NEW' } }),
      prisma.page.count({ where: visible() }),
      prisma.product.count({ where: visible() }),
      prisma.article.count({ where: visible() }),
      allowed('audit.view')
        ? prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 12, include: { user: { select: { name: true } } } })
        : [],
      prisma.deployment.findFirst({ orderBy: { createdAt: 'desc' } }),
      getSetting('site'),
      getSetting('company'),
      getSetting('contact'),
      prisma.notificationSetting.findUnique({ where: { id: 'default' } }),
      prisma.gitHubIntegration.findUnique({ where: { id: 'default' } }),
    ]);

  const warnings: string[] = [];
  if (!company.addressVerified) {
    warnings.push('Confirm the public address against the licence documents, then mark it verified in Settings.');
  }
  if (!contact.email || !contact.phone) warnings.push('Add the verified telephone number and email address in Settings.');
  if (!company.logoId) warnings.push('No logo uploaded: the text wordmark is shown.');
  if (!env.indexable) warnings.push('This environment is hidden from search engines (SITE_ENV is not "production").');

  res.json({
    enquiries: { total, new: fresh },
    published: { pages, products, articles },
    activity,
    website: { url: env.SITE_URL, environment: env.SITE_ENV, commit: env.APP_COMMIT, indexable: env.indexable },
    deployment,
    seo: {
      googleVerification: Boolean(site.googleVerification),
      analytics: Boolean(site.ga4Id || site.gtmId),
    },
    integrations: { smtp: Boolean(smtp?.smtpHost), github: Boolean(github?.tokenEnc || env.GITHUB_TOKEN) },
    warnings,
  });
});

dashboardRouter.get('/audit', can('audit.view'), async (req, res) => {
  const page = z.coerce.number().int().min(1).default(1).parse(req.query.page);
  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * 50,
      take: 50,
      include: { user: { select: { name: true } } },
    }),
    prisma.auditLog.count(),
  ]);
  res.json({ items, total, page, pageSize: 50 });
});
