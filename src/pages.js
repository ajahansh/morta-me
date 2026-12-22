// Every page of the site. The build writes one HTML file per entry, plus the sitemap and the language links.
// Pages with the same `id` are translations of each other.
export const SITE = 'https://morta.me'

export const pages = [
    {
        id: 'calculator',
        lang: 'en',
        path: '/be/en/',
        alsoAt: ['/'], // Same page, with /be/en/ as the address for search engines.
        view: 'calculator',
        title: 'MortaMe | The Most Transparent Mortgage Simulator',
        description: 'Calculate your total mortgage costs, notary fees, and break-even resale price with 100% transparency. Built for house hunters in Belgium.',
    },
    {
        id: 'news',
        lang: 'en',
        path: '/be/en/news/',
        view: 'news',
        title: 'Belgian mortgage news and rule changes | MortaMe',
        description: 'Recent news for home buyers in Belgium, and the official rules MortaMe checks every week: registration duties in Flanders, Brussels and Wallonia, and early repayment.',
    },
    {
        id: 'news',
        lang: 'nl',
        path: '/be/nl/nieuws/',
        view: 'news',
        title: 'Nieuws over woonkredieten en registratierechten in België | MortaMe',
        description: 'Recent nieuws voor wie een woning koopt in België, en de regels die MortaMe elke week controleert: registratierechten in Vlaanderen, Brussel en Wallonië, en vervroegde terugbetaling.',
    },
    {
        id: 'news',
        lang: 'fr',
        path: '/be/fr/actualites/',
        view: 'news',
        title: 'Actualités du crédit hypothécaire et des droits d’enregistrement | MortaMe',
        description: 'Actualités pour les acheteurs d’un logement en Belgique, et les règles que MortaMe vérifie chaque semaine : droits d’enregistrement en Flandre, à Bruxelles et en Wallonie, remboursement anticipé.',
    },
]

const withSlash = (path) => (path.endsWith('/') ? path : `${path}/`)

export const findPage = (path) => pages.find((p) => p.path === withSlash(path) || p.alsoAt?.includes(withSlash(path)))

export const translations = (page) => pages.filter((p) => p.id === page.id)

/** The page with this id in the wanted language, or in English when it is not translated yet. */
export const pageFor = (id, lang) => pages.find((p) => p.id === id && p.lang === lang) ?? pages.find((p) => p.id === id && p.lang === 'en')
