import test from 'node:test'
import assert from 'node:assert/strict'
import { codexFacts, diffFacts, isRelevant, mergeNews, pageFacts, parseNotary, parseRss, toDay } from '../scripts/lib.mjs'

test('dates are read in every feed language', () => {
    assert.equal(toDay('Thu, 17 Dec 2026 14:53:00 +0100'), '2026-12-17')
    assert.equal(toDay('do, 05 mrt 2026 14:53:00 +0100'), '2026-03-05')
    assert.equal(toDay('jeu, 6 aoû 2026 14:53:00 +0100'), '2026-08-06')
    assert.equal(toDay('mer, 03 juin 2026 11:00:00 +0100'), '2026-06-03')
    assert.equal(toDay('ven, 03 juil 2026 11:00:00 +0100'), '2026-07-03')
    assert.equal(toDay('2026-12-21T09:02:14+01:00'), '2026-12-21')
    assert.equal(toDay('5. Mär 2026'.replace('.', '')), '2026-03-05')
    assert.equal(toDay('soon'), null)
})

test('news items are cleaned, and links to another site or scheme are dropped', () => {
    const item = (link) => `<item><title>Rates &amp;amp; <b>loans</b></title><link>${link}</link><pubDate>2026-12-01</pubDate></item>`
    const xml = item('http://www.fsma.be/en/a') + item('https://evil.example/a') + item('javascript:alert(1)')
    assert.deepEqual(parseRss(xml, 'https://www.fsma.be/en/rss.xml'), [
        { title: 'Rates & loans', url: 'https://www.fsma.be/en/a', date: '2026-12-01' },
    ].map((i) => ({ ...i, title: 'Rates &amp; loans' })))
    const html = '<h2 class="node__title"> <a href="/nieuws/x" rel="bookmark">Huis kopen </a> </h2>\n<time class="node__date" datetime="2026-12-02">'
    assert.deepEqual(parseNotary(html, 'https://www.notaris.be/nieuws'), [{ title: 'Huis kopen', url: 'https://www.notaris.be/nieuws/x', date: '2026-12-02' }])
})

test('only headlines for home buyers are kept', () => {
    assert.ok(isRelevant('Registratierechten stijgen in 2027', 'nl'))
    assert.ok(isRelevant('Droit d’enregistrement à 3% en Wallonie', 'fr'))
    assert.ok(isRelevant('2025: an excellent year for mortgage lending', 'en'))
    assert.ok(isRelevant('Reform der Registrierungsgebühren bestätigt', 'de'))
    assert.ok(!isRelevant('Je testament opstellen met AI?', 'nl'))
    assert.ok(!isRelevant('Payment fraud rises by 35%', 'en'))
})

test('news is sorted, without duplicates, and limited to one year', () => {
    const n = (url, date) => ({ url, date, title: url })
    const list = mergeNews([n('a', '2026-01-10'), n('b', '2025-01-01')], [n('c', '2026-12-01'), n('a', '2026-01-10'), n('d', '2027-05-01')], '2026-12-22')
    assert.deepEqual(list.map((i) => i.url), ['c', 'a'])
})

test('a page is reduced to its rates, amounts and durations', () => {
    const page = (rate) => `<nav>5%</nav><main><h1>Duty</h1><p>The rate is <b>${rate} %</b>. More soon.</p><p>Maximaal drie maanden intrest.</p><script>9%</script></main>`
    assert.deepEqual(pageFacts(page(2)), ['Maximaal drie maanden intrest.', 'The rate is 2 %.'])
    assert.deepEqual(diffFacts(pageFacts(page(2)), pageFacts(page(3)), { kind: 'page', today: '2026-12-22' }), { added: ['The rate is 3 %.'], removed: ['The rate is 2 %.'] })
    assert.deepEqual(pageFacts('<html>Access denied, error 15 %</html>'), [])
})

test('a law is reported when a future version appears, and stays quiet when the old one expires', () => {
    const old = { StartDatum: '2026-01-01T00:00:00', EindDatum: null, Tekst: '<p>2 %</p>' }
    const ended = { ...old, EindDatum: '2026-12-31T00:00:00' }
    const next = { StartDatum: '2027-01-01T00:00:00', EindDatum: null, Tekst: '<p>3 %</p>' }
    const before = codexFacts([old], '2026-12-01'), announced = codexFacts([ended, next], '2026-12-22'), after = codexFacts([ended, next], '2027-01-04')
    assert.ok(diffFacts(before, announced, { kind: 'codex', today: '2026-12-22' }).added.includes('2027-01-01 → …: 3 %'))
    assert.deepEqual(diffFacts(announced, after, { kind: 'codex', today: '2027-01-04' }), { added: [], removed: [] })
})
