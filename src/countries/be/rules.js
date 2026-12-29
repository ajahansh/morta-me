// Belgian rates and fees as plain data. Every entry has an official source and the date
// it applies from. To change a rule, add a new entry with its own `from` date.
export const BE_RULES = {
    checkedOn: '2026-12-22',

    // Registration duties. The rate follows the date of the sales agreement (compromis).
    registration: {
        flandersOwnHome: {
            source: 'https://www.vlaamsparlement.be/nl/parlementaire-documenten/parlementaire-initiatieven/2103972',
            // The two versions of article 2.9.4.2.11 in the Flemish Codex:
            // https://codex.opendata.api.vlaanderen.be/api/WetgevingArtikelVersie/1536907 (2%)
            // https://codex.opendata.api.vlaanderen.be/api/WetgevingArtikelVersie/1555788 (3%)
            versions: [
                { from: '2025-01-01', rate: 0.02 },
                { from: '2027-01-01', rate: 0.03 },
            ],
            // Reduction for a modest home. Price caps include charges paid by the buyer.
            modest: {
                source: 'https://codex.opendata.api.vlaanderen.be/api/WetgevingArtikelVersie/1521176',
                reduction: 1867,
                maxPrice: 220000,
                maxPriceCoreCity: 240000,
            },
        },
        flandersOther: {
            source: 'https://codex.opendata.api.vlaanderen.be/api/WetgevingArtikelVersie/1439911',
            versions: [{ from: '2022-01-01', rate: 0.12 }],
        },
        brusselsOwnHome: {
            source: 'https://be.brussels/en/taxes-finances/taxes/property-related-taxes/registration-duties/abatement',
            versions: [{ from: '2023-04-01', rate: 0.125, exempt: 200000, exemptMaxPrice: 600000 }],
        },
        brusselsOther: {
            source: 'https://be.brussels/en/taxes-finances/taxes/property-related-taxes/registration-duties/abatement',
            versions: [{ from: '2023-04-01', rate: 0.125 }],
        },
        walloniaOwnHome: {
            source: 'https://www.notaire.be/immobilier/les-droits-denregistrement-abattements-et-taux-reduits/droits-denregistrement-en-region-wallonne',
            versions: [{ from: '2025-01-01', rate: 0.03 }],
        },
        walloniaOther: {
            source: 'https://www.notaire.be/immobilier/les-droits-denregistrement-abattements-et-taux-reduits/droits-denregistrement-en-region-wallonne',
            versions: [{ from: '2025-01-01', rate: 0.125 }],
        },
    },

    // Notary fee scales G, Gbis, J and Jbis: a fixed part, then a percentage per slice.
    // The "own" scales apply to an only own home.
    notaryFees: {
        // These fees follow the price index every two years. The next change is on 1 January 2028 (data/be/sources.json has a reminder).
        source: 'https://www.notaire.be/sites/default/files/files/2026-07/20260630%20-%20Tariefbesluit%20geconsolideerde%20versie%20FR.pdf',
        from: '2026-01-01',
        sliceWidths: [7500, 10000, 12500, 15495, 18595, 186005, 249905, Infinity],
        purchase: { fixed: 285, percent: [2.5, 2.5, 1.75, 1.71, 1.14, 0.57, 0.2, 0.2] },
        purchaseOwn: { fixed: 257, percent: [2.5, 2.5, 2, 1.5, 0.5, 0.485, 0.3, 0.2] },
        loan: { fixed: 285, percent: [0.75, 0.65, 0.5, 0.4, 0.4, 0.228, 0.046, 0.046] },
        loanOwn: { fixed: 0, percent: [1.368, 1.094, 0.73, 0.547, 0.365, 0.182, 0.036, 0.036] },
    },

    // Other deed costs, as used by the official notary calculators.
    deeds: {
        source: 'https://www.notaire.be/calculateurs',
        from: '2026-01-01',
        vat: 0.21,
        annexDuty: 100,
        writingDuty: 100,
        purchase: { adminFee: 855, disbursements: 309, transcription: 285 },
        // Second deed for the same purchase, so the lower administrative fee applies.
        loan: {
            adminFee: 627,
            disbursements: 55,
            accessories: 0.10,
            registrationDuty: 0.01,
            mortgageDuty: 0.003,
            inscriptionFee: { upTo: 300000, low: 270, high: 1160 },
        },
    },

    earlyRepayment: {
        source: 'https://www.wikifin.be/nl/woning-en-hypothecaire-lening/hypothecaire-lening/vervroegde-stopzetting-van-je-hypothecair-1',
        maxMonthsOfInterest: 3,
    },
}

/** At most three months of interest on what is repaid early. */
export const earlyRepaymentFee = ({ balance, monthlyRate }) => cents(balance * monthlyRate * BE_RULES.earlyRepayment.maxMonthsOfInterest)

const cents = (v) => Math.round((v + Number.EPSILON) * 100) / 100

// The version in force on an ISO date (YYYY-MM-DD).
export function ruleOn(versions, date) {
    return versions.filter((v) => v.from <= date).at(-1) ?? versions[0]
}

export function registrationDuty(regime, price, date, { coreCity = false } = {}) {
    const rule = BE_RULES.registration[regime]
    const { rate, exempt = 0, exemptMaxPrice = 0 } = ruleOn(rule.versions, date)
    const taxable = price <= exemptMaxPrice ? Math.max(0, price - exempt) : price
    let duty = taxable * rate
    if (rule.modest) {
        const cap = coreCity ? rule.modest.maxPriceCoreCity : rule.modest.maxPrice
        if (price <= cap) duty = Math.max(0, duty - rule.modest.reduction)
    }
    return cents(duty)
}

export function notaryFee(scale, amount) {
    const { sliceWidths } = BE_RULES.notaryFees
    const { fixed, percent } = BE_RULES.notaryFees[scale]
    let rest = Math.round(amount)
    let fee = fixed
    sliceWidths.forEach((width, i) => {
        const part = Math.min(rest, width)
        fee += (part * percent[i]) / 100
        rest -= part
    })
    return cents(fee)
}

// Purchase deed without the registration duty.
export function purchaseDeedCosts(price, ownHome) {
    if (price <= 0) return 0
    const { vat, annexDuty, writingDuty, purchase } = BE_RULES.deeds
    const taxed = notaryFee(ownHome ? 'purchaseOwn' : 'purchase', price)
        + purchase.adminFee + purchase.disbursements + writingDuty
    return cents(taxed + cents(taxed * vat) + annexDuty + purchase.transcription)
}

// Mortgage deed for a full mortgage, signed together with the purchase deed.
export function mortgageDeedCosts(loanAmount, ownHome) {
    if (loanAmount <= 0) return 0
    const { vat, annexDuty, writingDuty, loan } = BE_RULES.deeds
    const secured = loanAmount * (1 + loan.accessories)
    const taxed = notaryFee(ownHome ? 'loanOwn' : 'loan', loanAmount)
        + loan.adminFee + loan.disbursements + writingDuty
    const inscription = secured <= loan.inscriptionFee.upTo ? loan.inscriptionFee.low : loan.inscriptionFee.high
    return cents(taxed + cents(taxed * vat) + annexDuty + inscription
        + cents(secured * loan.registrationDuty) + cents(secured * loan.mortgageDuty))
}
