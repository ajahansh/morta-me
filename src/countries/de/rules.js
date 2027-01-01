// German rates and fees as plain data, each with a source and the date it applies from.
// Nothing here is borrowed from another country. Amounts that no rule fixes are in ESTIMATES.
export const DE_RULES = {
    checkedOn: '2027-01-01',

    // Grunderwerbsteuer. Each state sets its own rate. The day of the notarised contract decides which rate applies.
    transferTax: {
        source: 'https://www.finanztip.de/grunderwerbsteuer/', // Checked against https://www.finanz-tools.de/grunderwerbsteuer/bundeslaender-tabelle
        lawSource: 'https://www.gesetze-im-internet.de/grestg_1983/__11.html', // Rounded down to a whole euro.
        // Code, German name, rate in percent, in force since.
        states: [
            ['BW', 'Baden-Württemberg', 5, '2011-11-05'], ['BY', 'Bayern', 3.5, '1997-01-01'], ['BE', 'Berlin', 6, '2014-01-01'],
            ['BB', 'Brandenburg', 6.5, '2015-07-01'], ['HB', 'Bremen', 5.5, '2025-07-01'], ['HH', 'Hamburg', 5.5, '2023-01-01'],
            ['HE', 'Hessen', 6, '2014-08-01'], ['MV', 'Mecklenburg-Vorpommern', 6, '2019-07-01'], ['NI', 'Niedersachsen', 5, '2014-01-01'],
            ['NW', 'Nordrhein-Westfalen', 6.5, '2015-01-01'], ['RP', 'Rheinland-Pfalz', 5, '2012-03-01'], ['SL', 'Saarland', 6.5, '2015-01-01'],
            ['SN', 'Sachsen', 5.5, '2023-01-01'], ['ST', 'Sachsen-Anhalt', 5, '2012-03-01'], ['SH', 'Schleswig-Holstein', 6.5, '2014-01-01'],
            ['TH', 'Thüringen', 5, '2024-01-01'],
        ],
    },

    // GNotKG, § 34 and table B: 15 euro up to a value of 500, then `add` for each started `step`.
    // The amounts have been the same since 1 August 2013. The numbers in the comments are those of the fee list (annex 1).
    fees: {
        source: 'https://www.gesetze-im-internet.de/gnotkg/anlage_2.html',
        listSource: 'https://www.gesetze-im-internet.de/gnotkg/anlage_1.html',
        steps: [
            { to: 2000, step: 500, add: 4 }, { to: 10000, step: 1000, add: 6 }, { to: 25000, step: 3000, add: 8 },
            { to: 50000, step: 5000, add: 10 }, { to: 200000, step: 15000, add: 27 }, { to: 500000, step: 30000, add: 50 },
            { to: 5e6, step: 50000, add: 80 }, { to: 1e7, step: 200000, add: 130 }, { to: 2e7, step: 250000, add: 150 },
            { to: 3e7, step: 500000, add: 280 }, { to: Infinity, step: 1e6, add: 120 },
        ],
        vat: 0.19,
        sale: { deed: 2, execution: 0.5, supervision: 0.5, data: 0.1 }, // 21100, 22110, 22200, 22115
        charge: { deed: 1, data: 0.2 }, // 21200, 22114
        dataMaximum: 125,
        post: 20, // 32005: 20% of the fees, at most 20 euro.
        register: { notice: 0.5, noticeRemoval: 25, owner: 1, charge: 1 }, // 14150, 14152, 14110, 14121
        release: 0.5, // To remove the land charge: 24102 at the notary and 14140 at the land registry.
    },

    // BGB, §§ 489, 490 and 502.
    loan: {
        source: 'https://www.gesetze-im-internet.de/bgb/__489.html',
        feeSource: 'https://www.gesetze-im-internet.de/bgb/__502.html',
        freeAfterMonths: 126, // Ten years after the full payout, plus six months of notice.
    },

    // BGB, §§ 656c and 656d: a buyer never pays more than the seller.
    agent: { source: 'https://www.gesetze-im-internet.de/bgb/__656c.html' },

    // EStG, § 23. The exemption for a sale after a divorce came with the Jahressteuergesetz 2026, in force since 23 December 2026.
    gain: { source: 'https://www.gesetze-im-internet.de/estg/__23.html', freeAfterYears: 10, freeBelow: 1000, depreciation: 0.02 },

    // KfW 308 "Jung kauft Alt": amounts since 3 August 2026.
    familyLoan: {
        source: 'https://www.kfw.de/308',
        amounts: [140000, 160000, 180000], // For 1, 2 and 3 or more children.
        income: 90000,
        incomePerChild: 10000, // For each child after the first.
    },
    ownerLoan: { source: 'https://www.kfw.de/124', amount: 100000 },
    hesse: { source: 'https://finanzen.hessen.de/sites/finanzen.hessen.de/files/2025-08/hessengeld-fragen_und_antworten_barrierefrei-stand_august_2025.pdf', perBuyer: 10000, perChild: 5000, maxBuyers: 2 },
}

