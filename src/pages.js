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
        title: 'Mortgage calculator for Belgium: payment and costs | MortaMe',
        description: 'Calculate your monthly payment, registration duties, notary costs and break-even selling price in Flanders, Brussels and Wallonia. Independent of banks.',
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
        description: 'Actualités pour les acheteurs d’un logement en Belgique, et les règles que MortaMe vérifie chaque semaine : droits d’enregistrement en Flandre, à Bruxelles et en Wallonie, remboursement anticipé.',
    },
    {
        id: 'calculator',
        lang: 'nl',
        path: '/be/nl/',
        view: 'calculator',
        title: 'Hypotheek berekenen in België: maandlast en kosten | MortaMe',
        description: 'Bereken je maandlast, registratierechten, notariskosten en de prijs waarvoor je zonder verlies verkoopt. Voor Vlaanderen, Brussel en Wallonië. Onafhankelijk van banken.',
    },
    {
        id: 'calculator',
        lang: 'fr',
        path: '/be/fr/',
        view: 'calculator',
        title: 'Simulation de crédit hypothécaire en Belgique | MortaMe',
        description: 'Calculez votre mensualité, les droits d’enregistrement, les frais de notaire et le prix de revente sans perte. Bruxelles, Wallonie et Flandre. Indépendant des banques.',
    },
    {
        id: 'duties',
        lang: 'en',
        path: '/be/en/registration-duties/',
        view: 'guide',
        title: 'Registration duties in Belgium 2027: rates per region | MortaMe',
        description: 'Flanders goes from 2% to 3% on 1 January 2027. See what you pay in Flanders, Brussels and Wallonia, and the conditions for your only own home.',
    },
    {
        id: 'duties',
        lang: 'nl',
        path: '/be/nl/registratierechten/',
        view: 'guide',
        title: 'Registratierechten 2027: tarieven per gewest | MortaMe',
        description: 'Vlaanderen gaat op 1 januari 2027 van 2% naar 3%. Bekijk wat je betaalt in Vlaanderen, Brussel en Wallonië, en de voorwaarden voor je enige eigen woning.',
    },
    {
        id: 'duties',
        lang: 'fr',
        path: '/be/fr/droits-enregistrement/',
        view: 'guide',
        title: 'Droits d’enregistrement 2027 : taux par région | MortaMe',
        description: 'Combien payez-vous à Bruxelles, en Wallonie et en Flandre en 2027 ? Les taux, des exemples chiffrés et les conditions pour votre habitation propre et unique.',
    },
    {
        id: 'costs',
        lang: 'en',
        path: '/be/en/buying-costs/',
        view: 'guide',
        title: 'Costs of buying a home in Belgium: notary and taxes | MortaMe',
        description: 'Registration duties, purchase deed, mortgage deed and bank fees for a home in Belgium, with a worked example for Flanders, Brussels and Wallonia.',
    },
    {
        id: 'costs',
        lang: 'nl',
        path: '/be/nl/aankoopkosten/',
        view: 'guide',
        title: 'Kosten bij de aankoop van een woning: notaris en belastingen | MortaMe',
        description: 'Registratierechten, aankoopakte, kredietakte en dossierkosten, met een uitgewerkt voorbeeld voor Vlaanderen, Brussel en Wallonië.',
    },
    {
        id: 'costs',
        lang: 'fr',
        path: '/be/fr/frais-achat/',
        view: 'guide',
        title: 'Frais d’achat d’un logement : notaire et taxes | MortaMe',
        description: 'Droits d’enregistrement, acte d’achat, acte de crédit et frais de dossier, avec un exemple chiffré pour Bruxelles, la Wallonie et la Flandre.',
    },
    {
        id: 'selling',
        lang: 'en',
        path: '/be/en/selling-early/',
        view: 'guide',
        title: 'Selling your home early: the price you need | MortaMe',
        description: 'What must your home sell for after 1, 2, 5 or 10 years? The buying costs, interest and early repayment fee, year by year.',
    },
    {
        id: 'selling',
        lang: 'nl',
        path: '/be/nl/woning-verkopen/',
        view: 'guide',
        title: 'Je woning snel weer verkopen: welke prijs? | MortaMe',
        description: 'Voor hoeveel moet je je woning verkopen na 1, 2, 5 of 10 jaar? Aankoopkosten, intresten en wederbeleggingsvergoeding, jaar per jaar.',
    },
    {
        id: 'selling',
        lang: 'fr',
        path: '/be/fr/revendre-logement/',
        view: 'guide',
        title: 'Revendre son logement rapidement : à quel prix ? | MortaMe',
        description: 'À quel prix revendre après 1, 2, 5 ou 10 ans ? Frais d’achat, intérêts et indemnité de remploi, année par année.',
    },
]

const withSlash = (path) => (path.endsWith('/') ? path : `${path}/`)

export const findPage = (path) => pages.find((p) => p.path === withSlash(path) || p.alsoAt?.includes(withSlash(path)))

export const translations = (page) => pages.filter((p) => p.id === page.id)

/** The page with this id in the wanted language, or in English when it is not translated yet. */
export const pageFor = (id, lang) => pages.find((p) => p.id === id && p.lang === lang) ?? pages.find((p) => p.id === id && p.lang === 'en')
