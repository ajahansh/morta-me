// Pure helpers for the weekly check. No network and no file access, so they are easy to test.

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', euro: '€', rsquo: '’', lsquo: '‘', eacute: 'é', egrave: 'è', shy: '', zwj: '', zwnj: '' }

export const decode = (s) => s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)

const clean = (s) => decode(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

const MONTHS = [
    ['jan'], ['feb', 'fév', 'fev'], ['mar', 'mrt', 'maa', 'mär', 'mrz'], ['apr', 'avr'], ['may', 'mei', 'mai'], ['jun', 'juin'],
    ['jul', 'juil'], ['aug', 'aoû', 'aou'], ['sep'], ['oct', 'okt'], ['nov'], ['dec', 'déc'],
]

/** Feeds write dates as ISO, or as "do, 17 dec 2026" in their own language. Returns YYYY-MM-DD or null. */
export function toDay(value) {
    const iso = value.match(/\d{4}-\d{2}-\d{2}/)
    if (iso) return iso[0]
    const m = value.toLowerCase().match(/(\d{1,2})\s+(\p{L}+)\.?\s+(\d{4})/u)
    if (!m) return null
    const month = MONTHS.findIndex((names) => names.some((n) => m[2].startsWith(n)))
    return month < 0 ? null : `${m[3]}-${String(month + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`
}

/** Only https links on the source's own domain are kept. */
function safeLink(href, base) {
    try {
        const url = new URL(decode(href).trim(), base)
        if (url.protocol === 'http:') url.protocol = 'https:'
        return url.protocol === 'https:' && url.host === new URL(base).host ? url.href : null
    } catch {
        return null
    }
}

const complete = (item) => item.title && item.url && item.date

export function parseRss(xml, base) {
    return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
        const tag = (name) => item.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1] ?? ''
        return { title: clean(tag('title')), url: safeLink(tag('link'), base), date: toDay(tag('pubDate')) }
    }).filter(complete)
}

export function parseNotary(html, base) {
    const found = html.matchAll(/<h[23] class="node__title">\s*<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>\s*<\/h[23]>\s*<time[^>]*datetime="([^"]+)"/g)
    return [...found].map(([, href, title, date]) => ({ title: clean(title), url: safeLink(href, base), date: toDay(date) })).filter(complete)
}

const TOPICS = {
    en: /mortgage|home loan|hous(e|ing)\b|real estate|property (price|market|tax)|registration dut|interest rate|monetary policy|home ?buy/i,
    nl: /hypothe|woonkredi|woonlening|registratie(recht|belasting)|verkooprecht|woning|vastgoed|\bhuis\b|huizen|notariskosten|notarisfactuur|rentetarie|hypotheekrente|monetair|compromis|\bkop(en|er|ers)\b/i,
    de: /hypothe|immobili|baufinanz|bauzins|wohnkredit|wohnungs?(kauf|bau|markt|preis)|haus(kauf|preis)|registrierungsgebühr|grunderwerbsteuer|notarkosten|leitzins|geldpolitik|wohneigentum|eigenheim|baugenehmigung|baukredit|jung kauft alt|vorfälligkeit|maklerprovision/i,
    fr: /hypoth|crédits? (logement|immobilier)|prêts? (logement|immobilier)|droits? d[’']enregistrement|immobili|\blogements?\b|habitation|\bmaisons?\b|frais de notaire|taux d[’']intérêt|politique monétaire|compromis de vente|\bachet(er|eurs?)\b/i,
}

export const isRelevant = (title, lang) => TOPICS[lang].test(title)

/** Adds new items to the stored list, newest first, without duplicates, for one year. */
export function mergeNews(old, fresh, today, max = 40) {
    const oldest = new Date(Date.parse(today) - 365 * 864e5).toISOString().slice(0, 10)
    const byUrl = new Map([...old, ...fresh].map((item) => [item.url, item]))
    return [...byUrl.values()]
        .filter((item) => item.date >= oldest && item.date <= today)
        .sort((a, b) => b.date.localeCompare(a.date) || a.url.localeCompare(b.url))
        .slice(0, max)
}

/**
 * The sentences of a page that hold a rate, an amount or a duration.
 * Comparing only these ignores menus, pictures and layout changes.
 */
export function pageFacts(html) {
    const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? ''
    const text = decode(main
        .replace(/<(script|style|nav|svg|noscript)\b[\s\S]*?<\/\1>/g, ' ')
        .replace(/<\/(p|li|h\d|td|th|tr|div|section|dt|dd)>|<br\s*\/?>/g, '\n')
        .replace(/<[^>]+>/g, ' '))
    const lines = text.split(/\n|(?<=[.!?])\s+(?=\p{Lu})/u).map((l) => l.replace(/\s+/g, ' ').replace(/ (?=[.,)])/g, '').trim())
    const hasNumber = (l) => /\d|\b(een|één|twee|drie|vier|vijf|zes|un|deux|trois|quatre|cinq|six|douze|twaalf|zwei|drei|fünf|zehn)\b/i.test(l)
    return [...new Set(lines.filter((l) => hasNumber(l) && /%|€|\beuros?\b|maand|\bmois\b|\bjaar\b|\bans?\b|prozent|\bjahr|\bmonat/i.test(l)))].sort()
}

/** One line per version of the article that is in force today or starts later. */
export function codexFacts(versions, today) {
    return versions
        .filter((v) => !v.EindDatum || v.EindDatum.slice(0, 10) >= today)
        .map((v) => `${v.StartDatum.slice(0, 10)} → ${v.EindDatum?.slice(0, 10) ?? '…'}: ${clean(v.Tekst)}`)
        .sort()
}

/** What changed. A Codex version that simply expired is not a change: the next one was already reported. */
export function diffFacts(before, after, { kind, today }) {
    const expired = (line) => kind === 'codex' && (line.match(/→ (\d{4}-\d{2}-\d{2})/)?.[1] ?? '9999') < today
    return {
        added: after.filter((l) => !before.includes(l)),
        removed: before.filter((l) => !after.includes(l) && !expired(l)),
    }
}

export const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5)
