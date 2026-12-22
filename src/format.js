// Amounts, percentages and dates as people in Belgium write them in each language.
const LOCALES = { en: 'de-BE', nl: 'nl-BE', fr: 'fr-BE' }

// One kind of non-breaking space, so the built page and every browser give the same text.
const number = (value, lang, digits) => value
    .toLocaleString(LOCALES[lang], { minimumFractionDigits: digits, maximumFractionDigits: digits })
    .replace(/[\u202f\u00a0 ]/g, '\u00a0')

const withSign = (text, lang) => (lang === 'fr' ? `${text}\u00a0€` : `€${text}`)

export const euro = (value, lang) => withSign(number(Math.round(value), lang, 0), lang)
export const euroCents = (value, lang) => withSign(number(value, lang, 2), lang)

export function percent(rate, lang) {
    const text = String(Math.round(rate * 1e5) / 1e3)
    if (lang === 'en') return `${text}%`
    return text.replace('.', ',') + (lang === 'fr' ? '\u00a0%' : '%')
}
