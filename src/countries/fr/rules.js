// French rates and fees as plain data, each with a source and the date it applies from.
// Nothing here is borrowed from another country. Amounts that no rule fixes are in ESTIMATES.
export const FR_RULES = {
    checkedOn: '2027-01-01',

    // "Droits de mutation à titre onéreux" on an existing home. The day of the deed decides which rate applies.
    transferTax: {
        source: 'https://bofip.impots.gouv.fr/bofip/3311-PGP.html',
        ratesFrom: '2026-06-01', // The newest table we could find on 1 January 2027. Not confirmed for 2027: departments could change their rate on that day.
        until: '2028-03-31', // From 1 April 2028 the departments go back to their rate of 31 January 2025.
        // The table of the tax office, as open data: https://www.data.gouv.fr/datasets/frais-de-notaire-taux-des-droits-de-mutation-par-departement
        // Checked against https://www.mesfraisnotaire.fr/taux-dmto-departement
        ratesSource: 'https://www.data.gouv.fr/datasets/frais-de-notaire-taux-des-droits-de-mutation-par-departement',
        commune: 0.012, // CGI, article 1584.
        collection: 0.0237, // Share of the department's tax, for the State. CGI, article 1647, V.
    },

    // CGI, article 881 K: 0.10% of the price when the deed is registered.
    registration: { source: 'https://www.anil.org/outils/outils-de-calcul/frais-dacquisition-dits-frais-de-notaire/', sale: 0.001, mortgage: 0.0005 },

    // Code de commerce, articles A444-53, A444-91 and A444-143, in force until 29 February 2028. Before VAT.
    notaryFees: {
        source: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F17701',
        lawSource: 'https://www.legifrance.gouv.fr/codes/id/LEGIARTI000053603093/2026-03-01',
        limits: [6500, 17000, 60000, Infinity],
        sale: [0.0387, 0.01596, 0.01064, 0.00799],
        loan: [0.0129, 0.00532, 0.00355, 0.00266],
        // Release of a mortgage, article A444-141.
        release: { limit: 77090, low: 78, high: 150 },
        vat: 0.2,
        // Overseas: a legal supplement on the fees, and another VAT rate or none.
        overseas: {
            971: { supplement: 0.23, vat: 0.085 }, 972: { supplement: 0.24, vat: 0.085 }, 973: { supplement: 0.2, vat: 0 },
            974: { supplement: 0.36, vat: 0.085 }, 976: { supplement: 0.36, vat: 0 },
        },
    },

    // Price list of Crédit Logement, which guarantees one in three French home loans. Read from its own calculator.
    guarantee: {
        source: 'https://www.creditlogement.fr/particuliers/simulateur-frais-de-garantie/',
        refundSource: 'https://www.creditlogement.fr/particuliers/restitution/',
        fund: { fixed: 230, share: 0.0089 },
        // 0.5% up to 130,000, then 650 up to 260,000, then 0.25% up to 850. For a home to let or a second home, 20% more.
        commission: { share: 0.005, minimum: 150, step: 650, highShare: 0.0025, maximum: 850, otherHome: 1.2 },
        refund: 0.7038, // Latest share of the fund that borrowers got back. Not guaranteed.
    },

    // Mortgage for the purchase itself ("hypothèque légale spéciale"): no 0.715% tax, only a fixed duty of 25 euro.
    // CGI, article 844. Banks register about 20% more than the loan, for interest and costs.
    mortgage: { source: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F787', fixedDuty: 25, registeredShare: 1.2 },

    // Code de la consommation, articles L313-47 and R313-25: the lower of the two.
    earlyRepayment: { source: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1669', monthsOfInterest: 6, shareOfBalance: 0.03 },

    // Haut Conseil de stabilité financière, decision D-HCSF-2021-7. Banks may exceed the limits for 20% of their new loans.
    lending: { source: 'https://www.economie.gouv.fr/hcsf/mesures/mesure-relative-loctroi-de-credits-immobiliers', maxDebtShare: 0.35, maxYears: 25 },

    // "Taux d'usure": the highest total yearly cost (TAEG) of a fixed-rate home loan, by its duration.
    // Journal officiel of 27 December 2026. It changes every quarter.
    usury: {
        source: 'https://www.banque-france.fr/fr/a-votre-service/particuliers/connaitre-pratiques-bancaires-assurance/credit/taux-usure',
        from: '2027-01-01',
        until: '2027-03-31',
        limits: [{ below: 10, rate: 4.13 }, { below: 20, rate: 4.73 }, { below: Infinity, rate: 5.53 }],
    },

    // Tax on the profit when the home is not the main home. CGI, articles 150 U to 150 VH and 1609 nonies G.
    gain: {
        source: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F10864',
        surtaxSource: 'https://bofip.impots.gouv.fr/bofip/8597-PGP.html/identifiant=BOI-RFPI-TPVIE-20-20180824',
        incomeTax: 0.19,
        socialLevies: 0.172,
        fixedBuyingCosts: 0.075, // May replace the real buying costs.
        fixedWorks: 0.15, // Counted after more than 5 years, without invoices.
        surtaxFrom: 50000,
        // Up to `to`, the surtax is `rate` × gain, less (`smoothTo` − gain) × `smooth`.
        surtax: [
            { to: 60000, rate: 0.02, smoothTo: 60000, smooth: 0.05 }, { to: 100000, rate: 0.02 },
            { to: 110000, rate: 0.03, smoothTo: 110000, smooth: 0.1 }, { to: 150000, rate: 0.03 },
            { to: 160000, rate: 0.04, smoothTo: 160000, smooth: 0.15 }, { to: 200000, rate: 0.04 },
            { to: 210000, rate: 0.05, smoothTo: 210000, smooth: 0.2 }, { to: 250000, rate: 0.05 },
            { to: 260000, rate: 0.06, smoothTo: 260000, smooth: 0.25 }, { to: Infinity, rate: 0.06 },
        ],
    },

    // "Prêt à taux zéro" for an existing home with renovation work, in zones B2 and C.
    // Law 2026-1330, articles 17 to 20: from 1 January 2027 also for owners with a child under 3, and in any zone overseas.
    // For offers from 1 April 2027, in any zone when every borrower is under 35.
    zeroRateLoan: {
        source: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F10871',
        works: 0.25,
        familyFactor: [1, 1.5, 1.8, 2.1, 2.4], // For 1, 2, 3, 4 and 5 or more people.
        costShareOfIncome: 9, // Income counts for at least the cost divided by 9.
        shares: [0.5, 0.4, 0.4, 0.2],
        zones: {
            B2: { incomeSteps: [18000, 22500, 27000, 31500], maxCost: [110000, 165000, 198000, 231000, 264000] },
            C: { incomeSteps: [15000, 19500, 24000, 28500], maxCost: [100000, 150000, 180000, 210000, 240000] },
        },
    },

    // Code, name, rate in percent, and rate for a first home. From the table of 1 June 2026.
    departments: [
        ['01', 'Ain', 5, 4.5], ['02', 'Aisne', 5, 4.5], ['03', 'Allier', 5, 4.5],
        ['04', 'Alpes-de-Haute-Provence', 5, 4.5], ['05', 'Hautes-Alpes', 4.5, 4.5], ['06', 'Alpes-Maritimes', 4.5, 4.5],
        ['07', 'Ardèche', 4.5, 4.5], ['08', 'Ardennes', 5, 4.5], ['09', 'Ariège', 5, 4.5],
        ['10', 'Aube', 5, 4.5], ['11', 'Aude', 5, 4.5], ['12', 'Aveyron', 5, 4.5],
        ['13', 'Bouches-du-Rhône', 5, 4.5], ['14', 'Calvados', 5, 4.5], ['15', 'Cantal', 5, 4.5],
        ['16', 'Charente', 4.5, 4.5], ['17', 'Charente-Maritime', 5, 4.5], ['18', 'Cher', 5, 4.5],
        ['19', 'Corrèze', 5, 4.5], ['21', 'Côte-d’Or', 5, 4.5], ['22', 'Côtes-d’Armor', 5, 4.5],
        ['23', 'Creuse', 5, 4.5], ['24', 'Dordogne', 5, 4.5], ['25', 'Doubs', 5, 4.5],
        ['26', 'Drôme', 4.5, 4.5], ['27', 'Eure', 5, 4.5], ['28', 'Eure-et-Loir', 5, 4.5],
        ['29', 'Finistère', 5, 4.5], ['2A', 'Corse-du-Sud', 5, 4.5], ['2B', 'Haute-Corse', 5, 4.5],
        ['30', 'Gard', 5, 4.5], ['31', 'Haute-Garonne', 5, 4.5], ['32', 'Gers', 5, 4.5],
        ['33', 'Gironde', 5, 4.5], ['34', 'Hérault', 5, 4.5], ['35', 'Ille-et-Vilaine', 5, 4.5],
        ['36', 'Indre', 3.8, 3.8], ['37', 'Indre-et-Loire', 5, 4.5], ['38', 'Isère', 5, 4.5],
        ['39', 'Jura', 5, 4.5], ['40', 'Landes', 5, 4.5], ['41', 'Loir-et-Cher', 5, 4.5],
        ['42', 'Loire', 5, 4.5], ['43', 'Haute-Loire', 5, 4.5], ['44', 'Loire-Atlantique', 5, 4.5],
        ['45', 'Loiret', 5, 4.5], ['46', 'Lot', 5, 4.5], ['47', 'Lot-et-Garonne', 5, 4.5],
        ['48', 'Lozère', 4.5, 4.5], ['49', 'Maine-et-Loire', 5, 4.5], ['50', 'Manche', 5, 4.5],
        ['51', 'Marne', 5, 4.5], ['52', 'Haute-Marne', 5, 4.5], ['53', 'Mayenne', 5, 4.5],
        ['54', 'Meurthe-et-Moselle', 5, 4.5], ['55', 'Meuse', 5, 4.5], ['56', 'Morbihan', 5, 4.5],
        ['57', 'Moselle', 5, 4.5], ['58', 'Nièvre', 5, 4.5], ['59', 'Nord', 5, 4.5],
        ['60', 'Oise', 4.5, 4.5], ['61', 'Orne', 5, 4.5], ['62', 'Pas-de-Calais', 5, 4.5],
        ['63', 'Puy-de-Dôme', 5, 4.5], ['64', 'Pyrénées-Atlantiques', 5, 4.5], ['65', 'Hautes-Pyrénées', 4.5, 4.5],
        ['66', 'Pyrénées-Orientales', 5, 4.5], ['67', 'Bas-Rhin', 5, 4.5], ['68', 'Haut-Rhin', 5, 4.5],
        ['69', 'Rhône', 5, 4.5], ['70', 'Haute-Saône', 5, 4.5], ['71', 'Saône-et-Loire', 4.5, 4.5],
        ['72', 'Sarthe', 5, 4.5], ['73', 'Savoie', 5, 4.5], ['74', 'Haute-Savoie', 5, 4.5],
        ['75', 'Paris', 5, 4.5], ['76', 'Seine-Maritime', 5, 4.5], ['77', 'Seine-et-Marne', 5, 4.5],
        ['78', 'Yvelines', 5, 4.5], ['79', 'Deux-Sèvres', 5, 4.5], ['80', 'Somme', 5, 4.5],
        ['81', 'Tarn', 5, 4.5], ['82', 'Tarn-et-Garonne', 5, 4.5], ['83', 'Var', 5, 4.5],
        ['84', 'Vaucluse', 5, 4.5], ['85', 'Vendée', 5, 4.5], ['86', 'Vienne', 5, 4.5],
        ['87', 'Haute-Vienne', 5, 4.5], ['88', 'Vosges', 5, 4.5], ['89', 'Yonne', 5, 4.5],
        ['90', 'Territoire de Belfort', 5, 4.5], ['91', 'Essonne', 5, 4.5], ['92', 'Hauts-de-Seine', 5, 4.5],
        ['93', 'Seine-Saint-Denis', 5, 4.5], ['94', 'Val-de-Marne', 5, 4.5], ['95', 'Val-d’Oise', 5, 4.5],
        ['971', 'Guadeloupe', 4.5, 4.5], ['972', 'Martinique', 5, 4.5], ['973', 'Guyane', 5, 4.5],
        ['974', 'La Réunion', 5, 4.5], ['976', 'Mayotte', 4.5, 4.5],
    ],
}

// Nobody fixes these amounts. Visitors can change them.
export const ESTIMATES = {
    checkedOn: '2027-01-01',
    // The fees for formalities (before VAT) and the expenses that the ANIL, the public housing advice agency, counts.
    notaryExtras: { source: 'https://www.anil.org/outils/outils-de-calcul/frais-dacquisition-dits-frais-de-notaire/', formalities: 850, withMortgage: 300, expenses: 400 },
    // Average for a loan of 150,000 in 2026: 1,488. Banks ask 500 to 2,100.
    bankFee: { source: 'https://www.moneyvox.fr/tarif-bancaire/actualites/108487/credit-immobilier-dans-quelle-banque-de-reseau-les-frais-de-dossier-sont-ils-les-moins-chers', amount: 1500 },
    // Average bank contract in 2023 for an employee of 35 who does not smoke: 213.65 a year per 100,000 borrowed.
    insurance: { source: 'https://www.banque-france.fr/system/files/import/ccsf/medias/documents/bilan_ae_2023.pdf', rate: 0.21 },
    // Average commission in 2022, by the competition authority.
    agent: { source: 'https://www.mysweetimmo.com/2023/06/08/agents-immobiliers-des-honoraires-eleves-et-opaques-selon-lautorite-de-la-concurrence/', share: 0.0578 },
}

const cents = (v) => Math.round((v + Number.EPSILON) * 100) / 100

export const department = (code) => FR_RULES.departments.find(([id]) => id === code)

/** Tax on an existing home. Each part is rounded to a whole euro, as the tax office does. */
export function transferTax(price, code, { firstHome = false } = {}) {
    if (!(price > 0)) return 0
    const [, , rate, firstRate] = department(code)
    const { commune, collection } = FR_RULES.transferTax
    const own = Math.round((Math.round(price) * (firstHome ? firstRate : rate)) / 100)
    return own + Math.round(own * collection) + Math.round(Math.round(price) * commune)
}

/** Notary's fee from the legal table, before VAT. `scale` is 'sale' or 'loan'. */
export function notaryFee(scale, amount) {
    const { limits } = FR_RULES.notaryFees
    return cents(FR_RULES.notaryFees[scale].reduce((sum, rate, i) => sum + Math.max(0, Math.min(amount, limits[i]) - (limits[i - 1] ?? 0)) * rate, 0))
}

/** Adds the overseas supplement and VAT to a fee. */
export function billed(fee, code) {
    const { vat, overseas } = FR_RULES.notaryFees
    const place = overseas[code] ?? { supplement: 0, vat }
    return cents(cents(fee * (1 + place.supplement)) * (1 + place.vat))
}

export const purchaseDeed = (price, code) => (price > 0 ? billed(notaryFee('sale', price), code) : 0)
/** Contribution de sécurité immobilière, in whole euros. */
export const registrationFee = (price) => Math.round(price * FR_RULES.registration.sale)
export const notaryExtras = (code) => Math.round(billed(ESTIMATES.notaryExtras.formalities, code) + ESTIMATES.notaryExtras.expenses)

/** What Crédit Logement asks when the loan starts, and what it gives back when the loan ends. In whole euros. */
export function guaranteeCost(loan, { ownHome = true } = {}) {
    if (!(loan > 0)) return { cost: 0, refund: 0 }
    const { fund, commission: c, refund } = FR_RULES.guarantee
    const fundPart = Math.round(fund.fixed + loan * fund.share)
    const base = Math.max(c.minimum, Math.min(loan * c.share, c.step), Math.min(loan * c.highShare, c.maximum))
    return { cost: fundPart + Math.round(base * (ownHome ? 1 : c.otherHome)), refund: Math.round(fundPart * refund) }
}

/** Costs of a mortgage instead of a guarantee. The formalities are an estimate, the rest is fixed. */
export function mortgageCost(loan, code) {
    if (!(loan > 0)) return 0
    const { fixedDuty, registeredShare } = FR_RULES.mortgage
    return Math.round(billed(notaryFee('loan', loan) + ESTIMATES.notaryExtras.withMortgage, code) + fixedDuty + loan * registeredShare * FR_RULES.registration.mortgage)
}

/** Costs to release the mortgage when the home is sold before the loan ends: fee, VAT and 0.05% on the registered amount. */
export function releaseCost(loan, code) {
    if (!(loan > 0)) return 0
    const { limit, low, high } = FR_RULES.notaryFees.release
    return Math.round(billed(loan > limit ? high : low, code) + loan * FR_RULES.mortgage.registeredShare * FR_RULES.registration.mortgage)
}

// French lenders divide the yearly rate by 12.
export const frenchMonthlyRate = (annualRate) => (annualRate > 0 ? annualRate / 1200 : 0)

/** The highest fee that the law allows. None is due after a sale for a new job, a dismissal or a death. */
export function earlyRepaymentFee({ balance, monthlyRate }) {
    const { monthsOfInterest, shareOfBalance } = FR_RULES.earlyRepayment
    return balance > 0 ? cents(Math.min(balance * monthlyRate * monthsOfInterest, balance * shareOfBalance)) : 0
}

/** Total yearly cost of the loan in percent (TAEG): interest, insurance and every cost to get the loan. */
export function yearlyCost({ loan, payment, insurance = 0, costs = 0, months }) {
    const received = loan - costs
    if (!(received > 0) || !(months > 0)) return 0
    let low = 0, high = 0.05
    for (let i = 0; i < 60; i++) {
        const rate = (low + high) / 2
        const worth = ((payment + insurance) * (1 - Math.pow(1 + rate, -months))) / rate
        if (worth > received) low = rate
        else high = rate
    }
    return (Math.pow(1 + low, 12) - 1) * 100
}

export const usuryLimit = (years) => FR_RULES.usury.limits.find(({ below }) => years < below).rate

/** The highest loan with a payment, insurance included, of at most 35% of the income. Rounded down to 100 euro. */
export function maxLoanByIncome({ income, otherLoans = 0, annualRate, insuranceRate = 0, years }) {
    const room = income * FR_RULES.lending.maxDebtShare - otherLoans
    if (!(room > 0)) return 0
    const rate = frenchMonthlyRate(annualRate)
    const months = years * 12
    const perEuro = (rate > 0 ? rate / (1 - Math.pow(1 + rate, -months)) : 1 / months) + insuranceRate / 1200
    return Math.floor(room / perEuro / 100) * 100
}

/** Shares of the profit that stay untaxed after `years` full years: for income tax and for social levies. */
export function gainAllowance(years) {
    const counted = Math.min(Math.max(years - 5, 0), 16) // Years 6 to 21.
    return {
        incomeTax: years >= 22 ? 1 : counted * 0.06,
        social: years >= 30 ? 1 : counted * 0.0165 + (years >= 22 ? 0.016 : 0) + Math.max(years - 22, 0) * 0.09,
    }
}

export function surtax(gain) {
    if (gain <= FR_RULES.gain.surtaxFrom) return 0
    const { rate, smoothTo = 0, smooth = 0 } = FR_RULES.gain.surtax.find(({ to }) => gain <= to)
    return gain * rate - (smoothTo ? (smoothTo - gain) * smooth : 0)
}

/** Tax on the profit of a home that is not the main home, for one seller. */
export function gainTax({ salePrice, sellingCosts = 0, price, buyingCosts = 0, years }) {
    const { incomeTax, socialLevies, fixedBuyingCosts, fixedWorks } = FR_RULES.gain
    const paid = price + Math.max(buyingCosts, price * fixedBuyingCosts) + (years > 5 ? price * fixedWorks : 0)
    const gain = Math.max(0, salePrice - sellingCosts - paid)
    const allowance = gainAllowance(years)
    const taxed = gain * (1 - allowance.incomeTax)
    return Math.round(taxed * incomeTax + gain * (1 - allowance.social) * socialLevies + surtax(taxed))
}

/** The sale price that leaves `needed` after the tax on the profit. */
export function priceBeforeGainTax(needed, details) {
    let low = needed, high = needed * 3
    for (let i = 0; i < 60; i++) {
        const middle = (low + high) / 2
        if (middle - gainTax({ ...details, salePrice: middle }) < needed) low = middle
        else high = middle
    }
    return cents(high)
}

/** The highest interest-free loan for an existing home with renovation work. `cost` includes the work, `income` is the revenu fiscal de référence. */
export function zeroRateLoan({ cost, people, income, zone }) {
    const { familyFactor, costShareOfIncome, shares, zones } = FR_RULES.zeroRateLoan
    const row = Math.min(people, 5) - 1
    const { incomeSteps, maxCost } = zones[zone]
    const step = incomeSteps.findIndex((limit) => Math.max(income, cost / costShareOfIncome) / familyFactor[row] <= limit)
    return step < 0 ? 0 : Math.round(Math.min(cost, maxCost[row]) * shares[step])
}
