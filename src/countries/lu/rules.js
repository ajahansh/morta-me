// Luxembourg rates and fees as plain data, each with an official source and the date it
// applies from. Nothing here is borrowed from another country.
export const LU_RULES = {
    checkedOn: '2026-12-29',

    // Duties on buying an existing home. The rate and the credit follow the date of the notarial deed.
    purchase: {
        source: 'https://pfi.public.lu/fr/citoyen/enregistrement/tarif.html',
        registration: 0.06,
        // https://pfi.public.lu/fr/citoyen/hypotheques.html
        transcription: 0.01,
        // Luxembourg City adds half of the registration duty. Homes bought with the tax credit,
        // single-family houses and "maisons de rapport" are exempt:
        // https://pfi.public.lu/fr/citoyen/enregistrement/surtaxe.html
        // https://www.chambre-immobiliere.lu/faq-questions-immobilier/
        citySurcharge: 0.5,
    },

    // "Bëllegen Akt": a lifetime credit per buyer, for a home the buyer lives in for at least 2 years.
    // Law of 18 December 2026, Mémorial A 676 of 21 December 2026.
    taxCredit: {
        source: 'https://guichet.public.lu/fr/citoyens/fiscalite/immobilier/achat-vente-donation/credit-impot-actes-notaries.html',
        from: '2026-07-16',
        perBuyer: 45000,
        minimumDuty: 100,
        minYearsLivedIn: 2,
    },

    // Fee scales 5 (loan) and 7 (sale) of the regulation of 24 July 1971, as replaced on 9 October 1984.
    // The slices are still written in francs in the law. The 2001 regulation only made the
    // counting unit one euro. The 1971 percentages are no longer in force.
    notaryFees: {
        source: 'https://data.legilux.public.lu/filestore/eli/etat/leg/memorial/1984/a95/fr/pdf/eli-etat-leg-memorial-1984-a95-fr-pdf.pdf',
        euroSource: 'https://data.legilux.public.lu/eli/etat/leg/rgd/2001/08/01/n15/jo',
        francsPerEuro: 40.3399,
        sliceWidths: [150e3, 150e3, 400e3, 300e3, 2e6, 3e6, 4e6, 40e6, 50e6],
        sale: { minimum: 4000, percent: [4, 2, 1.5, 0.8, 0.6, 0.5, 0.3, 0.1, 0.05] },
        loan: { minimum: 2500, percent: [2.5, 1.75, 1, 0.5, 0.35, 0.25, 0.2, 0.05, 0.01] },
        // Highest fee for releasing the mortgage, for example when selling.
        releaseMaximum: 3000,
        // Standard rate: https://pfi.public.lu/fr/professionnel/tva/logement.html
        vat: 0.17,
    },

    // Duties on the loan deed, on the amount borrowed.
    loanDeed: {
        source: 'https://pfi.public.lu/fr/citoyen/enregistrement/tarif.html',
        registration: 0.0024,
        // https://pfi.public.lu/fr/citoyen/hypotheques.html
        inscription: 0.0005,
    },

    // Consumer Code, article L. 226-20. The cap needs 2 years of living in the home without a break.
    earlyRepayment: {
        source: 'https://www.cssf.lu/fr/contrats-credit-immobilier/',
        maxMonthsOfInterest: 6,
        cappedAmount: 450000,
        minYearsLivedIn: 2,
    },

    // Interest that an owner-occupier can deduct from taxable income, per year and per household
    // member (taxpayer, jointly taxed partner, each child with a tax reduction).
    // Year 0 is the calendar year in which the home becomes available.
    interestDeduction: {
        source: 'https://impotsdirects.public.lu/fr/az/h/habit_pers.html',
        from: '2024-01-01',
        caps: [
            { fromYear: 0, cap: Infinity },
            { fromYear: 2, cap: 4000 },
            { fromYear: 6, cap: 3000 },
            { fromYear: 11, cap: 2000 },
        ],
    },
}