// Nobody fixes these amounts. Visitors can change most of them.
export const ESTIMATES = {
    checkedOn: '2026-12-29',
    // Median commission of buyers in most states, VAT included.
    agent: { source: 'https://www.haufe.de/immobilien/wirtschaft-politik/maklerrecht-bestellerprinzip-beim-kauf-von-immobilien_84342_489726.html', share: 3.57 },
    // Copies of the deeds, at 0.15 euro per page (32001).
    copies: { sale: 15, charge: 6 },
    // Many banks advise at most 40% of the net income.
    lending: { source: 'https://www.verbraucherzentrale.de/wissen/geld-versicherungen/bau-und-immobilienfinanzierung/baufinanzierung-wie-viel-haus-kann-ich-mir-leisten-5822', maxShare: 0.4 },
    // Banks reinvest an early repayment in mortgage bonds. Yields in percent for 1 to 11 years, on 28 December 2026.
    // Series BBSIS.D.I.ZST.ZI.EUR.S122.B.A100.R10XX.R.A.A._Z._Z.A for 10 years, and the same for the other years.
    bondYields: { source: 'https://www.bundesbank.de/en/statistics/money-and-capital-markets/interest-rates-and-yields/daily-term-structure-on-pfandbriefe-651580', day: '2026-12-28', perYear: [3.40, 3.44, 3.46, 3.49, 3.54, 3.60, 3.66, 3.72, 3.77, 3.82, 3.86] },
    // What banks deduct for the risk and work they no longer have: most often 0.06% a year, and 30 euro a year on average.
    saved: { source: 'https://www.vzbv.de/sites/default/files/downloads/2019/12/19/19-11-21_marktwaechteruntersuchung_vorfalligkeitsentschadigung.pdf', risk: 0.0006, work: 30 },
    buildingShare: 75, // Share of the price for the building. The land cannot be depreciated.
    taxRate: 42,
}

const cents = (v) => Math.round((v + Number.EPSILON) * 100) / 100

export const state = (code) => DE_RULES.transferTax.states.find(([id]) => id === code)

/** Tax on the price without movable things such as a kitchen, rounded down to a whole euro. */
export function transferTax(price, code, movables = 0) {
    const taxed = Math.max(0, price - movables)
    return Math.floor((taxed * state(code)[2]) / 100 + 1e-6)
}

/** One full fee ("1,0") of table B. */
export function fullFee(value) {
    if (!(value > 0)) return 0
    let fee = 15
    let from = 500
    for (const { to, step, add } of DE_RULES.fees.steps) {
        if (value <= from) break
        fee += Math.ceil((Math.min(value, to) - from) / step) * add
        from = to
    }
    return fee
}

const part = (value, share) => cents(fullFee(value) * share)
const withVat = (v) => cents(v * (1 + DE_RULES.fees.vat))
const data = (value, share) => Math.min(part(value, share), DE_RULES.fees.dataMaximum)

/** Notary (VAT included) and land registry for the purchase itself. */
export function purchaseDeed(price) {
    if (!(price > 0)) return { notary: 0, register: 0 }
    const { sale, register, post } = DE_RULES.fees
    return {
        notary: withVat(part(price, sale.deed) + part(price, sale.execution) + part(price, sale.supervision) + data(price, sale.data) + post + ESTIMATES.copies.sale),
        register: cents(part(price, register.notice) + part(price, register.owner) + register.noticeRemoval),
    }
}

