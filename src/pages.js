// Every page of the site, put together from the countries. The build writes one HTML file per entry,
// plus the sitemap and the language links. An address is /<country>/<language>/<slug>/.
// Pages with the same country and `id` are translations of each other.
import { openCountries } from './countries/index.js'
import { LANGS } from './languages.js'

export const SITE = 'https://morta.me'

export const pagesOf = (country) => country.pages.flatMap(({ id, view, ...byLang }) => LANGS.map((lang) => {
    const { slug, title, description } = byLang[lang]
    return { id, view, country: country.id, lang, path: `/${country.id}/${lang}/${slug && `${slug}/`}`, title, description }
}))

const countryPages = openCountries.flatMap(pagesOf)

// With one country, morta.me shows its calculator. With more, it lets the visitor choose a country.
if (openCountries.length === 1) countryPages.find((p) => p.id === 'calculator' && p.lang === 'en').alsoAt = ['/']
const home = {
    id: 'home',
    view: 'home',
    country: null,
    lang: 'en',
    path: '/',
    title: 'Mortgage calculators for Europe, independent of banks | MortaMe',
    description: 'Choose your country and your language. Calculate your monthly payment, taxes and notary costs, without a bank or broker behind the numbers.',
}
export const pages = openCountries.length === 1 ? countryPages : [home, ...countryPages]

const withSlash = (path) => (path.endsWith('/') ? path : `${path}/`)

export const findPage = (path) => pages.find((p) => p.path === withSlash(path) || p.alsoAt?.includes(withSlash(path)))

/** The same page in every language. The country stays the same. */
export const translations = (page) => pages.filter((p) => p.id === page.id && p.country === page.country)

/** Another page about the same country, in the same language. */
export const pageFor = (page, id) => pages.find((p) => p.id === id && p.country === page.country && p.lang === page.lang)

/** The same page about another country, or its calculator when that country has no such page. The language stays the same. */
export const inCountry = (page, country) => {
    const find = (id) => pages.find((p) => p.id === id && p.country === country && p.lang === page.lang)
    return find(page.id) ?? find('calculator')
}
