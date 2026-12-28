import type { Locale, PageType } from './constants';
import type { Block, CompanySettings, ContactSettings, SiteSettings } from './schemas';

export interface ImageData {
  src: string;
  srcSet: string;
  /** AVIF variants of the same widths; empty when the file predates AVIF generation. */
  avifSrcSet: string;
  caption: string;
  width: number;
  height: number;
  alt: string;
  credit: string;
  license: string;
  sourceUrl: string;
}

export interface NavLink {
  label: string;
  href: string;
}

export interface SitePayload {
  locale: Locale;
  company: CompanySettings;
  contact: ContactSettings;
  site: Pick<SiteSettings, 'footerTextEn' | 'footerTextPt' | 'ga4Id' | 'gtmId' | 'cookieBanner'>;
  logo: ImageData | null;
  header: NavLink[];
  footer: NavLink[];
  divisions: DivisionSummary[];
  /** Localised URLs of key pages, by page type. */
  paths: Partial<Record<PageType, string>>;
  privacyHref: string;
  cookieHref: string;
  messages: Record<string, string>;
}

export interface DivisionSummary {
  title: string;
  href: string;
  intro: string;
  image: ImageData | null;
}

export interface RenderBlock extends Block {
  image: ImageData | null;
  images: ImageData[];
}

export interface ProductSummary {
  name: string;
  href: string;
  category: string;
  categorySlug: string;
  availability: string;
  excerpt: string;
  image: ImageData | null;
}

export interface ArticleSummary {
  title: string;
  href: string;
  excerpt: string;
  author: string;
  publishedAt: string;
  categories: string[];
  image: ImageData | null;
}

export interface SeoData {
  title: string;
  description: string;
  canonical: string;
  robots: string;
  ogType: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  alternates: { hreflang: string; href: string }[];
  verification: { google: string; bing: string };
  jsonLd: unknown[];
}

interface PageBase {
  locale: Locale;
  title: string;
  intro: string;
  image: ImageData | null;
  breadcrumbs: NavLink[];
  blocks: RenderBlock[];
  /** Href of this page in each language that has one. */
  alternates: Partial<Record<Locale, string>>;
}

export type PageData = PageBase &
  (
    | { kind: 'page'; pageType: PageType; services: { name: string; description: string }[] }
    | {
        kind: 'products';
        categories: { name: string; slug: string; description: string }[];
        products: ProductSummary[];
      }
    | {
        kind: 'product';
        product: {
          name: string;
          category: string;
          availability: string;
          description: string;
          specifications: { label: string; value: string }[];
          origin: string;
          packaging: string;
          minimumOrder: string;
          images: ImageData[];
        };
      }
    | { kind: 'insights'; articles: ArticleSummary[] }
    | {
        kind: 'article';
        article: {
          body: string;
          author: string;
          publishedAt: string;
          updatedAt: string;
          categories: string[];
          tags: string[];
        };
      }
    | { kind: 'sitemap'; groups: { heading: string; links: NavLink[] }[] }
    | { kind: 'search'; query: string; results: { title: string; href: string; excerpt: string }[] }
    | { kind: 'notFound' }
  );

export interface Resolved {
  status: 200 | 404;
  page: PageData;
  seo: SeoData;
}

export interface AppPayload {
  site: SitePayload;
  resolved: Resolved;
  /** path + query the payload was resolved for */
  url: string;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
  permissions: string[];
  totpEnabled: boolean;
  csrfToken: string;
}
