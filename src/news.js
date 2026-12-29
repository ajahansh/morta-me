// The news and the checked rules of one country, in the language of the page. `news` comes from the country's index.js.

// Written out by hand so that the built page and the browser always give the same text.
export const formatDay = (iso) => iso.split('-').reverse().join('/')

/** Headlines keep their own language. When a country has none in the visitor's language, all others are shown, each with its language. */
export function headlines(news, lang, max) {
    if (news.items[lang]?.length) return news.items[lang].slice(0, max)
    return Object.entries(news.items)
        .flatMap(([other, items]) => items.map((item) => ({ ...item, lang: other })))
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, max)
}

export const ruleChanges = (news, lang) => [...news.announcements]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((a) => ({ ...a, title: a.title[lang] }))

export const rules = (news, lang) => news.rules.map((rule) => ({
    ...rule,
    label: rule.label[lang],
    checked: news.checks.rules[rule.id]?.lastOk,
    review: news.checks.rules[rule.id]?.review ?? false,
}))
