# Production launch checklist

## Company confirmations
- [ ] Address checked against the licence documents; "Address verified" ticked
- [ ] Telephone, email, WhatsApp, hours and social profiles entered (verified only)
- [ ] Authorisations confirmed for: fertilizers, seafood, freight forwarding, customs clearing, transport,
      oil/petroleum. The supplied licence categories are wholesale trade; **hide or reword any division the
      company cannot lawfully perform**
- [ ] Decide whether to publish NUIT and licence details
- [ ] Logo uploaded; genuine company photographs added, replacing stock images where possible
- [ ] A higher-resolution, current photograph of the Port of Beira obtained (the bundled one is 700×400, March 2019)
- [ ] Stock and Wikimedia photographs reviewed against web/public/images/image-manifest.json
- [ ] English and Portuguese text reviewed by the company (Portuguese by a native Mozambican business speaker)
- [ ] Privacy Policy, Terms and Cookie Policy reviewed by a lawyer

## Technical
- [ ] `SITE_ENV=production`, correct `SITE_URL`, HTTPS, fresh `APP_ENCRYPTION_KEY`
- [ ] Administrator accounts created, 2FA on
- [ ] SMTP configured and test email received; a test enquiry appears in the dashboard
- [ ] Every page checked in both languages on phone and desktop
- [ ] `/robots.txt` and `/sitemap.xml` correct; structured data checked with the Rich Results Test
- [ ] PageSpeed Insights run on main pages
- [ ] Backup cron installed and a restore rehearsed
- [ ] Search Console verified, sitemap submitted, Analytics connected
