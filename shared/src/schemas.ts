import { z } from 'zod';
import {
  AVAILABILITY, CONTENT_STATUSES, ENQUIRY_STATUSES, ENQUIRY_TYPES, LOCALES, PAGE_TYPES,
} from './constants';

/* Validation messages are translation keys, resolved by the client. */
const required = (max = 200) => z.string().trim().min(1, 'validation.required').max(max, 'validation.tooLong');
const optional = (max = 200) => z.string().trim().max(max, 'validation.tooLong').default('');
const email = z.string().trim().max(200).email('validation.email');
export const password = z.string().min(12, 'validation.password').max(200, 'validation.tooLong');

export const slug = z
  .string()
  .trim()
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'validation.slug');
/** Path after the locale prefix, e.g. "services/seafood". Empty string is the home page. */
export const pagePath = z
  .string()
  .trim()
  .max(200)
  .regex(/^$|^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/, 'validation.slug');

/** Site-relative or https URL; rejects javascript: and protocol-relative links. */
export const safeUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || /^(https:\/\/|\/(?!\/)|mailto:|tel:)/.test(v), 'validation.url');

export const enquirySchema = z.object({
  name: required(120),
  company: optional(160),
  email,
  phone: optional(40),
  country: optional(80),
  type: z.enum(ENQUIRY_TYPES, { message: 'validation.required' }),
  subject: optional(200),
  message: z.string().trim().min(20, 'validation.messageShort').max(5000, 'validation.tooLong'),
  consent: z.literal(true, { message: 'validation.consent' }),
  locale: z.enum(LOCALES),
  sourcePath: optional(300),
  /** Honeypot: must stay empty. */
  website: z.string().max(200).default(''),
  /** Milliseconds between form render and submit. */
  elapsed: z.number().int().nonnegative(),
});
export type EnquiryInput = z.input<typeof enquirySchema>;

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'validation.required').max(200),
  code: z.string().trim().max(10).default(''),
});
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ token: required(200), password });
export const changePasswordSchema = z.object({ current: required(200), password });
export const changeEmailSchema = z.object({ email, current: required(200) });

export const userSchema = z.object({
  name: required(120),
  email,
  roleId: required(60),
  isActive: z.boolean(),
  password: z.union([z.literal(''), password]).default(''),
});

const blockItem = z.object({ title: optional(160), text: optional(1200), href: safeUrl.default('') });
export const blockSchema = z.object({
  type: z.enum(['hero', 'prose', 'list', 'cards', 'split', 'divisions', 'cta', 'enquiry', 'gallery', 'banner']),
  heading: optional(200),
  body: optional(20000),
  label: optional(80),
  href: safeUrl.default(''),
  label2: optional(80),
  href2: safeUrl.default(''),
  imageId: z.string().max(60).default(''),
  imageIds: z.array(z.string().max(60)).max(24).default([]),
  visible: z.boolean().default(true),
  items: z.array(blockItem).max(24).default([]),
});
export type Block = z.infer<typeof blockSchema>;

export const pageSchema = z.object({
  key: slug,
  type: z.enum(PAGE_TYPES),
  status: z.enum(CONTENT_STATUSES),
  publishAt: z.string().nullable().default(null),
  imageId: z.string().max(60).nullable().default(null),
  translations: z
    .array(
      z.object({
        locale: z.enum(LOCALES),
        path: pagePath,
        title: required(160),
        navLabel: required(80),
        intro: optional(1000),
        blocks: z.array(blockSchema).max(40),
      }),
    )
    .length(2),
});

export const divisionSchema = z.object({
  pageId: required(60),
  sortOrder: z.number().int().min(0).max(999),
  isVisible: z.boolean(),
  services: z
    .array(
      z.object({
        isVisible: z.boolean(),
        translations: z
          .array(z.object({ locale: z.enum(LOCALES), name: required(160), description: optional(1000) }))
          .length(2),
      }),
    )
    .max(30),
});

export const categorySchema = z.object({
  sortOrder: z.number().int().min(0).max(999),
  isVisible: z.boolean(),
  translations: z
    .array(z.object({ locale: z.enum(LOCALES), name: required(120), slug, description: optional(2000) }))
    .length(2),
});

export const productSchema = z.object({
  categoryId: required(60),
  status: z.enum(CONTENT_STATUSES),
  publishAt: z.string().nullable().default(null),
  availability: z.enum(AVAILABILITY),
  imageIds: z.array(z.string().max(60)).max(12),
  translations: z
    .array(
      z.object({
        locale: z.enum(LOCALES),
        name: required(160),
        slug,
        description: optional(8000),
        specifications: z.array(z.object({ label: required(80), value: required(200) })).max(30),
        origin: optional(160),
        packaging: optional(300),
        minimumOrder: optional(160),
      }),
    )
    .length(2),
});

export const articleSchema = z.object({
  status: z.enum(CONTENT_STATUSES),
  publishAt: z.string().nullable().default(null),
  authorName: required(120),
  featuredImageId: z.string().max(60).nullable().default(null),
  factChecked: z.boolean(),
  categoryIds: z.array(z.string().max(60)).max(10),
  tagNames: z.array(z.string().trim().min(1).max(40)).max(15),
  /* An article may exist in one language only. */
  translations: z
    .array(
      z.object({
        locale: z.enum(LOCALES),
        slug,
        title: required(180),
        excerpt: optional(400),
        body: z.string().max(60000).default(''),
      }),
    )
    .min(1)
    .max(2),
});