/** Notary (VAT included) and land registry for the land charge ("Grundschuld") that secures the loan. */
export function chargeDeed(loan) {
    if (!(loan > 0)) return { notary: 0, register: 0 }
    const { charge, register, post } = DE_RULES.fees
    return { notary: withVat(part(loan, charge.deed) + data(loan, charge.data) + post + ESTIMATES.copies.charge), register: part(loan, register.charge) }
}

/** What the seller pays to remove the land charge. */
export function releaseCost(loan) {
    if (!(loan > 0)) return 0
    const fee = part(loan, DE_RULES.fees.release)
    return cents(withVat(fee + Math.min(fee * 0.2, DE_RULES.fees.post)) + fee)
}

export const sum = ({ notary, register }) => cents(notary + register)

const bondYield = (years, shift) => {
    const { perYear } = ESTIMATES.bondYields
    const at = Math.min(Math.max(years, 1), perYear.length) - 1
    const low = Math.floor(at)
    return (perYear[low] + ((perYear[low + 1] ?? perYear[low]) - perYear[low]) * (at - low) + shift) / 100
}

/**
 * Estimate of the early repayment charge ("Vorfälligkeitsentschädigung") after `years`, with the method that the courts accept:
 * what the bank would still receive until the loan can end, at today's value of mortgage bonds, less what is still owed.
 * `shift` changes the yields of today, in percentage points.
 */
export function earlyRepaymentFee({ table, fixedYears, years, shift = 0 }) {
    const month = years * 12
    const end = Math.min(fixedYears * 12, DE_RULES.loan.freeAfterMonths, table.length)
    const owed = table[month - 1]?.balance ?? 0
    if (month >= end || !(owed > 0)) return 0
    let worth = 0
    let balance = owed
    for (const row of table.slice(month, end)) {
        const time = (row.month - month) / 12
        const received = row.payment + (row.month === end ? row.balance : 0) - (balance * ESTIMATES.saved.risk + ESTIMATES.saved.work) / 12
        worth += received / Math.pow(1 + bondYield(time, shift), time)
        balance = row.balance
    }
    return cents(Math.max(0, worth - owed))
}

/** The highest loan with a payment of at most 40% of the income. Rounded down to 100 euro. */
export function maxLoanByIncome({ income, rate, startRepayment }) {
    if (!(income > 0) || !(rate + startRepayment > 0)) return 0
    return Math.floor((income * ESTIMATES.lending.maxShare * 1200) / (rate + startRepayment) / 100) * 100
}

/** Income tax on the profit of a home that was let. Depreciation makes the profit larger. */
export function gainTax({ salePrice, sellingCosts = 0, price, buyingCosts = 0, buildingShare, years, taxRate }) {
    const { freeAfterYears, freeBelow, depreciation } = DE_RULES.gain
    if (years >= freeAfterYears) return 0
    const paid = price + buyingCosts
    const depreciated = (paid * buildingShare / 100) * depreciation * years
    const gain = salePrice - sellingCosts - (paid - depreciated)
    return gain < freeBelow ? 0 : Math.round((gain * taxRate) / 100)
}

/** The sale price that leaves `needed` after the tax on the profit. */
export function priceBeforeGainTax(needed, details) {
    let low = needed, high = needed * 3
    if (gainTax({ ...details, salePrice: needed }) === 0) return needed
    for (let i = 0; i < 60; i++) {
        const middle = (low + high) / 2
        if (middle - gainTax({ ...details, salePrice: middle }) < needed) low = middle
        else high = middle
    }
    return cents(high)
}

/** Hessengeld: a grant for a first own home in Hesse, never more than the transfer tax. */
export function hesseGrant({ price, buyers, children }) {
    const { perBuyer, perChild, maxBuyers } = DE_RULES.hesse
    return Math.min(transferTax(price, 'HE'), Math.min(buyers, maxBuyers) * perBuyer + children * perChild)
}
