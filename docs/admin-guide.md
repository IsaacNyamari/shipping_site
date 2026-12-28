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