export const blogCategorySchema = z.object({ slug, nameEn: required(80), namePt: required(80) });

export const menuSchema = z.object({
  items: z
    .array(
      z.object({
        pageId: z.string().max(60).nullable(),
        url: safeUrl.default(''),
        labelEn: optional(80),
        labelPt: optional(80),
        isVisible: z.boolean(),
      }),
    )
    .max(30),
});

export const mediaMetaSchema = z.object({
  altEn: optional(250),
  altPt: optional(250),
  credit: optional(250),
  license: optional(120),
  sourceUrl: safeUrl.default(''),
  captionEn: optional(300),
  captionPt: optional(300),
  category: optional(60),
});

export const enquiryUpdateSchema = z.object({
  status: z.enum(ENQUIRY_STATUSES),
  assignedToId: z.string().max(60).nullable(),
});
export const noteSchema = z.object({ body: required(4000) });

export const seoSchema = z.object({
  title: optional(120),
  description: optional(320),
  canonicalUrl: safeUrl.default(''),
  focusKeyword: optional(100),
  secondaryKeywords: optional(400),
  ogTitle: optional(120),
  ogDescription: optional(320),
  ogImageId: z.string().max(60).nullable().default(null),
  noindex: z.boolean(),
  nofollow: z.boolean(),
  includeInSitemap: z.boolean(),
  structuredData: z.boolean(),
});

export const redirectSchema = z.object({
  fromPath: z.string().trim().max(300).regex(/^\/(?!\/)[^\s?#]*$/, 'validation.url'),
  toPath: z.string().trim().max(500).regex(/^(https:\/\/|\/(?!\/))[^\s]*$/, 'validation.url'),
  statusCode: z.union([z.literal(301), z.literal(302)]),
});

export const companySettingsSchema = z.object({
  legalName: required(200),
  brandName: required(160),
  descriptionEn: optional(600),
  descriptionPt: optional(600),
  logoId: z.string().max(60).default(''),
  streetAddress: optional(250),
  city: optional(80),
  region: optional(80),
  countryCode: optional(2),
  addressVerified: z.boolean(),
  mapQuery: optional(250),
  nuit: optional(30),
  licenceNumber: optional(60),
  licenceDate: optional(20),
  licensedCategoriesEn: optional(2000),
  licensedCategoriesPt: optional(2000),
  showLicence: z.boolean(),
});

export const contactSettingsSchema = z.object({
  email: z.union([z.literal(''), email]),
  phone: optional(40),
  whatsapp: optional(40),
  hoursEn: optional(200),
  hoursPt: optional(200),
  linkedin: safeUrl.default(''),
  facebook: safeUrl.default(''),
  instagram: safeUrl.default(''),
  x: safeUrl.default(''),
  youtube: safeUrl.default(''),
  googleBusinessUrl: safeUrl.default(''),
});

const idPattern = (re: RegExp) => z.string().trim().refine((v) => v === '' || re.test(v), 'validation.identifier');
export const siteSettingsSchema = z.object({
  defaultLocale: z.enum(LOCALES),
  titleSuffix: optional(60),
  defaultDescriptionEn: optional(320),
  defaultDescriptionPt: optional(320),
  defaultOgImageId: z.string().max(60).default(''),
  footerTextEn: optional(600),
  footerTextPt: optional(600),
  googleVerification: idPattern(/^[A-Za-z0-9_-]{10,100}$/).default(''),
  bingVerification: idPattern(/^[A-Za-z0-9]{10,64}$/).default(''),
  ga4Id: idPattern(/^G-[A-Z0-9]{4,20}$/).default(''),
  gtmId: idPattern(/^GTM-[A-Z0-9]{4,12}$/).default(''),
  searchConsoleProperty: optional(200),
  cookieBanner: z.boolean(),
});

export const notificationSchema = z.object({
  smtpHost: optional(200),
  smtpPort: z.number().int().min(1).max(65535),
  smtpSecure: z.boolean(),
  smtpUser: optional(200),
  /** Empty keeps the stored password. */
  smtpPass: z.string().max(300).default(''),
  fromAddress: z.union([z.literal(''), email]),
  recipients: z.array(email).max(10),
  notifyOnEnquiry: z.boolean(),
});

export const githubSchema = z.object({
  owner: z.string().trim().regex(/^[A-Za-z0-9-]{1,39}$/, 'validation.identifier'),
  repo: z.string().trim().regex(/^[A-Za-z0-9._-]{1,100}$/, 'validation.identifier'),
  branch: z.string().trim().regex(/^[A-Za-z0-9._/-]{1,120}$/, 'validation.identifier'),
  workflowFile: z.string().trim().regex(/^[A-Za-z0-9._-]+\.ya?ml$/, 'validation.identifier'),
  /** Empty keeps the stored token. */
  token: z.string().trim().max(300).default(''),
});

export type CompanySettings = z.infer<typeof companySettingsSchema>;
export type ContactSettings = z.infer<typeof contactSettingsSchema>;
export type SiteSettings = z.infer<typeof siteSettingsSchema>;
