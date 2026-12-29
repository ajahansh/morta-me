# 🏠 Morta.me
**The Most Transparent Mortgage Simulator for the European Market.**

**Live Application:** [https://morta.me](https://morta.me)

Morta.me is a high-performance, single-page application (SPA) built with **Vue 3, Vite, and Tailwind CSS**. It empowers homebuyers to simulate complex mortgage scenarios—including variable rates and early repayments—entirely on the client side for maximum privacy and speed.

## 🇪🇺 Built for Europe (for now)
Unlike generic calculators, Morta.me is built to handle the specificities of European mortgage markets.
- **Belgian Compliance:** Built-in logic for the **3-month interest penalty** (wederbeleggingsvergoeding) capped by law.
- **Regional Taxes:** Flanders (2%, or 3% for sales agreements from 1 January 2027), Wallonia (3%) and Brussels (first €200,000 exempt), plus the standard rates. All rates, sources and start dates are in `src/countries/be/rules.js`.
- **Luxembourg:** 7% purchase tax less the €45,000 credit per buyer (Bëllegen Akt), and the legal notary fee table. Rates, sources and start dates are in `src/countries/lu/rules.js`.
- **Netherlands:** transfer tax with the exemption for buyers under 35, the legal loan limit by income, National Mortgage Guarantee and the income tax relief on interest. Rates, sources and start dates are in `src/countries/nl/rules.js`. Dutch notaries set their own prices, so those are marked as estimates.
- **France:** transfer tax by department, the legal notary fee table, guarantee or mortgage, loan insurance, the 35% debt limit, the legal maximum rate and the tax on a profit. Existing homes only. Rates, sources and start dates are in `src/countries/fr/rules.js`.
- **Germany:** transfer tax of the 16 states, the legal fee table for notary and land registry, and the debt that is left when the fixed rate ends. Rates, sources and start dates are in `src/countries/de/rules.js`.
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

## 🌍 Countries and languages

Country and language are separate choices. Belgium, Luxembourg, the Netherlands, France and Germany are live in Dutch, French, English and German. [Adding a country](docs/adding-a-country.md) explains the structure.

* `src/countries/<country>/` holds the rules, inputs, texts, guides and page list of one country.
* `src/i18n.js`, `src/site-texts.js` and `src/contact.js` hold the texts that all countries share.
* `npm run build` writes each page as finished HTML in `dist/`, with the sitemap, the language links and a 404 page.
* Rates and conditions in the sentences of a guide are written by hand. Check them when you change a rule.

## ✉️ Contact form

`src/pages/ContactPage.vue` sends the form to `worker/index.js`, which emails it with Cloudflare Email Service. This is free, because it only sends to a verified address. Cloudflare needs:

* `morta.me` as a sending domain, and the owner's address as a verified destination address.
* That address in the runtime secret `CONTACT_TO` of the `morta-me` Worker. Never write it in this repository.

Spam protection: a hidden field, a check that the form was sent from this site, and at most 3 messages a minute per visitor.

## 🔎 Weekly news and rule check

Every Monday, `.github/workflows/weekly-check.yml` runs `scripts/weekly-check.mjs`. It uses no paid service and no AI.

- **News:** it keeps headlines about buying a home from the sources in `data/<country>/sources.json`, and publishes them as links.
- **Rules:** it compares the text of official pages with the last version read (`data/<country>/rule-texts.json`). When a text changes, it opens a GitHub issue with the old and new text. The site shows "We are reviewing it" until that issue is closed.
- **It never changes a rate.** After a person confirms a change in the official text, update `src/countries/<country>/rules.js`, add a line to `data/<country>/announcements.json`, and close the issue.
- **Reminders:** `sources.json` can hold a date on which a known change needs work. An issue opens on that date.
- If a source cannot be read for 21 days, it opens an issue too.

Run it by hand with `npm run check -- --dry-run`, which saves nothing.

## ☁️ Hosting on Cloudflare

The site is only static files (`wrangler.jsonc`), so it needs no server.

- The `morta-me` Worker is connected to this repository. Every push to `main` runs `npm run build` and `npx wrangler deploy` at Cloudflare, also when the weekly check saves new data. The build log is in the Cloudflare dashboard, under Workers & Pages.
- `morta.me` is a custom domain of that Worker. A redirect rule sends `www.morta.me` to `morta.me`.
- DNS, HTTPS and DNSSEC are managed in Cloudflare. The domain is registered at Namecheap, which holds only the nameservers and the DS record. Remove the DS record there, and wait an hour, before you ever move the nameservers again.

## 🤝 Contributing

Contributions are welcome! Whether it's adding support for another country or improving the UI, please feel free to open a Pull Request.

## ⚖️ License & Adoption

MortaMe is currently transitioning to a **Dual-License Model** to ensure the project remains sustainable while staying free for the public.

* **For Individuals & Non-Profits:** **Free Forever**. Use it for your own house hunting, research, or education. If the tool helped you, [donations](https://morta.me) are encouraged to keep the servers running. 
* **For Banks & Financial Institutions:** 
    * **Standard:** Free to use "as-is" with original MortaMe branding.
    * **Partner Tier (White-Label):** Requires a commercial commitment to remove MortaMe branding or add custom corporate logos.

**Are you a bank or financial institution?** Please reach out via GitHub to discuss commercial licensing or white-label integration:  
[![Contact me on GitHub](https://img.shields.io/badge/Contact-GitHub-blue?style=for-the-badge&logo=github)](https://github.com/ajahansh)

*Note: For-profit use without attribution is strictly prohibited under our current terms.*
