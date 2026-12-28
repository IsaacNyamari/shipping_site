# Administration

## First account
```powershell
npm run admin:create
```
On the server, run it in `<deploy-path>/current`. Running it for an existing email resets that password and 2FA.
`ADMIN_EMAIL`, `ADMIN_NAME` and `ADMIN_PASSWORD` can be set for non-interactive use.

## Roles
Super Administrator (everything), Administrator (all but GitHub connection settings), Content Manager,
SEO Manager, Operations Manager (enquiries). A Super Administrator can change role permissions.

## Editing
- **Pages**: status Draft, Published, Scheduled or Archived. Save as Draft, then "Preview saved version".
  Editing a published page changes the live page as soon as you save.
- **Homepage**: Pages → home → sections.
- **Divisions**: create a page of type DIVISION, then add it under Divisions and services.
- **Products**: nothing is seeded. Publish only verified items; no price or stock fields exist on purpose.
- **Articles**: cannot be published until the accuracy box is ticked. One language is allowed.
- **Translations**: interface labels. Page text is edited on the page.
- **Settings**: company, contact details, analytics, verification codes and SMTP.

## Enquiries
Statuses run from New to Completed or Closed. Assign, add internal notes, filter and export CSV.
Email notifications require SMTP settings; enquiries are saved even if email fails.

## Photographs

The bundled photographs live in `web/public/images/`, and `image-manifest.json` there records each
one's source, creator, licence and download date. `npm run db:seed` (or `npm run images:import`)
copies them into the media library, which generates WebP and AVIF sizes under `uploads/`.

- **Media**: upload, preview, filter by category, edit alt text and captions in both languages,
  replace a file (every page using it updates) or delete it.
- **Pages**: *Main image* is the header and card photograph. Section types *Feature with image*,
  *Photograph banner* and *Call to action* take a section image; *Image gallery* takes several.
- Credit is shown on the site for licences that require it (Creative Commons, GODL-India).
  Unsplash photographs need none.
- Do not caption a stock photograph as company premises, staff or assets, or as Beira.
