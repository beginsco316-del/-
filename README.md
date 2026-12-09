# BEGIN.S DESIGN — Cloudflare Pages

The site uses Cloudflare Pages Functions, D1, and the existing KV namespace for managed photos. The contact form no longer submits to Netlify Forms.

## Cloudflare setup

1. In the Pages project, keep the build command `node build-photos.mjs` and output directory `public`.
2. Add the existing D1 database as binding `DB` and the existing KV namespace as binding `PHOTOS` to the Pages project for Production (and Preview if desired).
3. Apply `schema.sql` to the D1 database.
4. Add these Production variables/secrets in Pages → Settings → Variables and Secrets:

   - Secret `PHOTO_ADMIN_PASSWORD`: existing admin password (at least 16 characters).
   - Secret `GITHUB_TOKEN`: fine-grained GitHub token with Contents read/write access to the site repository.
   - Variable `GITHUB_REPOSITORY`: repository as `owner/name`.
   - Variable `GITHUB_BRANCH`: `main` (or the deployed branch).
   - Secret `RESEND_API_KEY`: Resend API key.
   - Variable `RESEND_FROM`: verified sender, for example `BEGIN.S DESIGN <문의@beginsdesign.co.kr>`.

5. Redeploy the Pages project. Keep the existing D1/KV data bindings when deploying so saved photos and inquiries stay available.

## Behavior

- `POST /api/contact` stores each inquiry in D1 and sends one notification through Resend to `begins009@gmail.com` and `begins_@naver.com`.
- The form reports when the inquiry was saved but email delivery is not configured or the provider rejects it. Admins can still see saved entries at the `문의 내역` tab.
- `GET /api/contact-inquiries` requires the photo admin password and returns 25 entries per page.
- The admin photo API writes image bytes to KV and, on each homepage save, commits `data/site-content.json` plus every referenced managed photo to the configured GitHub branch. The GitHub token is held only as a Cloudflare secret.

## Email setup notes

Create a Resend account and verify a sender domain before adding `RESEND_API_KEY` and `RESEND_FROM`. Add the sender verification records at the authoritative DNS provider. Preserve existing Mailplug MX records and SPF/DKIM records used by Mailplug email while adding or merging sender records; do not replace mail records with website records.

## GitHub setup notes

Create a fine-grained token restricted to this repository with Contents: Read and write. Store it as the Cloudflare secret `GITHUB_TOKEN`; do not place it in the website source, browser code, or GitHub repository. Each admin save creates a GitHub commit and triggers any repository-connected deployment.

