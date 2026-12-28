import {
  companySettingsSchema, contactSettingsSchema, siteSettingsSchema,
  type CompanySettings, type ContactSettings, type SiteSettings,
} from '@eg/shared';
import type { Prisma } from '@prisma/client';
import { cached, clearCache } from './cache';
import { prisma } from './prisma';

export const defaultCompany: CompanySettings = {
  legalName: 'EG AGRI IMPORT & EXPORT, LIMITADA',
  brandName: 'EG Agri Import & Export Lda',
  descriptionEn:
    'International trading, agricultural supply and logistics partner based in Beira, Mozambique.',
  descriptionPt:
    'Parceiro de comércio internacional, abastecimento agrícola e logística sediado na Beira, Moçambique.',
  logoId: '',
  streetAddress: 'Av. De Moçambique, N. 25',
  city: 'Beira',
  region: 'Sofala',
  countryCode: 'MZ',
  addressVerified: false,
  mapQuery: '',
  nuit: '400912382',
  licenceNumber: '2795/67/01/GR/2018',
  licenceDate: '2018-09-12',
  licensedCategoriesEn:
    'Cereals, seeds, legumes, oilseeds and animal feed (primary activity)\nFish, crustaceans and molluscs\nFruit and vegetables\nDairy products, eggs, oils and fats\nMeat\nBeverages\nCoffee, sugar, tea, cocoa and spices\nPerfumes and hygiene products\nHousehold appliances',
  licensedCategoriesPt:
    'Cereais, sementes, leguminosas, oleaginosas e alimentos para animais (actividade principal)\nPeixe, crustáceos e moluscos\nFruta e produtos hortícolas\nLacticínios, ovos, óleos e gorduras\nCarne\nBebidas\nCafé, açúcar, chá, cacau e especiarias\nPerfumes e produtos de higiene\nElectrodomésticos',
  showLicence: false,
};

export const defaultContact: ContactSettings = {
  email: '', phone: '', whatsapp: '', hoursEn: '', hoursPt: '',
  linkedin: '', facebook: '', instagram: '', x: '', youtube: '', googleBusinessUrl: '',
};

export const defaultSite: SiteSettings = {
  defaultLocale: 'en',
  titleSuffix: 'EG Agri',
  defaultDescriptionEn:
    'EG Agri Import & Export Lda: agricultural commodities, import and export, and logistics from Beira, Mozambique.',
  defaultDescriptionPt:
    'EG Agri Import & Export Lda: produtos agrícolas, importação e exportação e logística a partir da Beira, Moçambique.',
  defaultOgImageId: '',
  footerTextEn: 'Connecting commodities, markets and businesses from Beira, Mozambique.',
  footerTextPt: 'Ligamos produtos, mercados e empresas a partir da Beira, Moçambique.',
  googleVerification: '', bingVerification: '', ga4Id: '', gtmId: '',
  searchConsoleProperty: '',
  cookieBanner: true,
};

const groups = {
  company: { schema: companySettingsSchema, defaults: defaultCompany },
  contact: { schema: contactSettingsSchema, defaults: defaultContact },
  site: { schema: siteSettingsSchema, defaults: defaultSite },
};
export type SettingGroup = keyof typeof groups;
export const isSettingGroup = (v: string): v is SettingGroup => Object.hasOwn(groups, v);
export const settingSchema = (group: SettingGroup) => groups[group].schema;

interface Values {
  company: CompanySettings;
  contact: ContactSettings;
  site: SiteSettings;
}

export function getSetting<G extends SettingGroup>(group: G): Promise<Values[G]> {
  return cached(`setting:${group}`, async () => {
    const row = await prisma.setting.findUnique({ where: { key: group } });
    return { ...groups[group].defaults, ...((row?.value as object) ?? {}) } as Values[G];
  });
}

export async function putSetting(group: SettingGroup, value: object) {
  const json = value as Prisma.InputJsonValue;
  await prisma.setting.upsert({ where: { key: group }, create: { key: group, value: json }, update: { value: json } });
  clearCache();
}
