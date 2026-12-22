import news from '../data/news.json'
import announcements from '../data/announcements.json'
import sources from '../data/sources.json'
import checks from '../data/checks.json'

// Written out by hand so that the built page and the browser always give the same text.
export const formatDay = (iso) => iso.split('-').reverse().join('/')

export const headlines = (lang) => news.items[lang]

export const ruleChanges = (lang) => [...announcements]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((a) => ({ ...a, title: a.title[lang] }))

export const rules = (lang) => sources.rules.map((rule) => ({
    ...rule,
    label: rule.label[lang],
    checked: checks.rules[rule.id]?.lastOk,
    review: checks.rules[rule.id]?.review ?? false,
}))

export const texts = {
    en: {
        calculator: 'Calculator',
        heading: 'News for home buyers in Belgium',
        changes: 'Rule changes',
        from: 'From',
        headlines: 'Recent headlines',
        none: 'No recent headlines.',
        all: 'All news and checked rules',
        rules: 'Rules we check every week',
        rulesIntro: 'A script compares these pages with the last version we read. When a text changes, a person checks it before the calculator is updated.',
        checked: 'Last checked',
        review: 'The text changed. We are reviewing it.',
        unofficial: 'Not an official source',
        wrong: 'Does something look wrong?',
        tell: 'Tell us on GitHub',
    },
    nl: {
        calculator: 'Rekenmodule',
        heading: 'Nieuws voor wie een woning koopt in België',
        changes: 'Gewijzigde regels',
        from: 'Vanaf',
        headlines: 'Recente berichten',
        none: 'Geen recente berichten.',
        all: 'Al het nieuws en de gecontroleerde regels',
        rules: 'Regels die we elke week controleren',
        rulesIntro: 'Een script vergelijkt deze pagina’s met de laatste versie die we gelezen hebben. Als een tekst wijzigt, kijkt een persoon die na voor we de rekenmodule aanpassen.',
        checked: 'Laatst gecontroleerd',
        review: 'De tekst is gewijzigd. We kijken dit na.',
        unofficial: 'Geen officiële bron',
        wrong: 'Klopt er iets niet?',
        tell: 'Meld het op GitHub',
    },
    fr: {
        calculator: 'Calculateur',
        heading: 'Actualités pour les acheteurs d’un logement en Belgique',
        changes: 'Règles modifiées',
        from: 'À partir du',
        headlines: 'Titres récents',
        none: 'Aucun titre récent.',
        all: 'Toutes les actualités et les règles vérifiées',
        rules: 'Les règles que nous vérifions chaque semaine',
        rulesIntro: 'Un script compare ces pages avec la dernière version que nous avons lue. Si un texte change, une personne le vérifie avant la mise à jour du calculateur.',
        checked: 'Dernière vérification',
        review: 'Le texte a changé. Nous le vérifions.',
        unofficial: 'Source non officielle',
        wrong: 'Une erreur ?',
        tell: 'Signalez-la sur GitHub',
    },
}