const cents = (v) => Math.round((v + Number.EPSILON) * 100) / 100

// Duties on the purchase deed. `creditUsed` is what the buyers together used on earlier homes.
export function purchaseDuties(price, { ownHome = true, buyers = 1, creditUsed = 0, citySurcharge = false } = {}) {
    if (!(price > 0)) return { duties: 0, credit: 0, due: 0 }
    const { registration, transcription, citySurcharge: surcharge } = LU_RULES.purchase
    const { perBuyer, minimumDuty } = LU_RULES.taxCredit
    const registrationDuty = cents(price * registration)
    const extra = citySurcharge && !ownHome ? cents(registrationDuty * surcharge) : 0
    const duties = cents(registrationDuty + cents(price * transcription) + extra)
    const available = ownHome ? Math.max(0, perBuyer * buyers - creditUsed) : 0
    const due = Math.max(Math.min(minimumDuty, duties), cents(duties - available))
    return { duties, credit: cents(duties - due), due }
}

export function notaryFee(scale, amount) {
    if (!(amount > 0)) return 0
    const { francsPerEuro, sliceWidths } = LU_RULES.notaryFees
    const { minimum, percent } = LU_RULES.notaryFees[scale]
    let rest = Math.ceil(amount) * francsPerEuro
    let francs = 0
    sliceWidths.forEach((width, i) => {
        const part = Math.min(rest, width)
        francs += (part * percent[i]) / 100
        rest -= part
    })
    return cents(Math.max(francs, minimum) / francsPerEuro)
}

const withVat = (fee) => cents(fee + cents(fee * LU_RULES.notaryFees.vat))

// Notary's fee for the purchase deed, with VAT. Copies and searches are billed on top and have no public tariff.
export const purchaseDeedCosts = (price) => withVat(notaryFee('sale', price))

// Loan deed: fee with VAT, registration duty and mortgage inscription.
export function mortgageDeedCosts(loan) {
    if (!(loan > 0)) return 0
    const { registration, inscription } = LU_RULES.loanDeed
    return cents(withVat(notaryFee('loan', loan)) + cents(loan * registration) + cents(loan * inscription))
}

export const mortgageReleaseMaximum = () =>
    withVat(cents(LU_RULES.notaryFees.releaseMaximum / LU_RULES.notaryFees.francsPerEuro))

// Luxembourg banks use both methods: 'twelfth' (BIL) and 'equivalent' (Banque de Luxembourg).
export function luxembourgMonthlyRate(annualRate, method = 'twelfth') {
    if (!(annualRate > 0)) return 0
    return method === 'equivalent' ? Math.pow(1 + annualRate / 100, 1 / 12) - 1 : annualRate / 1200
}

// Early repayment: the highest fee the law allows for an own home, six months of interest.
// The law sets no fixed amount for what is repaid above €450,000, nor in the first two years of living there.
// The fee then depends on the bank's loss, which nobody can know in advance, so we count six months there too.
export const earlyRepaymentFee = ({ balance, monthlyRate }) =>
    (balance > 0 ? cents(balance * monthlyRate * LU_RULES.earlyRepayment.maxMonthsOfInterest) : 0)

export const earlyRepaymentIsCapped = ({ balance, years }) =>
    balance <= LU_RULES.earlyRepayment.cappedAmount && years >= LU_RULES.earlyRepayment.minYearsLivedIn

// Selling within two years means paying the tax credit back. Legal interest comes on top and is not counted.
export const creditToRepay = (credit, years) => (years < LU_RULES.taxCredit.minYearsLivedIn ? credit : 0)

export function deductibleInterest(interestPaid, year, householdMembers = 1) {
    const { cap } = LU_RULES.interestDeduction.caps.filter((c) => c.fromYear <= year).at(-1)
    return cents(Math.min(interestPaid, cap * householdMembers))
}
