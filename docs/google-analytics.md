# Google Analytics 4 and conversions

1. At https://analytics.google.com create a property and a Web data stream.
2. Put the `G-…` ID in Settings → Website, SEO and analytics. Scripts load only after the visitor accepts.
3. Accept the banner on the site and check Realtime.

The site sends `generate_lead` (enquiry sent, with `enquiry_type`) and `contact_click` (`phone`, `email`,
`whatsapp`). Mark them as key events under Admin → Events.

For Tag Manager, set the `GTM-…` ID instead and create Custom Event triggers for `generate_lead` and
`contact_click`. Do not also set the GA4 ID, or page views are counted twice. If you add tags from other
domains, extend the content security policy in `server/src/app.ts`.

No personal data from forms is sent to analytics.
