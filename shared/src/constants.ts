export const LOCALES = ['en', 'pt'] as const;
export type Locale = (typeof LOCALES)[number];
export const isLocale = (v: string): v is Locale => (LOCALES as readonly string[]).includes(v);

export const CONTENT_STATUSES = ['DRAFT', 'PUBLISHED', 'SCHEDULED', 'ARCHIVED'] as const;
export const PAGE_TYPES = [
  'HOME', 'ABOUT', 'SERVICES', 'DIVISION', 'PRODUCTS', 'LOGISTICS', 'PORT',
  'CONTACT', 'INSIGHTS', 'LEGAL', 'SITEMAP', 'SEARCH', 'CUSTOM',
] as const;
export type PageType = (typeof PAGE_TYPES)[number];
export const AVAILABILITY = ['ON_REQUEST', 'AVAILABLE', 'SEASONAL', 'UNAVAILABLE'] as const;
export const ENQUIRY_STATUSES = [
  'NEW', 'UNDER_REVIEW', 'CONTACTED', 'QUOTED', 'IN_NEGOTIATION', 'COMPLETED', 'CLOSED',
] as const;
export const ENQUIRY_TYPES = [
  'commodities', 'fertilizers', 'seafood', 'import-export', 'freight-clearing',
  'cargo-maritime', 'oil-transport', 'contracts', 'merchandise', 'partnership', 'supplier', 'other',
] as const;

export const PERMISSIONS = [
  'dashboard.view',
  'content.manage',
  'media.manage',
  'seo.manage',
  'enquiries.manage',
  'settings.manage',
  'users.manage',
  'audit.view',
  'integrations.manage',
  'deploy.view',
  'deploy.trigger',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLES: { key: string; name: string; permissions: readonly Permission[] }[] = [
  { key: 'super_admin', name: 'Super Administrator', permissions: PERMISSIONS },
  {
    key: 'admin',
    name: 'Administrator',
    permissions: PERMISSIONS.filter((p) => p !== 'integrations.manage'),
  },
  { key: 'content_manager', name: 'Content Manager', permissions: ['dashboard.view', 'content.manage', 'media.manage'] },
  { key: 'seo_manager', name: 'SEO Manager', permissions: ['dashboard.view', 'seo.manage', 'media.manage'] },
  { key: 'operations_manager', name: 'Operations Manager', permissions: ['dashboard.view', 'enquiries.manage'] },
];
