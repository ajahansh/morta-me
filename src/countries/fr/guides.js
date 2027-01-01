// The guides about France. Amounts in the tables and examples come from the calculator's own rules, so they cannot differ from it.
// Rates and conditions in the sentences are written by hand: check them when a rule in rules.js changes.
import {
    ESTIMATES, FR_RULES, earlyRepaymentFee, frenchMonthlyRate, guaranteeCost, maxLoanByIncome, mortgageCost, notaryExtras,
    priceBeforeGainTax, purchaseDeed, registrationFee, transferTax, zeroRateLoan,
} from './rules.js'
import { breakEven, repaymentTable } from '../../mortgage.js'
import { euro, percent } from '../../format.js'

// Rate: the average of all new home loans in November 2026, without insurance, by the Observatoire Crédit Logement/CSA:
// https://www.lobservatoirecreditlogement.fr/
export const EXAMPLE = {
    price: 300000, loan: 240000, rate: 3.66, years: 25, adminFee: ESTIMATES.bankFee.amount,
    sellingCosts: Math.round(300000 * ESTIMATES.agent.share), department: '69', income: 4500,
}

const { price, loan, adminFee, sellingCosts, department: code } = EXAMPLE
const monthlyRate = frenchMonthlyRate(EXAMPLE.rate)
const table = repaymentTable(loan, monthlyRate, EXAMPLE.years * 12)
const insurance = Math.round((loan * ESTIMATES.insurance.rate) / 12) / 100
const guarantee = guaranteeCost(loan)

const taxes = (value, place, firstHome) => transferTax(value, place, { firstHome }) + registrationFee(value)
const purchaseCosts = (firstHome) => taxes(price, code, firstHome) + purchaseDeed(price, code) + notaryExtras(code)

function costTable(lang, caption, head, labels) {
    const same = [purchaseDeed(price, code), notaryExtras(code), guarantee.cost, adminFee]
    const lines = [[taxes(price, code, true), taxes(price, code, false)], ...same.map((v) => [v, v])]
    const total = [0, 1].map((i) => lines.reduce((sum, line) => sum + line[i], 0))
    return {
        caption,
        head,
        rows: [...lines, total, total.map((v) => v + price - loan)].map((line, i) => [labels[i], ...line.map((v) => euro(v, lang))]),
        strongFrom: lines.length,
    }
}

// One department for each rate: Rhône 5%, Alpes-Maritimes 4.5%, Indre 3.8%.
const taxTable = (lang, caption, head) => ({
    caption,
    head,
    rows: [150000, 200000, 300000, 400000, 500000].map((p) => [p, taxes(p, '69', false), taxes(p, '06', false), taxes(p, '36', false)].map((v) => euro(v, lang))),
})

const TABLE_RATES = [3, 3.5, 4]
const loanTable = (lang, caption, first) => ({
    caption,
    head: [first, ...TABLE_RATES.map((rate) => percent(rate / 100, lang))],
    rows: [2500, 3500, 4500, 6000, 8000].map((income) => [income, ...TABLE_RATES.map((annualRate) => maxLoanByIncome({ income, annualRate, insuranceRate: ESTIMATES.insurance.rate, years: 25 }))].map((v) => euro(v, lang))),
})

const securityTable = (lang, caption, head) => ({
    caption,
    head,
    rows: [100000, 200000, 300000, 400000].map((v) => [v, guaranteeCost(v).cost, guaranteeCost(v).refund, mortgageCost(v, code)].map((n) => euro(n, lang))),
})

const usuryTable = (lang, caption, head, labels) => ({
    caption,
    head,
    rows: FR_RULES.usury.limits.map(({ rate }, i) => [labels[i], percent(rate / 100, lang)]),
})

// A family of 3 that buys and renovates for 180,000 euro in all.
const ZERO_RATE = { cost: 180000, people: 3 }
const zeroRateTable = (lang, caption, head) => ({
    caption,
    head,
    rows: [25000, 35000, 42000, 48000, 55000].map((income) => [income, ...['B2', 'C'].map((zone) => zeroRateLoan({ ...ZERO_RATE, income, zone }))].map((v) => euro(v, lang))),
})
const ceilingTable = (lang, caption, head) => ({
    caption,
    head,
    rows: FR_RULES.zeroRateLoan.familyFactor.map((factor, i) => [i === 4 ? '5+' : String(i + 1), ...['B2', 'C'].map((zone) => euro(Math.round(FR_RULES.zeroRateLoan.zones[zone].incomeSteps.at(-1) * factor), lang))]),
})

const saleAt = (years, { ownHome = true } = {}) => {
    const security = guaranteeCost(loan, { ownHome })
    const paid = purchaseCosts(ownHome)
    return breakEven({
        price,
        buyingCosts: paid + security.cost + adminFee,
        sellingCosts: sellingCosts - security.refund,
        table,
        penaltyOn: (balance) => earlyRepaymentFee({ balance, monthlyRate }),
        years,
        insurance,
        beforeTax: ownHome ? undefined : (needed) => priceBeforeGainTax(needed, { price, buyingCosts: paid, sellingCosts, years }),
    })
}
const saleTable = (lang, caption, head, years) => ({
    caption,
    head,
    rows: [1, 2, 5, 10].map((n) => {
        const sale = saleAt(n)
        return [years(n), ...[sale.interest, sale.withoutInterest, sale.withInterest].map((v) => euro(v, lang))]
    }),
})
const penalty = (years) => saleAt(years).penalty

const SOURCES = {
    tax: ['BOFiP, droits de mutation', FR_RULES.transferTax.source],
    rates: ['data.gouv.fr, taux par département', FR_RULES.transferTax.ratesSource],
    notary: ['Service-Public, émoluments du notaire', FR_RULES.notaryFees.source],
    anil: ['ANIL, frais de notaire', ESTIMATES.notaryExtras.source],
    guarantee: ['Crédit Logement', FR_RULES.guarantee.source],
    refund: ['Crédit Logement, restitution', FR_RULES.guarantee.refundSource],
    mortgage: ['Service-Public, hypothèque', FR_RULES.mortgage.source],
    bankFee: ['MoneyVox, frais de dossier', ESTIMATES.bankFee.source],
    lending: ['HCSF', FR_RULES.lending.source],
    usury: ['Banque de France, taux d’usure', FR_RULES.usury.source],
    insurance: ['CCSF, assurance emprunteur (PDF)', ESTIMATES.insurance.source],
    ptz: ['Service-Public, PTZ', FR_RULES.zeroRateLoan.source],
    budget: ['Loi n° 2026-1330, articles 17 à 20 (PDF)', 'https://www.budget.gouv.fr/documentation/file-download/34655'],
    early: ['Service-Public, remboursement anticipé', FR_RULES.earlyRepayment.source],
    gain: ['Service-Public, plus-value', FR_RULES.gain.source],
    agent: ['Autorité de la concurrence, via MySweetImmo', ESTIMATES.agent.source],
    rate: ['Observatoire Crédit Logement/CSA', 'https://www.lobservatoirecreditlogement.fr/'],
}

