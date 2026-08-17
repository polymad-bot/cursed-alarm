# Cursed Alarm website

Static website for `https://cursedalarm.polymad.dev`.

## Pages

- `index.html` - landing page
- `privacy.html` - app privacy policy
- `support.html` - support and troubleshooting
- `terms.html` - terms of use

## Local preview

From this directory, run:

```powershell
python -m http.server 4173
```

Then open `http://localhost:4173`.

## Vercel deployment

This directory has no build step. If it is moved into its own GitHub repository, import that repository in Vercel and keep the framework preset set to `Other` with the output directory left blank.

If it remains inside the Cursed Alarm repository, set the Vercel root directory to `marketing/site`.

After the first deployment, add `cursedalarm.polymad.dev` in Vercel and create the DNS record Vercel requests at the provider for `polymad.dev`.

## Before launch

Add real screenshots captured from the final signed Android build. Replace the email test CTA with the public Google Play listing URL after release.
