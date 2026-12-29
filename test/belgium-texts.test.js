import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { guides } from '../src/countries/be/guides.js'
import { BE_RULES } from '../src/countries/be/rules.js'
import { euro, euroCents, percent } from '../src/format.js'
import { LANGS } from '../src/languages.js'
import { findPage, pages } from '../src/pages.js'

test('amounts are written the way of each language', () => {
    assert.equal(euroCents(1436.03, 'en'), '€1.436,03')
    assert.equal(euroCents(1436.03, 'nl'), '€1.436,03')
    assert.equal(euroCents(1436.03, 'fr'), '1\u00a0436,03\u00a0€')
    assert.equal(euroCents(1436.03, 'de'), '1.436,03\u00a0€')
    assert.equal(euro(300000, 'fr'), '300\u00a0000\u00a0€')
    assert.equal(percent(0.125, 'nl'), '12,5%')
    assert.equal(percent(0.125, 'de'), '12,5\u00a0%')
    assert.equal(percent(0.0257, 'en'), '2.57%')
})

test('the addresses that search engines know still exist', () => {
    for (const path of [
        '/', '/be/en/', '/be/nl/', '/be/fr/', '/be/en/news/', '/be/nl/nieuws/', '/be/fr/actualites/',
        '/be/en/registration-duties/', '/be/nl/registratierechten/', '/be/fr/droits-enregistrement/',
        '/be/en/buying-costs/', '/be/nl/aankoopkosten/', '/be/fr/frais-achat/',
        '/be/en/selling-early/', '/be/nl/woning-verkopen/', '/be/fr/revendre-logement/',
        '/be/en/contact/', '/be/nl/contact/', '/be/fr/contact/',
    ]) assert.ok(findPage(path), path)
    assert.equal(pages.filter((p) => p.country === 'be').length, 24)
})

test('the guide on duties names every current rate, and its table matches the known amounts', () => {
    for (const lang of LANGS) {
        const text = JSON.stringify(guides.duties[lang]()).replace(/[\u00a0 ]%/g, '%')
        for (const { versions } of Object.values(BE_RULES.registration)) {
            const rate = percent(versions.at(-1).rate, lang).replace('\u00a0', '')
            assert.ok(text.includes(rate), `${lang}: ${rate}`)
        }
    }
    const [first, second, , , last] = guides.duties.en().sections[0].table.rows
    // 200,000 is a modest home in Flanders: 1,867 less.
    assert.deepEqual(first, ['€200.000', '€2.133', '€4.133', '€0', '€6.000'])
    assert.deepEqual(second, ['€300.000', '€6.000', '€9.000', '€12.500', '€9.000'])
    assert.deepEqual(last, ['€700.000', '€14.000', '€21.000', '€87.500', '€21.000'])
})

test('every tax option of the calculator has a name', async () => {
    const { default: texts } = await import('../src/countries/be/texts.js')
    const options = [...readFileSync(new URL('../src/countries/be/costs.js', import.meta.url), 'utf8').matchAll(/id: '(be_\w+)'/g)].map((m) => m[1])
    assert.equal(options.length, 7)
    for (const lang of LANGS) assert.deepEqual(Object.keys(texts[lang].taxes), options)
})
