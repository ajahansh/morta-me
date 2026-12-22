# 🏠 Morta.me
**The Most Transparent Mortgage Simulator for the European Market.**

**Live Application:** [https://morta.me](https://morta.me)

Morta.me is a high-performance, single-page application (SPA) built with **Vue 3, Vite, and Tailwind CSS**. It empowers homebuyers to simulate complex mortgage scenarios—including variable rates and early repayments—entirely on the client side for maximum privacy and speed.

## 🇪🇺 Built for Europe (for now)
Unlike generic calculators, Morta.me is built to handle the specificities of European mortgage markets.
- **Belgian Compliance:** Built-in logic for the **3-month interest penalty** (wederbeleggingsvergoeding) capped by law.
- **Regional Taxes:** Flanders (2%, or 3% for sales agreements from 1 January 2027), Wallonia (3%) and Brussels (first €200,000 exempt), plus the standard rates. All rates, sources and start dates are in `src/logic/belgium.js`.
- **Privacy First:** 100% client-side. No data ever leaves your browser. No authentication, no cookies, no tracking.

## 🚀 Getting Started

### Prerequisites
- [Docker](https://www.docker.com/)

### Development (Local)
Run the following command to start a local development server with hot-reloading:

```bash
docker compose -f docker-compose.dev.yml up --build
```
Access the app at http://localhost:5173

**Run the calculator tests** (needs Node 22, no packages):

```bash
npm test
```

**Start the production stack:**

```bash
docker compose -f docker-compose.prod.yml up -d
```

## 📄 Pages

`src/pages.js` lists every page with its address, language, title and description. `npm run build` writes each one as finished HTML in `dist/`, with the sitemap, the language links and a 404 page. To add a translation, add an entry with the same `id` and another `lang`.

## 📝 Texts and guides

* `src/i18n.js` holds the calculator texts in English, Dutch and French.
* `src/guides.js` holds the guides. Their amounts come from the calculator's rules, but rates and conditions in the sentences are written by hand. Check them when you change a rule in `src/logic/belgium.js`.
* `src/pages.js` lists every page with its address, title and description. The build adds each one to the sitemap.

## ✉️ Contact form

`src/pages/ContactPage.vue` sends the form to `worker/index.js`, which emails it with Cloudflare Email Service. This is free, because it only sends to a verified address. Cloudflare needs:

* `morta.me` as a sending domain, and the owner's address as a verified destination address.
* That address in the runtime secret `CONTACT_TO` of the `morta-me` Worker. Never write it in this repository.

Spam protection: a hidden field, a check that the form was sent from this site, and at most 3 messages a minute per visitor.

## 🔎 Weekly news and rule check

Every Monday, `.github/workflows/weekly-check.yml` runs `scripts/weekly-check.mjs`. It uses no paid service and no AI.

- **News:** it keeps headlines about buying a home from the sources in `data/sources.json`, and publishes them as links.
- **Rules:** it compares the text of official pages with the last version read (`data/rule-texts.json`). When a text changes, it opens a GitHub issue with the old and new text. The site shows "We are reviewing it" until that issue is closed.
- **It never changes a rate.** After a person confirms a change in the official text, update `src/logic/`, add a line to `data/announcements.json`, and close the issue.
- If a source cannot be read for 21 days, it opens an issue too.

Run it by hand with `npm run check -- --dry-run`, which saves nothing.

## ☁️ Hosting on Cloudflare

The site is only static files (`wrangler.jsonc`), so it needs no server.

1. In Cloudflare, create an API token with the "Edit Cloudflare Workers" template.
2. In this repository's settings, under Secrets and variables > Actions, add the secret `CLOUDFLARE_API_TOKEN` and the variable `CLOUDFLARE_ACCOUNT_ID`. The next deploy also publishes to a `workers.dev` address.
3. Add `morta.me` to Cloudflare and move the nameservers. Copy the existing DNS records first. Email forwarding from the current registrar stops with its nameservers, so set up Cloudflare Email Routing before the move.
4. Add `morta.me` as a custom domain of the `morta-me` Worker, and a redirect rule from `www.morta.me` to `morta.me`.
5. When the site works there, set the variable `OLD_SERVER` to `off`, then remove the self-hosted runner and the server.

## 🤝 Contributing

Contributions are welcome! Whether it's adding support for French/Dutch mortgage rules, adding other regions or improving the UI, please feel free to open a Pull Request.

## ⚖️ License & Adoption

MortaMe is currently transitioning to a **Dual-License Model** to ensure the project remains sustainable while staying free for the public.

* **For Individuals & Non-Profits:** **Free Forever**. Use it for your own house hunting, research, or education. If the tool helped you, [donations](https://morta.me) are encouraged to keep the servers running. 
* **For Banks & Financial Institutions:** 
    * **Standard:** Free to use "as-is" with original MortaMe branding.
    * **Partner Tier (White-Label):** Requires a commercial commitment to remove MortaMe branding or add custom corporate logos.

**Are you a bank or financial institution?** Please reach out via GitHub to discuss commercial licensing or white-label integration:  
[![Contact me on GitHub](https://img.shields.io/badge/Contact-GitHub-blue?style=for-the-badge&logo=github)](https://github.com/ajahansh)

*Note: For-profit use without attribution is strictly prohibited under our current terms.*
