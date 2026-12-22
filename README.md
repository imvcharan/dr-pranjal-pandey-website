# Dr. Pranjal Pandey — website redesign

A Next.js App Router website for a refreshed neurosurgery practice. It includes a responsive homepage, locally imported WordPress articles and treatment guides, a clinic gallery, shared navigation/footer, video and certificate sections, and SEO metadata/sitemap.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Run `npm run lint` and `npm run build` before submitting changes.

## Local superadmin and MySQL

The admin workspace is available at [http://localhost:3000/admin](http://localhost:3000/admin). It manages editorial content and clinic appointment requests using an environment-managed Superadmin account, database-backed Admin accounts, and MySQL.

Blog posts and treatment pages have separate admin views, create flows, and type-specific save actions. Both remain in the shared `editorial_entries` table, distinguished by the `POST` and `TREATMENT` types.

1. Copy `.env.example` to `.env.local`.
2. Set the MySQL connection fields (`MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, and `MYSQL_PASSWORD`) along with `SUPERADMIN_EMAIL` and a unique `SUPERADMIN_PASSWORD`. For local Docker, use the example values in `.env.example`. Generate an `ADMIN_SESSION_SECRET` of at least 32 characters (PowerShell):

   ```powershell
   $bytes = New-Object byte[] 32
   [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
   [Convert]::ToBase64String($bytes)
   ```

3. Start Docker Desktop, then run `docker compose --env-file .env.local up -d`. MySQL is exposed only on `127.0.0.1:3306` and keeps data in a named volume.
4. Apply database migrations, seed starter entries and import the structured treatment sections with `npm run db:setup`. Migrations are tracked, seeding is additive, and the treatment importer updates only guides whose sections differ from the source document.
5. Run `npm run dev` and sign in at `/admin/login`.

The Superadmin can bootstrap Admin accounts, and all Admin accounts have full workspace access, including content, appointments, team management, activity logs, and permanent content removal. Admins can view the Superadmin's configured email and audited activity at `/admin/superadmin`; credentials are never shown. Use `/admin/account` to change an Admin password. Any Admin can reset another Admin's password or deactivate their account from Team; both actions revoke existing sessions. Forgot-password recovery is handled by another Admin because no email delivery provider is configured. The Superadmin password remains environment-managed. Use the workspace's Sign out button to end the current session.

The public site reads published entries from MySQL when the `MYSQL_*` connection fields are set; without them, or when MySQL is temporarily unavailable, the existing imported JSON remains the public fallback. Existing deployments may continue using `DATABASE_URL` until they migrate to separate fields. Never commit `.env.local` or production credentials.

Patients can request an in-person or online appointment at `/contact-us/` (legacy `/appointments` links permanently redirect there). Preferred requests can be submitted up to 90 days ahead and are not confirmed until clinic staff contact the patient; the success message includes a request reference to share with the clinic. Staff review, schedule, reschedule, complete, or cancel requests in `/admin/appointments`; no email provider is configured, so contact and confirmation are handled by phone. Appointment requests intentionally do not collect symptoms or medical records. Consent time and privacy-notice version are recorded with each new request. Completed or cancelled requests are retained for 90 days after closure, then permanently deleted by the retention cleanup; admins can run it from the appointment inbox.

### Production deployment

- Replace all local-only database and superadmin credentials. Keep `ADMIN_SESSION_SECRET` random and at least 32 characters; changing `SUPERADMIN_PASSWORD` invalidates existing sessions.
- Production builds run `next build` and do not connect to or mutate MySQL. Apply schema and content updates explicitly with `npm run db:setup` during deployment; it runs migrations, performs the one-time starter-content bootstrap and imports structured sections for the 21 treatment guides in the source document. The treatment importer writes only entries whose sections differ. Set `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, and `MYSQL_PASSWORD` from Hostinger's database connection flow; separating credentials avoids URL-encoding passwords. `DATABASE_URL` is still accepted as a compatibility fallback. The seed marker prevents later setup runs from re-adding deleted starter entries; `npm run db:seed -- --force` explicitly adds any missing starter entries. Back up the database before deploying schema changes.
- Remote MySQL connections require verified TLS. Configure a trusted CA if your provider does not use a system-trusted certificate.
- The login limiter keys attempts by client IP using `x-real-ip` or the first `x-forwarded-for` address. Put the app behind a trusted reverse proxy that overwrites these headers; do not allow clients to supply the trusted IP headers directly.
- Appointment requests are rate-limited per hashed client address. Apply migrations `011-appointment-management.sql`, `012-appointment-request-limits.sql`, and `023-appointment-consent-retention-and-search.sql` before deployment; `npm run db:setup` applies them automatically.
- Set `APPOINTMENT_RETENTION_SECRET` to a random secret of at least 32 characters and configure a daily Hostinger cron request: `POST https://www.drpranjal.com/api/cron/purge-appointments/` with `Authorization: Bearer <secret>`. The endpoint permanently removes completed/cancelled requests whose closure date is at least 90 days old. Admins can also run the same cleanup from `/admin/appointments`.
- Keep the dashboard behind HTTPS and restrict access at the network or identity-provider layer where possible. Failed-login counters are stored as keyed hashes and expire after one day.
- New entries are drafts by default. Scheduled entries become visible at the selected date and time in the chosen timezone.

## Workspace structure

```text
src/
  app/
    globals.css       Design tokens and responsive styles
    favicon.ico       Multi-size browser and search-result favicon
    icon.png          Warm logo mark for browser and search-result icons
    apple-icon.png    Home-screen icon for Apple devices
    layout.tsx        Global metadata, structured data, header and footer
    page.tsx          Homepage
    blog/             Article archive
    treatments/       Treatment guide archive
    gallery/          Local clinic and care photographs
    [slug]/           Imported article and treatment detail routes
    sitemap.ts        Sitemap for all public content routes
    robots.ts         Public crawl rules and sitemap location
  components/
    breadcrumb-json-ld.tsx Structured data for visible breadcrumbs
    site-header.tsx   Responsive primary navigation and appointment CTA
    site-footer.tsx   Clinic contact details and secondary navigation
    editorial-card.tsx Reusable locally imaged article/treatment card
    editorial-content.tsx Renderer for sanitized imported article content
  lib/
    site-content.ts   Shared contact, care-area and expertise content
    editorial-content.ts Validated local editorial data
scripts/
  import-wordpress-content.py Imports public WordPress content and downloads images
src/data/
  wordpress-content.json Locally stored imported articles and treatment guides
public/
  brand-mark.svg      Warm brand mark illustration
  images/
    dr-pranjal-pandey-logo.png Supplied logo image used in the header and footer
    dr-pranjal-pandey.png
    neural-network.svg Original decorative brain/spine artwork
    hero-surgical-care-poster.jpg Poster frame for the hero background video
    certificates/       Downloaded public certificates and award image
    site-content/       Downloaded images used by articles, treatments and gallery
    videos/             Local thumbnails for featured YouTube videos
  videos/
    hero-surgical-care.mp4 Optimized silent hero background video
```

The visual system pairs a dark plum and warm coral-orange brand palette with cream surfaces and serif display headings. Imported article, treatment and gallery images are stored under `public/images/site-content/`; rendered content references local paths rather than remote WordPress image URLs. To refresh the source data, run `python scripts/import-wordpress-content.py`, then `npm run content:sync` to update existing MySQL entries while saving their previous versions in editorial revision history.

Treatment cards use distinct condition-related images. Reused or unsuitable legacy images are omitted, and a treatment without a suitable unique image displays a neutral blank image area instead of reusing another treatment's artwork.

Uploaded images can be reviewed in `/admin/media`; deletion is limited to images not referenced by any current, trashed, or revision-history content.

## Existing site hierarchy reviewed

The current sitemap and key profile/contact pages show these content groups:

- Home
- Doctor profile and qualifications
- Conditions and treatment pages, including brain tumours, haemorrhage, stroke/paralysis, epilepsy, headaches/migraine, spine disorders, Parkinson's, dementia and neuro-infections
- Surgical expertise
- Blog and patient education articles
- Gallery
- Contact and appointment enquiries

The homepage introduces care areas, expertise, doctor credentials, educational videos, certificates, a small recent-articles preview, FAQs and contact details. The full article and treatment archives are available at `/blog/` and `/treatments/`; individual pages preserve their existing root-level slugs.

## SEO and migration notes

- Keep current high-value page and article slugs wherever possible. Before launch, map every indexed URL and add permanent redirects for URLs that must change.
- Transfer existing title/description metadata, canonical URLs, media alt text and article content; then publish an updated sitemap and robots rules.
- Editorial entries support an optional SEO title, meta description and focus query in the admin editor. Blank SEO fields fall back to the entry title and excerpt; focus queries are for editorial planning and are not emitted as a `keywords` meta tag. Migration `010-editorial-seo-fields.sql` is applied by `npm run db:setup`.
- Submit `/sitemap.xml` in Search Console after deployment and use Search Console query/impression data to validate keyword targets. Google autocomplete suggests query phrasing but does not provide search-volume estimates.
- Public pages preserve the original site's trailing-slash canonical URLs. `/about-us/` and `/contact-us/` retain their legacy paths; `/about` and `/appointments` permanently redirect to them. The admin dashboard is `noindex, nofollow` and excluded from crawling.
- The legacy site gives conflicting experience figures (10+ and 15+ years), so the redesign does not publish a year count until the clinic confirms it.
- The homepage canonical URL and Physician JSON-LD use `https://www.drpranjal.com`; review these values before deploying to a different domain.
- The `/admin` workspace uses an environment-managed Superadmin plus full-access, database-backed Admin accounts. Migrations `013-admin-role-renaming.sql` through `016-admin-audit-actor-index.sql` convert existing editor accounts and index activity by actor; `npm run db:setup` applies them automatically. Start with the local setup above; review access controls, database credentials and rate limiting before exposing the admin route publicly.

Medical content and claims should be reviewed by the practice before publication.
