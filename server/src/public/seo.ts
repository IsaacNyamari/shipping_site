import { LOCALES, type Locale, type NavLink, type SeoData, type SitePayload } from '@eg/shared';
import { env } from '../env';
import { imageLookup } from '../lib/media';
import { prisma } from '../lib/prisma';
import { getSetting } from '../lib/settings';

export const absolute = (href: string) => (/^https?:\/\//.test(href) ? href : `${env.SITE_URL}${href}`);

export function truncate(value: string, max = 155) {
  const flat = value.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[#*\s]+/g, ' ').trim();
  return flat.length <= max ? flat : `${flat.slice(0, flat.lastIndexOf(' ', max - 1))}…`;
}

export interface SeoInput {
  site: SitePayload;
  entity: { type: 'page' | 'product' | 'article'; id: string } | null;
  schema: 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage';
  heading: string;
  summary: string;
  imageId?: string | null;
  url: string;
  alternates: Partial<Record<Locale, string>>;
  breadcrumbs: NavLink[];
  noindex?: boolean;
  ogType?: string;
  /** Extra schema.org nodes for this page. */
  extra?: Record<string, unknown>[];
}

function organisation(site: SitePayload) {
  const { company, contact } = site;
  const sameAs = [
    contact.linkedin, contact.facebook, contact.instagram, contact.x, contact.youtube, contact.googleBusinessUrl,
  ].filter(Boolean);
  return {
    '@type': 'Organization',
    '@id': `${env.SITE_URL}/#organisation`,
    name: company.brandName,
    legalName: company.legalName,
    url: env.SITE_URL,
    description: site.locale === 'pt' ? company.descriptionPt : company.descriptionEn,
    ...(site.logo && { logo: absolute(site.logo.src) }),
    ...(company.streetAddress && {
      address: {
        '@type': 'PostalAddress',
        streetAddress: company.streetAddress,
        addressLocality: company.city,
        addressRegion: company.region,
        addressCountry: company.countryCode,
      },
    }),
    ...(contact.email && { email: contact.email }),
    ...(contact.phone && { telephone: contact.phone }),
    ...(company.showLicence && company.nuit && { taxID: company.nuit }),
    ...(sameAs.length && { sameAs }),
  };
}

export async function buildSeo(input: SeoInput): Promise<SeoData> {
  const { site, url, heading } = input;
  const locale = site.locale;
  const [settings, meta] = await Promise.all([
    getSetting('site'),
    input.entity
      ? prisma.seoMetadata.findUnique({
          where: {
            entityType_entityId_locale: { entityType: input.entity.type, entityId: input.entity.id, locale },
          },
        })
      : null,
  ]);
  const image = await imageLookup([meta?.ogImageId, input.imageId, settings.defaultOgImageId], locale);
  const og = image(meta?.ogImageId) ?? image(input.imageId) ?? image(settings.defaultOgImageId);

  const title = meta?.title || [heading, settings.titleSuffix].filter(Boolean).join(' | ');
  const description =
    meta?.description ||
    truncate(input.summary) ||
    (locale === 'pt' ? settings.defaultDescriptionPt : settings.defaultDescriptionEn);
  const canonical = absolute(meta?.canonicalUrl || url);

  const noindex = !env.indexable || input.noindex || meta?.noindex;
  const nofollow = !env.indexable || meta?.nofollow;
  const robots = `${noindex ? 'noindex' : 'index'}, ${nofollow ? 'nofollow' : 'follow'}`;

  const alternates = LOCALES.flatMap((l) =>
    input.alternates[l] ? [{ hreflang: l as string, href: absolute(input.alternates[l]) }] : [],
  );
  if (input.alternates.en) alternates.push({ hreflang: 'x-default', href: absolute(input.alternates.en) });

  const graph: unknown[] = [organisation(site)];
  if (meta?.structuredData !== false) {
    graph.push({
      '@type': input.schema,
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: title,
      description,
      inLanguage: locale,
      isPartOf: { '@id': `${env.SITE_URL}/#website` },
      about: { '@id': `${env.SITE_URL}/#organisation` },
    });
    graph.push({
      '@type': 'WebSite',
      '@id': `${env.SITE_URL}/#website`,
      url: env.SITE_URL,
      name: site.company.brandName,
      publisher: { '@id': `${env.SITE_URL}/#organisation` },
      inLanguage: LOCALES,
    });
    if (input.breadcrumbs.length > 1) {
      graph.push({
        '@type': 'BreadcrumbList',
        itemListElement: input.breadcrumbs.map((c, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: c.label,
          item: absolute(c.href),
        })),
      });
    }
    graph.push(...(input.extra ?? []));
  }

  return {
    title,
    description,
    canonical,
    robots,
    ogType: input.ogType ?? 'website',
    ogTitle: meta?.ogTitle || title,
    ogDescription: meta?.ogDescription || description,
    ogImage: og ? absolute(og.src) : '',
    alternates: noindex && env.indexable ? [] : alternates,
    verification: { google: settings.googleVerification, bing: settings.bingVerification },
    jsonLd: [{ '@context': 'https://schema.org', '@graph': graph }],
  };
}
