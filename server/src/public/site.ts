import { messagesFor, type DivisionSummary, type Locale, type NavLink, type PageType, type SitePayload } from '@eg/shared';
import { cached } from '../lib/cache';
import { imageLookup } from '../lib/media';
import { prisma } from '../lib/prisma';
import { getSetting } from '../lib/settings';
import { isVisible, urlFor, visible } from './urls';

async function menu(key: string, locale: Locale): Promise<NavLink[]> {
  const found = await prisma.menu.findUnique({
    where: { key },
    include: {
      items: {
        where: { isVisible: true },
        orderBy: { sortOrder: 'asc' },
        include: { page: { include: { translations: { where: { locale } } } } },
      },
    },
  });
  return (found?.items ?? []).flatMap((item) => {
    const custom = locale === 'pt' ? item.labelPt : item.labelEn;
    if (item.page) {
      const t = item.page.translations[0];
      return t && isVisible(item.page) ? [{ label: custom || t.navLabel, href: urlFor(locale, t.path) }] : [];
    }
    return item.url && custom ? [{ label: custom, href: item.url }] : [];
  });
}

export function getSite(locale: Locale): Promise<SitePayload> {
  return cached(`site:${locale}`, async () => {
    const [company, contact, site, header, footer, divisionRows, pages, overrides] = await Promise.all([
      getSetting('company'),
      getSetting('contact'),
      getSetting('site'),
      menu('header', locale),
      menu('footer', locale),
      prisma.businessDivision.findMany({
        where: { isVisible: true, page: visible() },
        orderBy: { sortOrder: 'asc' },
        include: { page: { include: { translations: { where: { locale } } } } },
      }),
      prisma.page.findMany({
        where: { ...visible(), type: { notIn: ['DIVISION', 'CUSTOM'] } },
        include: { translations: { where: { locale } } },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.translationOverride.findMany({ where: { locale } }),
    ]);
    const image = await imageLookup([company.logoId, ...divisionRows.map((d) => d.page.imageId)], locale);
    const divisions: DivisionSummary[] = divisionRows.flatMap((d) => {
      const t = d.page.translations[0];
      return t
        ? [{ title: t.title, href: urlFor(locale, t.path), intro: t.intro, image: image(d.page.imageId) }]
        : [];
    });
    const paths: Partial<Record<PageType, string>> = {};
    const legal: Record<string, string> = {};
    for (const page of pages) {
      const t = page.translations[0];
      if (!t) continue;
      const href = urlFor(locale, t.path);
      if (page.type === 'LEGAL') legal[page.key] = href;
      else paths[page.type] ??= href;
    }
    const { footerTextEn, footerTextPt, ga4Id, gtmId, cookieBanner } = site;
    return {
      locale,
      company,
      contact,
      site: { footerTextEn, footerTextPt, ga4Id, gtmId, cookieBanner },
      logo: image(company.logoId),
      header,
      footer,
      divisions,
      paths,
      privacyHref: legal['privacy'] ?? urlFor(locale, ''),
      cookieHref: legal['cookies'] ?? urlFor(locale, ''),
      messages: messagesFor(locale, Object.fromEntries(overrides.map((o) => [o.key, o.value]))),
    };
  });
}
