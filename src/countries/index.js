// Every country of the site. docs/adding-a-country.md explains how to add one.
//
// live: false   The country is built only with VITE_PREVIEW=1. Visitors see its name with "coming soon".
// pages         Addresses, titles and descriptions. Leave it out while there is nothing to preview.
// load          The rules, texts, guides and news, fetched only by the pages of that country.
import be from './be/pages.js'
import de from './de/pages.js'
import fr from './fr/pages.js'
import lu from './lu/pages.js'
import nl from './nl/pages.js'

const PREVIEW = import.meta.env?.VITE_PREVIEW === '1'

export const countries = [
    {
        id: 'be',
        live: true,
        names: { nl: 'België', fr: 'Belgique', en: 'Belgium', de: 'Belgien' },
        flag: 'linear-gradient(90deg, #111 33.3%, #fdda24 33.3% 66.6%, #ef3340 66.6%)',
        pages: be,
        load: () => import('./be/index.js'),
    },
    {
        id: 'lu',
        live: true,
        names: { nl: 'Luxemburg', fr: 'Luxembourg', en: 'Luxembourg', de: 'Luxemburg' },
        flag: 'linear-gradient(#ef3340 33.3%, #fff 33.3% 66.6%, #00a3e0 66.6%)',
        pages: lu,
        load: () => import('./lu/index.js'),
    },
    {
        id: 'nl',
        live: true,
        names: { nl: 'Nederland', fr: 'Pays-Bas', en: 'Netherlands', de: 'Niederlande' },
        flag: 'linear-gradient(#ae1c28 33.3%, #fff 33.3% 66.6%, #21468b 66.6%)',
        pages: nl,
        load: () => import('./nl/index.js'),
    },
    {
        id: 'fr',
        live: true,
        names: { nl: 'Frankrijk', fr: 'France', en: 'France', de: 'Frankreich' },
        flag: 'linear-gradient(90deg, #002654 33.3%, #fff 33.3% 66.6%, #ed2939 66.6%)',
        pages: fr,
        load: () => import('./fr/index.js'),
    },
    {
        id: 'de',
        live: true,
        names: { nl: 'Duitsland', fr: 'Allemagne', en: 'Germany', de: 'Deutschland' },
        flag: 'linear-gradient(#111 33.3%, #d00 33.3% 66.6%, #ffce00 66.6%)',
        pages: de,
        load: () => import('./de/index.js'),
    },
]

/** The countries that this build publishes. */
export const openCountries = countries.filter((c) => c.pages && (c.live || PREVIEW))
