# SEO implementation

Rankings and indexing are decided by search engines and cannot be guaranteed.

- **Rendering**: complete HTML from the server for every public URL, with real 404 status codes.
- **URLs**: `/en/…` and `/pt/…` with translated slugs. Uppercase and stray slashes 301 to the canonical form.
  Changing a published URL creates a 301 automatically, without chains. `/` temporarily redirects to the
  default language; visitors are never redirected by location.
- **Metadata**: title, description, canonical, robots, Open Graph, X card, per language, editable.
- **hreflang**: reciprocal `en`, `pt` and `x-default` for records that exist in both languages.
- **Sitemaps**: `/sitemap.xml` index for pages, products and articles, with language alternates and images.
  Drafts, noindex pages, search results and off-site canonicals are excluded.
- **robots.txt**: blocks `/admin` and `/api/`; blocks everything outside `SITE_ENV=production`.
- **Structured data**: Organization, WebSite, WebPage/AboutPage/ContactPage/CollectionPage, BreadcrumbList,
  Service, Product (no price, rating or availability claims), BlogPosting. No LocalBusiness, hours,
  coordinates or reviews.
- **Performance**: code-split admin, responsive WebP with dimensions, lazy loading, self-hosted fonts,
  compression, immutable asset caching. Lighthouse has not been run; measure after deployment.

Dashboard checks (SEO → Page metadata) report completeness from stored content. They do not predict ranking.

## Editorial plan (to write and verify before publishing)
Agricultural commodity trading in Mozambique · Agricultural supply chains in Southern Africa · Beira and
regional trade · Import and export considerations in Mozambique · Fertilizer supply · Seafood trade ·
Cargo transportation · Freight forwarding coordination · Regional trade opportunities.
Write each in the language of its audience and link to the matching division page.
