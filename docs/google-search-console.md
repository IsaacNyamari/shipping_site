# Google Search Console

The site is not verified or indexed until you complete these steps.

1. Deploy with `SITE_ENV=production` and the real HTTPS `SITE_URL`.
2. At https://search.google.com/search-console add a **Domain** property.
3. Add the TXT record Google shows at your DNS provider and press Verify. (Alternative: a URL-prefix
   property, pasting the meta tag's content value into Settings → Website, SEO and analytics.)
4. Sitemaps → submit `https://your-domain/sitemap.xml`.
5. URL inspection → enter a page → Test live URL → Request indexing. Start with both home pages.
6. Indexing → Pages: review why URLs are not indexed; fix 404s, redirects and duplicates.
7. Performance: monitor queries, impressions, clicks, CTR and position.

## Data in the dashboard (optional)
1. In Google Cloud, create a project, enable the Search Console API and create a service account with a JSON key.
2. In Search Console → Settings → Users, add the service account email (restricted access).
3. Copy the key to the server outside the release folder, `chmod 600`, and set `GOOGLE_SERVICE_ACCOUNT_FILE`.
4. Set the property (for example `sc-domain:your-domain`) in Settings and restart.

## Bing
At https://www.bing.com/webmasters import from Search Console, or put the `msvalidate.01` value in Settings,
then submit the sitemap.
