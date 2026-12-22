import test from 'node:test'
import assert from 'node:assert/strict'
import { messages } from '../src/i18n.js'
import { guideTexts, guides } from '../src/guides.js'
import { pages } from '../src/pages.js'
import { BE_RULES } from '../src/logic/belgium.js'
import { euro, euroCents, percent } from '../src/format.js'
import { Engines } from '../src/logic/engines.js'

const LANGS = ['en', 'nl', 'fr']
const shape = (v) => (typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, shape(v[k])])) : typeof v)

test('every calculator text exists in every language', () => {
    for (const lang of LANGS) {
        assert.deepEqual(shape(messages[lang]), shape(messages.en), lang)
        assert.deepEqual(shape(guideTexts[lang]), shape(guideTexts.en), lang)
        assert.deepEqual(Object.keys(messages[lang].taxes), Engines.BE.defaultTaxes.map((t) => t.id))
    }
})

test('every page exists in every language, with its own address, title and description', () => {
    for (const id of new Set(pages.map((p) => p.id))) assert.deepEqual(pages.filter((p) => p.id === id).map((p) => p.lang).sort(), [...LANGS].sort(), id)
    for (const key of ['path', 'title', 'description']) assert.equal(new Set(pages.map((p) => p[key])).size, pages.length, key)
})

test('amounts are written the Belgian way', () => {
    assert.equal(euroCents(1436.03, 'en'), '€1.436,03')
    assert.equal(euroCents(1436.03, 'nl'), '€1.436,03')
    assert.equal(euroCents(1436.03, 'fr'), '1\u00a0436,03\u00a0€')
    assert.equal(euro(300000, 'fr'), '300\u00a0000\u00a0€')
    assert.equal(percent(0.125, 'nl'), '12,5%')
    assert.equal(percent(0.0257, 'en'), '2.57%')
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
