// What every country must have. A new country is checked as soon as it has `pages` in src/countries/index.js, also before it is live.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { countries } from '../src/countries/index.js'
import { messages } from '../src/i18n.js'
import { LANGS } from '../src/languages.js'
import { headlines } from '../src/news.js'
import { findPage, inCountry, pageFor, pagesOf, translations } from '../src/pages.js'
import { guideTexts, siteTexts } from '../src/site-texts.js'

const shape = (v) => (typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, shape(v[k])])) : typeof v)
const sameInEveryLanguage = (texts, name) => {
    assert.deepEqual(Object.keys(texts).sort(), [...LANGS].sort(), name)
    for (const lang of LANGS) assert.deepEqual(shape(texts[lang]), shape(texts.en), `${name}: ${lang}`)
}
const strings = (v) => (typeof v === 'string' ? [v] : typeof v === 'object' ? Object.values(v).flatMap(strings) : [])

test('the shared texts exist in every language', () => {
    sameInEveryLanguage(messages, 'calculator')
    sameInEveryLanguage(siteTexts, 'site')
    sameInEveryLanguage(guideTexts, 'guides')
    for (const { id, names } of countries) assert.deepEqual(Object.keys(names).sort(), [...LANGS].sort(), id)
})

for (const country of countries.filter((c) => c.pages)) {
    const read = async (name) => import(`../src/countries/${country.id}/${name}.js`)
    const data = (name) => JSON.parse(readFileSync(new URL(`../data/${country.id}/${name}.json`, import.meta.url)))

    test(`${country.id}: every text exists in every language`, async () => {
        const { default: texts } = await read('texts')
        sameInEveryLanguage(texts, 'texts')
        for (const key of ['heading', 'newsHeading']) assert.ok(texts.en[key], key)
        for (const lang of LANGS.filter((l) => l !== 'en')) for (const key of ['heading', 'newsHeading']) assert.notEqual(texts[lang][key], texts.en[key], `${lang}: ${key}`)
    })

    test(`${country.id}: every page has its own address, title and description in every language`, () => {
        const pages = pagesOf(country)
        for (const id of ['calculator', 'news', 'contact']) assert.ok(pages.some((p) => p.id === id), id)
        for (const key of ['path', 'title', 'description']) assert.equal(new Set(pages.map((p) => p[key])).size, pages.length, key)
        for (const p of pages) assert.match(p.path, /^\/[a-z]{2}\/[a-z]{2}\/([a-z0-9-]+\/)?$/)
    })

    test(`${country.id}: every guide is complete, and has a page`, async () => {
        const { guides } = await read('guides')
        assert.deepEqual(country.pages.filter((p) => p.view === 'guide').map((p) => p.id).sort(), Object.keys(guides).sort())
        for (const [id, guide] of Object.entries(guides)) {
            const texts = LANGS.map((lang) => guide[lang]())
            for (const text of texts) {
                assert.equal(text.sections.length, texts[0].sections.length, id)
                assert.ok(strings(text).every((s) => !/undefined|NaN|\[object/.test(s)), id)
            }
        }
    })

    test(`${country.id}: rule names and rule changes are written in every language`, () => {
        for (const { id, label } of data('sources').rules) assert.deepEqual(Object.keys(label).sort(), [...LANGS].sort(), id)
        for (const { url, title } of data('announcements')) assert.deepEqual(Object.keys(title).sort(), [...LANGS].sort(), url)
        for (const { id, lang } of data('sources').news) assert.ok(LANGS.includes(lang), id)
    })
}

test('changing the language keeps the country and the page, and the other way round', () => {
    const page = findPage('/be/nl/registratierechten')
    assert.equal(page.path, '/be/nl/registratierechten/')
    assert.deepEqual(translations(page).map((p) => [p.country, p.id, p.lang]), LANGS.map((lang) => ['be', 'duties', lang]))
    assert.equal(inCountry(page, 'be'), page)
    assert.equal(inCountry(page, 'zz'), undefined)
    assert.equal(pageFor(page, 'contact').path, '/be/nl/contact/')
})

test('headlines fall back to the other languages, newest first, with their language', () => {
    const item = (title, date) => ({ title, date })
    const news = { items: { fr: [item('a', '2026-01-01')], en: [item('b', '2026-02-01')], nl: [] } }
    assert.deepEqual(headlines(news, 'fr', 3), [item('a', '2026-01-01')])
    assert.deepEqual(headlines(news, 'nl', 3), [{ ...item('b', '2026-02-01'), lang: 'en' }, { ...item('a', '2026-01-01'), lang: 'fr' }])
    assert.deepEqual(headlines({ items: {} }, 'de', 3), [])
})