export const guides = {
    costs: {
        sources: [SOURCES.tax, SOURCES.rates, SOURCES.notary, SOURCES.anil, SOURCES.guarantee, SOURCES.bankFee],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'What does buying a home in France cost on top of the price?',
            intro: 'For an existing home, count on about 7% to 9% of the price. People call it “frais de notaire”, but the notary keeps only a small part. Most of it is tax. Banks usually want you to pay these costs yourself.',
            sections: [
                { title: `Example: a home of ${e(price)} in the Rhône department, with a loan of ${e(loan)}`, table: costTable('en', 'Costs for your main home', ['', 'First purchase', 'Not a first purchase'], ['Taxes', 'Notary’s fee, with VAT', 'Formalities and documents (estimate)', 'Guarantee for the bank', 'Bank fee (estimate)', 'Total costs', 'With your own money for the price']) },
                { title: 'The tax depends on the department', text: ['Most departments raised their rate from 4.5% to 5%. On top come 1.2% for the municipality, a small collection fee and 0.10% for the property register. In the table of 1 June 2026, 89 of 101 departments charge 5%, 11 charge 4.5%, and Indre charges 3.8%.', 'These rates are not yet confirmed for 2027. A department could change its rate on 1 January 2027, and the new table was not out on that day. Above all, the 12 departments below 5% may have gone up. The increase may last until 31 March 2028. The day you sign the deed decides.'], table: taxTable('en', 'All taxes at the rates of 1 June 2026, when it is not a first purchase', ['Price', '5%, such as Paris or Rhône', '4.5%, such as Alpes-Maritimes', '3.8%, Indre']) },
                { title: 'When do you not pay the increase?', text: ['If two people buy together and only one meets the conditions, that person’s share is taxed at the lower rate.'], conditions: ['You did not own your main home in the last 2 years.', 'You buy this home as your main home.'] },
                { title: 'The notary’s fee is fixed by law', text: [`Every notary charges the same fee for the sale: ${e(purchaseDeed(price, code))} with VAT on ${e(price)}. A price above ${e(150000)} may get a discount, under certain conditions, if the notary gives it to all clients. This legal table is valid until 29 February 2028.`, 'Formalities, land registry extracts and planning documents cost extra. That amount differs, so our figure is an estimate.'] },
                { title: 'New homes are different', text: ['A new home has VAT in the price and a much lower transfer tax. The calculator does not cover new homes yet.'] },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Welke kosten komen in Frankrijk bovenop de prijs van een woning?',
            intro: 'Reken voor een bestaande woning op ongeveer 7% tot 9% van de prijs. In Frankrijk heet dit “frais de notaire”, maar de notaris houdt er maar een klein deel van. Het meeste is belasting. Banken willen meestal dat je deze kosten zelf betaalt.',
            sections: [
                { title: `Voorbeeld: een woning van ${e(price)} in het departement Rhône, met een lening van ${e(loan)}`, table: costTable('nl', 'Kosten voor je hoofdverblijf', ['', 'Eerste aankoop', 'Geen eerste aankoop'], ['Belasting', 'Honorarium notaris, met btw', 'Formaliteiten en documenten (schatting)', 'Borgstelling voor de bank', 'Dossierkosten bank (schatting)', 'Totale kosten', 'Met je eigen geld voor de prijs']) },
                { title: 'De belasting hangt af van het departement', text: ['De meeste departementen verhoogden hun tarief van 4,5% naar 5%. Daarbij komen 1,2% voor de gemeente, een kleine inningsvergoeding en 0,10% voor het vastgoedregister. In de tabel van 1 juni 2026 rekenen 89 van de 101 departementen 5%, 11 rekenen 4,5% en Indre rekent 3,8%.', 'Deze tarieven zijn nog niet bevestigd voor 2027. Een departement kon zijn tarief wijzigen op 1 januari 2027, en de nieuwe tabel was er die dag nog niet. Vooral de 12 departementen onder 5% kunnen gestegen zijn. De verhoging kan duren tot en met 31 maart 2028. De dag waarop je de akte tekent, telt.'], table: taxTable('nl', 'Alle belastingen met de tarieven van 1 juni 2026, als het geen eerste aankoop is', ['Prijs', '5%, zoals Parijs of Rhône', '4,5%, zoals Alpes-Maritimes', '3,8%, Indre']) },
                { title: 'Wanneer betaal je de verhoging niet?', text: ['Kopen twee mensen samen en voldoet er maar één aan de voorwaarden, dan geldt het lage tarief voor het deel van die persoon.'], conditions: ['Je was de laatste 2 jaar geen eigenaar van je hoofdverblijf.', 'Je koopt deze woning als hoofdverblijf.'] },
                { title: 'Het honorarium van de notaris staat in de wet', text: [`Elke notaris rekent hetzelfde voor de verkoop: ${e(purchaseDeed(price, code))} met btw bij een prijs van ${e(price)}. Boven ${e(150000)} is onder voorwaarden een korting mogelijk, als de notaris die aan alle klanten geeft. Deze wettelijke tabel geldt tot en met 29 februari 2028.`, 'Formaliteiten, uittreksels uit het register en stedenbouwkundige documenten kosten extra. Dat bedrag verschilt, dus ons cijfer is een schatting.'] },
                { title: 'Nieuwbouw is anders', text: ['Bij nieuwbouw zit er btw in de prijs en is de overdrachtsbelasting veel lager. De rekenmodule werkt nog niet voor nieuwbouw.'] },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Frais de notaire dans l’ancien : combien payez-vous en plus du prix ?',
            intro: 'Pour un logement ancien, comptez environ 7 % à 9 % du prix. On parle de « frais de notaire », mais le notaire n’en garde qu’une petite partie : l’essentiel est un impôt. Les banques demandent en général que vous payiez ces frais vous-même.',
            sections: [
                { title: `Exemple : un logement de ${e(price)} dans le Rhône, avec un prêt de ${e(loan)}`, table: costTable('fr', 'Frais pour votre résidence principale', ['', 'Primo-accédant', 'Non primo-accédant'], ['Droits et taxes', 'Émoluments du notaire, TVA comprise', 'Formalités et débours (estimation)', 'Caution pour la banque', 'Frais de dossier (estimation)', 'Total des frais', 'Avec votre apport pour le prix']) },
                { title: 'Les droits dépendent du département', text: ['La plupart des départements ont relevé leur taux de 4,5 % à 5 %. S’y ajoutent 1,2 % pour la commune, des frais d’assiette et 0,10 % de contribution de sécurité immobilière. Dans le tableau du 1er juin 2026, 89 départements sur 101 appliquent 5 %, 11 appliquent 4,5 % et l’Indre 3,8 %.', 'Ces taux ne sont pas encore confirmés pour 2027. Un département pouvait changer son taux au 1er janvier 2027, et le nouveau tableau n’était pas paru ce jour-là. Ce sont surtout les 12 départements sous 5 % qui ont pu augmenter. La hausse peut durer jusqu’au 31 mars 2028. C’est le jour de la signature de l’acte qui compte.'], table: taxTable('fr', 'Total des taxes aux taux du 1er juin 2026, pour un acheteur non primo-accédant', ['Prix', '5 %, comme Paris ou le Rhône', '4,5 %, comme les Alpes-Maritimes', '3,8 %, Indre']) },
                { title: 'Quand échappez-vous à la hausse ?', text: ['Si vous achetez à deux et qu’un seul remplit les conditions, le taux le plus bas s’applique à la part de cette personne.'], conditions: ['Vous n’étiez pas propriétaire de votre résidence principale au cours des 2 dernières années.', 'Vous achetez ce logement pour en faire votre résidence principale.'] },
                { title: 'Les émoluments du notaire sont fixés par la loi', text: [`Tous les notaires demandent le même montant pour la vente : ${e(purchaseDeed(price, code))} TTC pour ${e(price)}. Au-dessus de ${e(150000)}, une remise est possible sous conditions, si le notaire l’accorde à tous ses clients. Ce barème vaut jusqu’au 29 février 2028.`, 'Les formalités, les états hypothécaires et les documents d’urbanisme s’ajoutent. Leur montant varie : notre chiffre est une estimation.'] },
                { title: 'Le neuf suit d’autres règles', text: ['Dans le neuf, la TVA est dans le prix et les droits de mutation sont bien plus bas. Le simulateur ne traite pas encore le neuf.'] },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Welche Kosten kommen in Frankreich zum Preis einer Wohnung hinzu?',
            intro: 'Rechnen Sie bei einer bestehenden Wohnung mit etwa 7 % bis 9 % des Preises. In Frankreich heißt das „frais de notaire“, doch der Notar behält nur einen kleinen Teil. Das meiste ist Steuer. Banken erwarten meist, dass Sie diese Kosten selbst zahlen.',
            sections: [
                { title: `Beispiel: eine Wohnung für ${e(price)} im Département Rhône mit einem Kredit von ${e(loan)}`, table: costTable('de', 'Kosten für Ihren Hauptwohnsitz', ['', 'Erster Kauf', 'Nicht der erste Kauf'], ['Steuern', 'Notarhonorar mit MwSt.', 'Formalitäten, Unterlagen (Schätzung)', 'Bürgschaft für die Bank', 'Gebühr der Bank (Schätzung)', 'Kosten insgesamt', 'Mit Ihrem Eigenanteil am Preis']) },
                { title: 'Die Steuer hängt vom Département ab', text: ['Die meisten Départements haben ihren Satz von 4,5 % auf 5 % erhöht. Dazu kommen 1,2 % für die Gemeinde, eine kleine Erhebungsgebühr und 0,10 % für das Grundbuchregister. In der Tabelle vom 1. Juni 2026 verlangen 89 von 101 Départements 5 %, 11 verlangen 4,5 % und Indre 3,8 %.', 'Diese Sätze sind für 2027 noch nicht bestätigt. Ein Département konnte seinen Satz zum 1. Januar 2027 ändern, und die neue Tabelle lag an diesem Tag noch nicht vor. Vor allem die 12 Départements unter 5 % können gestiegen sein. Die Erhöhung kann bis zum 31. März 2028 dauern. Es zählt der Tag, an dem Sie die Urkunde unterschreiben.'], table: taxTable('de', 'Alle Steuern nach den Sätzen vom 1. Juni 2026, wenn es nicht der erste Kauf ist', ['Preis', '5 %, etwa Paris oder Rhône', '4,5 %, etwa Alpes-Maritimes', '3,8 %, Indre']) },
                { title: 'Wann zahlen Sie die Erhöhung nicht?', text: ['Kaufen zwei Personen zusammen und nur eine erfüllt die Bedingungen, gilt der niedrige Satz für den Anteil dieser Person.'], conditions: ['Sie waren in den letzten 2 Jahren nicht Eigentümer Ihres Hauptwohnsitzes.', 'Sie kaufen diese Wohnung als Hauptwohnsitz.'] },
                { title: 'Das Notarhonorar steht im Gesetz', text: [`Jeder Notar verlangt für den Verkauf dasselbe: ${e(purchaseDeed(price, code))} mit MwSt. bei einem Preis von ${e(price)}. Über ${e(150000)} ist unter Bedingungen ein Nachlass möglich, wenn der Notar ihn allen Kunden gibt. Diese Tabelle gilt bis zum 29. Februar 2028.`, 'Formalitäten, Registerauszüge und Unterlagen zum Baurecht kosten extra. Der Betrag schwankt, daher ist unsere Zahl eine Schätzung.'] },
                { title: 'Für Neubau gelten andere Regeln', text: ['Beim Neubau steckt die MwSt. im Preis, und die Grunderwerbsteuer ist viel niedriger. Der Rechner deckt Neubau noch nicht ab.'] },
            ],
        }),
    },
    borrowing: {
        sources: [SOURCES.lending, SOURCES.usury, SOURCES.insurance, SOURCES.guarantee, SOURCES.refund, SOURCES.mortgage],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'How much can you borrow in France in 2027?',
            intro: 'All your loan payments together, insurance included, may normally take at most 35% of your income. The loan may last at most 25 years. These limits come from the HCSF, the French authority for financial stability.',
            sections: [
                { title: 'Highest loan by income', table: loanTable('en', 'Over 25 years, with 0.21% insurance and no other loans', 'Net income per month'), text: ['Banks decide what counts as income. They often count only part of the rent you will receive, and only part of bonuses. They also look at your savings and at what you have left to live on.', 'A bank may go over the limits for 20% of its new loans, mostly for people who buy their own main home. With major building work or a new build, up to 2 extra years are possible before repayment starts.'] },
                { title: 'Loan insurance', text: ['No law requires insurance, but in practice every bank asks for it. It pays the loan in case of death or disability. The price depends on your age, your health and your job.', 'You may choose another insurer than the bank, and change at any time without a fee. The new contract must give the same cover.'] },
                { title: 'Guarantee or mortgage', text: [`The bank wants security. A guarantee body such as Crédit Logement often costs more at the start than a mortgage, but gives part of the money back when the loan ends. After that the two are close. The latest refund was ${percent(FR_RULES.guarantee.refund, 'en')} of your part in the guarantee fund. That share can change.`, 'With a mortgage nothing comes back, and you pay again to release it if you sell before the loan ends.'], table: securityTable('en', 'Costs by loan, for your main home (the mortgage is partly an estimate)', ['Loan', 'Crédit Logement', 'Expected refund', 'Mortgage']) },
                { title: 'The legal maximum rate', text: ['The bank must tell you the TAEG: the total yearly cost with interest, insurance, fees and security. It may not be higher than the “taux d’usure”, which changes every quarter.'], table: usuryTable('en', 'Fixed rate, from 1 January to 31 March 2027', ['Duration of the loan', 'Highest TAEG'], ['Less than 10 years', '10 to less than 20 years', '20 years or more']) },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Hoeveel kun je lenen in Frankrijk in 2027?',
            intro: 'Al je leningen samen, verzekering inbegrepen, mogen normaal hoogstens 35% van je inkomen kosten. De lening mag hoogstens 25 jaar duren. Deze grenzen komen van de HCSF, de Franse autoriteit voor financiële stabiliteit.',
            sections: [
                { title: 'Hoogste lening per inkomen', table: loanTable('nl', 'Over 25 jaar, met 0,21% verzekering en zonder andere leningen', 'Netto-inkomen per maand'), text: ['De bank bepaalt wat als inkomen telt. Vaak telt maar een deel van de huur die je zult krijgen, en een deel van bonussen. De bank kijkt ook naar je spaargeld en naar wat je overhoudt om van te leven.', 'Een bank mag bij 20% van de nieuwe leningen boven de grenzen gaan, vooral voor wie een eigen hoofdverblijf koopt. Bij een grote verbouwing of nieuwbouw zijn tot 2 extra jaren mogelijk voordat het aflossen begint.'] },
                { title: 'Verzekering van de lening', text: ['De wet verplicht geen verzekering, maar in de praktijk vraagt elke bank erom. Ze betaalt de lening bij overlijden of invaliditeit. De prijs hangt af van je leeftijd, gezondheid en beroep.', 'Je mag een andere verzekeraar kiezen dan de bank, en op elk moment gratis overstappen. Het nieuwe contract moet dezelfde dekking geven.'] },
                { title: 'Borgstelling of hypotheek', text: [`De bank wil zekerheid. Een borgsteller zoals Crédit Logement kost bij de start vaak meer dan een hypotheek, maar geeft een deel terug als de lening eindigt. Daarna liggen de twee dicht bij elkaar. De laatste teruggave was ${percent(FR_RULES.guarantee.refund, 'nl')} van je deel in het garantiefonds. Dat percentage kan wijzigen.`, 'Bij een hypotheek krijg je niets terug, en betaal je opnieuw voor de doorhaling als je verkoopt voordat de lening eindigt.'], table: securityTable('nl', 'Kosten per lening, voor je hoofdverblijf (de hypotheek is deels een schatting)', ['Lening', 'Crédit Logement', 'Verwachte teruggave', 'Hypotheek']) },
                { title: 'De wettelijke maximumrente', text: ['De bank moet je de TAEG geven: de totale jaarlijkse kosten met rente, verzekering, kosten en zekerheid. Die mag niet hoger zijn dan de “taux d’usure”, die elk kwartaal wijzigt.'], table: usuryTable('nl', 'Vaste rente, van 1 januari tot en met 31 maart 2027', ['Looptijd van de lening', 'Hoogste TAEG'], ['Minder dan 10 jaar', '10 tot minder dan 20 jaar', '20 jaar of meer']) },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Combien pouvez-vous emprunter en 2027 ?',
            intro: 'Toutes vos mensualités de prêt, assurance comprise, ne dépassent normalement pas 35 % de vos revenus. Le prêt dure 25 ans au plus. Ces limites viennent du Haut Conseil de stabilité financière (HCSF).',
            sections: [
                { title: 'Prêt maximal selon les revenus', table: loanTable('fr', 'Sur 25 ans, avec 0,21 % d’assurance et sans autre prêt', 'Revenus nets par mois'), text: ['La banque décide de ce qui compte comme revenu. Elle ne retient souvent qu’une partie des loyers à venir et des primes. Elle regarde aussi votre épargne et votre reste à vivre.', 'Une banque peut dépasser les limites pour 20 % de ses nouveaux prêts, surtout pour l’achat d’une résidence principale. Avec de gros travaux ou dans le neuf, un différé de 2 ans au plus peut s’ajouter à la durée.'] },
                { title: 'L’assurance emprunteur', text: ['La loi n’impose pas d’assurance, mais en pratique toutes les banques la demandent. Elle paie le prêt en cas de décès ou d’invalidité. Son prix dépend de votre âge, de votre santé et de votre métier.', 'Vous pouvez choisir un autre assureur que la banque et en changer à tout moment, sans frais. Le nouveau contrat doit offrir des garanties équivalentes.'] },
                { title: 'Caution ou hypothèque', text: [`La banque veut une garantie. Un organisme de caution comme Crédit Logement coûte souvent plus cher au départ qu’une hypothèque, mais vous rend une partie de l’argent à la fin du prêt. Au final, les deux sont proches. La dernière restitution était de ${percent(FR_RULES.guarantee.refund, 'fr')} de votre part au fonds mutuel de garantie. Ce taux peut changer.`, 'Avec une hypothèque, rien n’est rendu, et vous payez une mainlevée si vous vendez avant la fin du prêt.'], table: securityTable('fr', 'Coût selon le prêt, résidence principale (hypothèque en partie estimée)', ['Prêt', 'Crédit Logement', 'Restitution prévue', 'Hypothèque']) },
                { title: 'Le taux d’usure', text: ['La banque doit vous donner le TAEG : le coût annuel total avec les intérêts, l’assurance, les frais et la garantie. Il ne peut pas dépasser le taux d’usure, qui change chaque trimestre.'], table: usuryTable('fr', 'Taux fixe, du 1er janvier au 31 mars 2027', ['Durée du prêt', 'TAEG maximal'], ['Moins de 10 ans', 'De 10 à moins de 20 ans', '20 ans et plus']) },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Wie viel Kredit bekommen Sie 2027 in Frankreich?',
            intro: 'Alle Ihre Kreditraten zusammen dürfen samt Versicherung normalerweise höchstens 35 % Ihres Einkommens kosten. Der Kredit darf höchstens 25 Jahre laufen. Diese Grenzen setzt der HCSF, die französische Behörde für Finanzstabilität.',
            sections: [
                { title: 'Höchster Kredit nach Einkommen', table: loanTable('de', 'Über 25 Jahre, mit 0,21 % Versicherung und ohne andere Kredite', 'Netto im Monat'), text: ['Die Bank entscheidet, was als Einkommen zählt. Oft zählt sie nur einen Teil der künftigen Miete und der Boni. Sie prüft auch Ihre Ersparnisse und was Ihnen zum Leben bleibt.', 'Eine Bank darf bei 20 % ihrer neuen Kredite über die Grenzen gehen, vor allem beim Kauf des eigenen Hauptwohnsitzes. Bei großen Bauarbeiten oder Neubau sind bis zu 2 zusätzliche Jahre möglich, bevor die Tilgung beginnt.'] },
                { title: 'Kreditversicherung', text: ['Kein Gesetz verlangt eine Versicherung, aber in der Praxis fordert sie jede Bank. Sie zahlt den Kredit bei Tod oder Invalidität. Der Preis hängt von Alter, Gesundheit und Beruf ab.', 'Sie dürfen einen anderen Versicherer als die Bank wählen und jederzeit kostenlos wechseln. Der neue Vertrag muss den gleichen Schutz bieten.'] },
                { title: 'Bürgschaft oder Hypothek', text: [`Die Bank will eine Sicherheit. Ein Bürge wie Crédit Logement kostet am Anfang oft mehr als eine Hypothek, zahlt aber am Ende des Kredits einen Teil zurück. Danach liegen beide nah beieinander. Zuletzt waren es ${percent(FR_RULES.guarantee.refund, 'de')} Ihres Anteils am Garantiefonds. Dieser Satz kann sich ändern.`, 'Bei einer Hypothek kommt nichts zurück, und Sie zahlen erneut für die Löschung, wenn Sie vor dem Ende des Kredits verkaufen.'], table: securityTable('de', 'Kosten je Kredit für Ihren Hauptwohnsitz (Hypothek teils geschätzt)', ['Kredit', 'Crédit Logement', 'Erwartete Rückzahlung', 'Hypothek']) },
                { title: 'Der gesetzliche Höchstzins', text: ['Die Bank muss Ihnen den TAEG nennen: die gesamten Jahreskosten mit Zinsen, Versicherung, Gebühren und Sicherheit. Er darf nicht über dem „taux d’usure“ liegen, der sich jedes Quartal ändert.'], table: usuryTable('de', 'Fester Zins, vom 1. Januar bis 31. März 2027', ['Laufzeit des Kredits', 'Höchster TAEG'], ['Unter 10 Jahren', '10 bis unter 20 Jahre', '20 Jahre oder mehr']) },
            ],
        }),
    },
    support: {
        sources: [SOURCES.ptz, SOURCES.budget],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'PTZ: the interest-free loan for an existing home',
            intro: 'The “prêt à taux zéro” (PTZ) is a loan without interest or bank fees, backed by the State. You use it next to a normal loan. For an existing home, it now only helps if you also renovate.',
            sections: [
                { title: 'Conditions for an existing home', text: ['The town decides the zone. Service-Public has a tool that shows the zone of each town. New homes follow other rules, and can get a PTZ in every zone.'], conditions: ['You did not own your main home in the last 2 years. There are exceptions, for example with a disability or a child under 3.', 'You will live there within 1 year after the purchase or the work, for at least 8 months a year.', 'The home is in zone B2 or C, which means outside the large cities. There are exceptions, see below.', 'The renovation is at least 25% of the total cost.', 'Your income is below the limit.'] },
                { title: 'Income limits', table: ceilingTable('en', 'Highest income (revenu fiscal de référence) by number of people', ['People', 'Zone B2', 'Zone C']), text: ['The tax office uses your income of two years ago. If one ninth of the total cost is higher than your income, that amount counts instead.'] },
                { title: `Example: 3 people, ${e(ZERO_RATE.cost)} for the home and the work`, table: zeroRateTable('en', 'Highest PTZ by income', ['Income', 'Zone B2', 'Zone C']), text: ['The PTZ may also not be too high compared with your other loans. You repay it over at most 25 years. With a lower income you may start repaying later.'] },
                { title: 'What changes in 2027', text: ['Since 1 January 2027 you can also get a PTZ if you already own your main home, when you expect a child or have a child under 3. In the overseas departments the zone no longer matters for an existing home with renovation work.', 'For loan offers from 1 April 2027, the zone no longer matters when every borrower is under 35 on the date of the offer. Then an existing home with renovation work in a large city counts too. Our tables show zones B2 and C only. The PTZ now runs until the end of 2030.'] },
                { title: 'Not in the calculator', text: ['The calculator does not include the PTZ. If you get one, enter only your normal loan as the loan, and add the monthly payment of the PTZ to your other loans.'] },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'PTZ: de renteloze lening voor een bestaande woning',
            intro: 'De “prêt à taux zéro” (PTZ) is een lening zonder rente of dossierkosten, met steun van de staat. Je gebruikt hem naast een gewone lening. Voor een bestaande woning helpt hij nu alleen als je ook verbouwt.',
            sections: [
                { title: 'Voorwaarden voor een bestaande woning', text: ['De gemeente bepaalt de zone. Op Service-Public kun je de zone van elke gemeente opzoeken. Voor nieuwbouw gelten andere regels. Daar kan een PTZ in elke zone.'], conditions: ['Je was de laatste 2 jaar geen eigenaar van je hoofdverblijf. Er zijn uitzonderingen, bijvoorbeeld bij een handicap of een kind onder de 3.', 'Je gaat er binnen 1 jaar na de aankoop of de verbouwing wonen, minstens 8 maanden per jaar.', 'De woning ligt in zone B2 of C, dus buiten de grote steden. Er zijn uitzonderingen, zie hieronder.', 'De verbouwing is minstens 25% van de totale kosten.', 'Je inkomen ligt onder de grens.'] },
                { title: 'Inkomensgrenzen', table: ceilingTable('nl', 'Hoogste inkomen (revenu fiscal de référence) per aantal personen', ['Personen', 'Zone B2', 'Zone C']), text: ['Het inkomen van twee jaar geleden telt. Is een negende van de totale kosten hoger dan je inkomen, dan telt dat bedrag.'] },
                { title: `Voorbeeld: 3 personen, ${e(ZERO_RATE.cost)} voor de woning en de verbouwing`, table: zeroRateTable('nl', 'Hoogste PTZ per inkomen', ['Inkomen', 'Zone B2', 'Zone C']), text: ['De PTZ mag ook niet te hoog zijn naast je andere leningen. Je betaalt hem terug in hoogstens 25 jaar. Met een lager inkomen mag je soms later beginnen.'] },
                { title: 'Wat er in 2027 verandert', text: ['Sinds 1 januari 2027 kun je ook een PTZ krijgen als je al eigenaar bent van je hoofdverblijf, wanneer je een kind verwacht of een kind onder de 3 hebt. In de overzeese departementen telt de zone niet meer voor een bestaande woning met verbouwing.', 'Voor een kredietaanbod vanaf 1 april 2027 telt de zone niet meer als alle leners op de datum van het aanbod jonger zijn dan 35. Dan komt ook een bestaande woning met verbouwing in een grote stad in aanmerking. Onze tabellen tonen alleen zone B2 en C. De PTZ loopt nu tot eind 2030.'] },
                { title: 'Niet in de rekenmodule', text: ['De rekenmodule telt de PTZ niet mee. Krijg je er een, vul dan alleen je gewone lening in als lening, en tel de maandlast van de PTZ bij je andere leningen.'] },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Le PTZ dans l’ancien : qui y a droit, et pour combien ?',
            intro: 'Le prêt à taux zéro (PTZ) est un prêt sans intérêts ni frais de dossier, aidé par l’État. Il complète un prêt classique. Dans l’ancien, il n’est aujourd’hui possible que si vous faites aussi des travaux.',
            sections: [
                { title: 'Les conditions dans l’ancien', text: ['La zone dépend de la commune. Service-Public propose un outil qui donne la zone de chaque commune. Le neuf suit d’autres règles : le PTZ y est possible dans toutes les zones.'], conditions: ['Vous n’étiez pas propriétaire de votre résidence principale au cours des 2 dernières années. Il y a des exceptions, par exemple en cas de handicap ou avec un enfant de moins de 3 ans.', 'Vous y habitez au plus tard 1 an après l’achat ou les travaux, au moins 8 mois par an.', 'Le logement est en zone B2 ou C, donc hors des grandes villes. Il y a des exceptions, voir plus bas.', 'Les travaux représentent au moins 25 % du coût total.', 'Vos revenus sont sous le plafond.'] },
                { title: 'Les plafonds de revenus', table: ceilingTable('fr', 'Revenu fiscal de référence maximal selon le nombre de personnes', ['Personnes', 'Zone B2', 'Zone C']), text: ['C’est le revenu d’il y a deux ans qui compte. Si un neuvième du coût total dépasse vos revenus, c’est ce montant qui est retenu.'] },
                { title: `Exemple : 3 personnes, ${e(ZERO_RATE.cost)} pour le logement et les travaux`, table: zeroRateTable('fr', 'PTZ maximal selon les revenus', ['Revenus', 'Zone B2', 'Zone C']), text: ['Le PTZ ne doit pas non plus être trop élevé par rapport à vos autres prêts. Vous le remboursez sur 25 ans au plus. Avec des revenus plus bas, vous pouvez commencer plus tard.'] },
                { title: 'Ce qui change en 2027', text: ['Depuis le 1er janvier 2027, vous pouvez aussi obtenir un PTZ si vous êtes déjà propriétaire de votre résidence principale, quand vous attendez un enfant ou avez un enfant de moins de 3 ans. Outre-mer, la zone ne compte plus pour un logement ancien avec travaux.', 'Pour les offres de prêt émises à partir du 1er avril 2027, la zone ne compte plus si tous les emprunteurs ont moins de 35 ans à la date de l’offre. Un logement ancien avec travaux dans une grande ville est alors possible. Nos tableaux ne montrent que les zones B2 et C. Le PTZ est prolongé jusqu’à fin 2030.'] },
                { title: 'Pas dans le simulateur', text: ['Le simulateur ne compte pas le PTZ. Si vous en obtenez un, indiquez seulement votre prêt classique comme prêt, et ajoutez la mensualité du PTZ à vos autres prêts.'] },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'PTZ: der zinslose Kredit für eine bestehende Wohnung',
            intro: 'Der „prêt à taux zéro“ (PTZ) ist ein staatlich geförderter Kredit ohne Zinsen und Bearbeitungsgebühr. Sie nutzen ihn neben einem normalen Kredit. Für eine bestehende Wohnung gibt es ihn derzeit nur, wenn Sie auch renovieren.',
            sections: [
                { title: 'Bedingungen für eine bestehende Wohnung', text: ['Die Gemeinde bestimmt die Zone. Auf Service-Public finden Sie die Zone jeder Gemeinde. Für Neubau gelten andere Regeln. Dort ist ein PTZ in jeder Zone möglich.'], conditions: ['Sie waren in den letzten 2 Jahren nicht Eigentümer Ihres Hauptwohnsitzes. Es gibt Ausnahmen, zum Beispiel bei einer Behinderung oder mit einem Kind unter 3.', 'Sie wohnen dort spätestens 1 Jahr nach dem Kauf oder den Arbeiten, mindestens 8 Monate im Jahr.', 'Die Wohnung liegt in Zone B2 oder C, also außerhalb der großen Städte. Ausnahmen stehen weiter unten.', 'Die Renovierung macht mindestens 25 % der Gesamtkosten aus.', 'Ihr Einkommen liegt unter der Grenze.'] },
                { title: 'Einkommensgrenzen', table: ceilingTable('de', 'Höchstes Einkommen (revenu fiscal de référence) nach Zahl der Personen', ['Personen', 'Zone B2', 'Zone C']), text: ['Es zählt das Einkommen von vor zwei Jahren. Ist ein Neuntel der Gesamtkosten höher als Ihr Einkommen, zählt dieser Betrag.'] },
                { title: `Beispiel: 3 Personen, ${e(ZERO_RATE.cost)} für Wohnung und Arbeiten`, table: zeroRateTable('de', 'Höchster PTZ nach Einkommen', ['Einkommen', 'Zone B2', 'Zone C']), text: ['Der PTZ darf auch im Vergleich zu Ihren anderen Krediten nicht zu hoch sein. Sie zahlen ihn über höchstens 25 Jahre zurück. Mit niedrigerem Einkommen dürfen Sie manchmal später beginnen.'] },
                { title: 'Was sich 2027 ändert', text: ['Seit dem 1. Januar 2027 können Sie auch dann einen PTZ bekommen, wenn Ihnen Ihr Hauptwohnsitz schon gehört, sofern Sie ein Kind erwarten oder ein Kind unter 3 haben. In den Übersee-Départements zählt die Zone bei einer bestehenden Wohnung mit Renovierung nicht mehr.', 'Für Kreditangebote ab dem 1. April 2027 zählt die Zone nicht mehr, wenn alle Kreditnehmer am Tag des Angebots unter 35 sind. Dann zählt auch eine bestehende Wohnung mit Renovierung in einer großen Stadt. Unsere Tabellen zeigen nur die Zonen B2 und C. Den PTZ gibt es nun bis Ende 2030.'] },
                { title: 'Nicht im Rechner', text: ['Der Rechner berücksichtigt den PTZ nicht. Bekommen Sie einen, tragen Sie nur Ihren normalen Kredit als Kredit ein und zählen Sie die Monatsrate des PTZ zu Ihren anderen Krediten.'] },
            ],
        }),
    },
    selling: {
        sources: [SOURCES.early, SOURCES.gain, SOURCES.refund, SOURCES.agent, SOURCES.rate],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'Selling a home in France after a few years: what price do you need?',
            intro: `Buying costs are high in France, so selling early often costs money. This example is a main home of ${e(price)}, a first purchase in the Rhône, with a loan of ${e(loan)} at ${percent(EXAMPLE.rate / 100, 'en')} over 25 years.`,
            sections: [
                { title: 'The sale price without a loss', table: saleTable('en', 'Example: your main home', ['Sold after', 'Interest paid', 'Price without interest', 'Price with interest and insurance'], (n) => (n === 1 ? '1 year' : `${n} years`)), text: [`This includes an agent’s fee of ${e(sellingCosts)}, the average of 5.78%, and the expected refund of ${e(guarantee.refund)} from Crédit Logement. In many sales the buyer pays the agent on top. Property tax, upkeep and the rent you save are not included.`] },
                { title: 'Early repayment', text: [`If your contract asks for a fee, it is at most 6 months of interest, and never more than 3% of what you still owe. In the example that is ${e(penalty(2))} after 2 years.`], conditions: ['No fee is due when you sell because you, or your partner, start a job in another place.', 'No fee is due when you sell because one of you loses your job or dies.', 'You can ask the bank to leave the fee out of the contract before you sign.'] },
                { title: 'Tax on the profit', text: ['You pay no tax on the profit from your main home. On a home to let or a second home you pay 19% income tax and 17.2% social contributions, and an extra tax of 2% to 6% on a taxable profit above 50,000 euros.', `After 5 years a part becomes free of tax each year. The income tax ends after 22 years, and the social contributions after 30 years. In the example, a home to let must sell for ${e(saleAt(5, { ownHome: false }).withInterest)} after 5 years to cover everything, instead of ${e(saleAt(5).withInterest)}.`] },
                { title: 'Selling another home to buy your own', text: ['There are exemptions, for example when you sell another home for the first time and use the money for your own main home within 2 years. The calculator does not count them. Ask your notary.'] },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Een woning in Frankrijk na enkele jaren verkopen: welke prijs heb je nodig?',
            intro: `De aankoopkosten zijn hoog in Frankrijk, dus snel verkopen kost vaak geld. Dit voorbeeld is een hoofdverblijf van ${e(price)}, een eerste aankoop in de Rhône, met een lening van ${e(loan)} tegen ${percent(EXAMPLE.rate / 100, 'nl')} over 25 jaar.`,
            sections: [
                { title: 'De verkoopprijs zonder verlies', table: saleTable('nl', 'Voorbeeld: je hoofdverblijf', ['Verkoop na', 'Betaalde rente', 'Prijs zonder rente', 'Prijs met rente en verzekering'], (n) => `${n} jaar`), text: [`Hierin zit een makelaarsloon van ${e(sellingCosts)}, het gemiddelde van 5,78%, en de verwachte teruggave van ${e(guarantee.refund)} van Crédit Logement. Bij veel verkopen betaalt de koper de makelaar er bovenop. Grondbelasting, onderhoud en de huur die je bespaart, zijn niet inbegrepen.`] },
                { title: 'Vervroegd terugbetalen', text: [`Vraagt je contract een vergoeding, dan is die hoogstens 6 maanden rente, en nooit meer dan 3% van wat je nog moet betalen. In het voorbeeld is dat ${e(penalty(2))} na 2 jaar.`], conditions: ['Je betaalt niets als je verkoopt omdat jij of je partner ergens anders gaat werken.', 'Je betaalt niets als je verkoopt omdat een van jullie zijn baan verliest of overlijdt.', 'Je kunt de bank vragen om de vergoeding uit het contract te laten voordat je tekent.'] },
                { title: 'Belasting op de winst', text: ['Voor je hoofdverblijf betaal je geen belasting op de winst. Voor een woning om te verhuren of een tweede woning betaal je 19% inkomstenbelasting en 17,2% sociale bijdragen, en 2% tot 6% extra op een belastbare winst boven 50.000 euro.', `Na 5 jaar wordt elk jaar een deel vrijgesteld. De inkomstenbelasting stopt na 22 jaar, de sociale bijdragen na 30 jaar. In het voorbeeld moet een verhuurde woning na 5 jaar ${e(saleAt(5, { ownHome: false }).withInterest)} opbrengen om alles te dekken, in plaats van ${e(saleAt(5).withInterest)}.`] },
                { title: 'Een andere woning verkopen om er zelf een te kopen', text: ['Er zijn vrijstellingen, bijvoorbeeld als je voor het eerst een andere woning verkoopt en het geld binnen 2 jaar gebruikt voor je eigen hoofdverblijf. De rekenmodule telt die niet mee. Vraag het aan je notaris.'] },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Revendre après quelques années : à quel prix ?',
            intro: `Les frais d’achat sont élevés en France : revendre tôt coûte souvent de l’argent. Cet exemple est une résidence principale de ${e(price)}, un premier achat dans le Rhône, avec un prêt de ${e(loan)} à ${percent(EXAMPLE.rate / 100, 'fr')} sur 25 ans.`,
            sections: [
                { title: 'Le prix de vente sans perte', table: saleTable('fr', 'Exemple : votre résidence principale', ['Vente après', 'Intérêts payés', 'Prix sans intérêts', 'Prix avec intérêts et assurance'], (n) => (n === 1 ? '1 an' : `${n} ans`)), text: [`Ce prix comprend une commission d’agence de ${e(sellingCosts)}, soit la moyenne de 5,78 %, et la restitution prévue de ${e(guarantee.refund)} par Crédit Logement. Dans beaucoup de ventes, l’acheteur paie l’agence en plus. La taxe foncière, l’entretien et le loyer économisé ne sont pas compris.`] },
                { title: 'Le remboursement anticipé', text: [`Si votre contrat prévoit une indemnité, elle est de 6 mois d’intérêts au plus, et jamais plus de 3 % du capital restant dû. Dans l’exemple, c’est ${e(penalty(2))} après 2 ans.`], conditions: ['Aucune indemnité si vous vendez parce que vous ou votre conjoint changez de lieu de travail.', 'Aucune indemnité si vous vendez parce que l’un de vous perd son emploi ou décède.', 'Vous pouvez demander à la banque de retirer cette indemnité du contrat avant de signer.'] },
                { title: 'L’impôt sur la plus-value', text: ['La plus-value de votre résidence principale n’est pas imposée. Pour un logement loué ou une résidence secondaire, vous payez 19 % d’impôt et 17,2 % de prélèvements sociaux, plus une surtaxe de 2 % à 6 % au-dessus de 50 000 euros de plus-value imposable.', `Après 5 ans, une partie est exonérée chaque année. L’impôt disparaît après 22 ans, les prélèvements sociaux après 30 ans. Dans l’exemple, un logement loué doit se vendre ${e(saleAt(5, { ownHome: false }).withInterest)} après 5 ans pour tout couvrir, au lieu de ${e(saleAt(5).withInterest)}.`] },
                { title: 'Vendre un autre logement pour acheter le vôtre', text: ['Il existe des exonérations, par exemple si vous vendez pour la première fois un autre logement et utilisez l’argent pour votre résidence principale dans les 2 ans. Le simulateur ne les compte pas. Demandez à votre notaire.'] },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Wohnung in Frankreich nach einigen Jahren verkaufen: Welchen Preis brauchen Sie?',
            intro: `Die Kaufnebenkosten sind in Frankreich hoch, deshalb kostet ein früher Verkauf oft Geld. Dieses Beispiel ist ein Hauptwohnsitz für ${e(price)}, ein erster Kauf im Rhône, mit einem Kredit von ${e(loan)} zu ${percent(EXAMPLE.rate / 100, 'de')} über 25 Jahre.`,
            sections: [
                { title: 'Der Verkaufspreis ohne Verlust', table: saleTable('de', 'Beispiel: Ihr Hauptwohnsitz', ['Verkauf nach', 'Gezahlte Zinsen', 'Preis ohne Zinsen', 'Preis mit Zinsen und Versicherung'], (n) => (n === 1 ? '1 Jahr' : `${n} Jahren`)), text: [`Darin stecken eine Maklerprovision von ${e(sellingCosts)}, der Durchschnitt von 5,78 %, und die erwartete Rückzahlung von ${e(guarantee.refund)} durch Crédit Logement. Bei vielen Verkäufen zahlt der Käufer den Makler zusätzlich. Grundsteuer, Unterhalt und gesparte Miete sind nicht enthalten.`] },
                { title: 'Vorzeitige Rückzahlung', text: [`Verlangt Ihr Vertrag eine Entschädigung, beträgt sie höchstens 6 Monatszinsen und nie mehr als 3 % der Restschuld. Im Beispiel sind das ${e(penalty(2))} nach 2 Jahren.`], conditions: ['Sie zahlen nichts, wenn Sie verkaufen, weil Sie oder Ihr Partner an einem anderen Ort arbeiten werden.', 'Sie zahlen nichts, wenn Sie verkaufen, weil einer von Ihnen die Arbeit verliert oder stirbt.', 'Sie können die Bank bitten, die Entschädigung vor der Unterschrift aus dem Vertrag zu streichen.'] },
                { title: 'Steuer auf den Gewinn', text: ['Für Ihren Hauptwohnsitz zahlen Sie keine Steuer auf den Gewinn. Für eine vermietete Wohnung oder Zweitwohnung zahlen Sie 19 % Einkommensteuer und 17,2 % Sozialabgaben, dazu 2 % bis 6 % auf einen steuerpflichtigen Gewinn über 50.000 Euro.', `Nach 5 Jahren wird jedes Jahr ein Teil steuerfrei. Die Einkommensteuer endet nach 22 Jahren, die Sozialabgaben nach 30 Jahren. Im Beispiel muss eine vermietete Wohnung nach 5 Jahren ${e(saleAt(5, { ownHome: false }).withInterest)} bringen, um alles zu decken, statt ${e(saleAt(5).withInterest)}.`] },
                { title: 'Eine andere Wohnung verkaufen, um selbst zu kaufen', text: ['Es gibt Befreiungen, zum Beispiel wenn Sie zum ersten Mal eine andere Wohnung verkaufen und das Geld innerhalb von 2 Jahren für Ihren eigenen Hauptwohnsitz nutzen. Der Rechner zählt sie nicht. Fragen Sie Ihren Notar.'] },
            ],
        }),
    },
}
