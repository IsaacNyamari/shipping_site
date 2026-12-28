import type { SeoData } from './types';

export interface HeadTag {
  tag: 'meta' | 'link';
  attrs: Record<string, string>;
}

/** Single definition of the SEO tags, used by the server renderer and by client navigation. */
export function headTags(seo: SeoData): HeadTag[] {
  const meta = (name: string, content: string): HeadTag => ({ tag: 'meta', attrs: { name, content } });
  const prop = (property: string, content: string): HeadTag => ({ tag: 'meta', attrs: { property, content } });
  const tags: HeadTag[] = [
    meta('description', seo.description),
    meta('robots', seo.robots),
    { tag: 'link', attrs: { rel: 'canonical', href: seo.canonical } },
    ...seo.alternates.map((a): HeadTag => ({
      tag: 'link',
      attrs: { rel: 'alternate', hreflang: a.hreflang, href: a.href },
    })),
    prop('og:type', seo.ogType),
    prop('og:title', seo.ogTitle),
    prop('og:description', seo.ogDescription),
    prop('og:url', seo.canonical),
    meta('twitter:card', seo.ogImage ? 'summary_large_image' : 'summary'),
    meta('twitter:title', seo.ogTitle),
    meta('twitter:description', seo.ogDescription),
  ];
  if (seo.ogImage) tags.push(prop('og:image', seo.ogImage), meta('twitter:image', seo.ogImage));
  if (seo.verification.google) tags.push(meta('google-site-verification', seo.verification.google));
  if (seo.verification.bing) tags.push(meta('msvalidate.01', seo.verification.bing));
  return tags;
}
