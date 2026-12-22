// Runs after the two Vite builds: writes one finished HTML file per page, a 404 page and the sitemap into dist/.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { SITE, pages, render, translations } from '../.ssr/entry-server.js'

const dist = new URL('../dist/', import.meta.url)
const template = await readFile(new URL('index.html', dist), 'utf8')
const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

function fill(lang, head, app) {
    const parts = { '<html lang="en">': `<html lang="${lang}">`, '<!--head-->': head, '<!--app-->': app }
    return Object.entries(parts).reduce((html, [mark, value]) => {
        if (html.split(mark).length !== 2) throw new Error(`index.html must contain ${mark} exactly once`)
        return html.replace(mark, () => value)
    }, template)
}

function head(page) {
    const title = escape(page.title), description = escape(page.description), url = SITE + page.path
    const alternates = translations(page)
    return [
        `<title>${title}</title>`,
        `<meta name="description" content="${description}">`,
        `<link rel="canonical" href="${url}">`,
        ...(alternates.length > 1 ? alternates.map((p) => `<link rel="alternate" hreflang="${p.lang}-BE" href="${SITE}${p.path}">`) : []),
        '<meta property="og:type" content="website">',
        `<meta property="og:url" content="${url}">`,
        `<meta property="og:title" content="${title}">`,
        `<meta property="og:description" content="${description}">`,
        `<meta property="og:image" content="${SITE}/og-preview.jpg">`,
        '<meta name="twitter:card" content="summary_large_image">',
    ].join('\n    ')
}

async function write(path, content) {
    const file = new URL(path, dist)
    await mkdir(new URL('.', file), { recursive: true })
    await writeFile(file, content)
    console.log(`dist/${path}`)
}

for (const page of pages) {
    const html = fill(page.lang, head(page), await render(page.path))
    for (const path of [page.path, ...(page.alsoAt ?? [])]) await write(`${path.slice(1)}index.html`, html)
}
await write('404.html', fill('en', '<title>Page not found | MortaMe</title>\n    <meta name="robots" content="noindex">', await render('/404')))
await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${SITE}${p.path}</loc></url>`).join('\n')}
</urlset>
`)
await rm(new URL('../.ssr/', import.meta.url), { recursive: true })
