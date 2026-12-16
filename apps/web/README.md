# apps/web

Light static web page (onboarding, reveal, status). A placeholder in M0; the real page is built in M3 from
`01-WEB-AND-ONBOARDING.md`. It will be served from S3 + CloudFront at grumani.app.

For the shared-link spike (M0 spike 5) this folder must also serve, at the domain root, over HTTPS with no redirect:

- `/.well-known/apple-app-site-association` (needs the Apple Team ID, app id `app.grumani`)
- `/.well-known/assetlinks.json` (needs the Android signing certificate SHA-256 from EAS)

Their values come from the owner's accounts, so they are added when those exist (see docs/PROGRESS.md, M0 open items).

## Live (16 Dec 2026)
`apps/web/public` is uploaded to grumani.app by `.github/workflows/web-deploy.yml` (see `infra/aws/`). Pages waiting for the owner's approval sit in `apps/web/drafts/`, which is never uploaded; a draft moves into `public/` once he says yes.
