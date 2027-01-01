// Dutch rates and fees for 2027 as plain data, each with an official source and the date it applies from.
// Notaries, valuers and advisers set their own prices in the Netherlands. Those amounts are in ESTIMATES, apart from the legal ones.
export const NL_RULES = {
    checkedOn: '2026-12-29',
    year: 2027,

    // Overdrachtsbelasting. The day of the deed at the notary decides which rate applies.
    transferTax: {
        source: 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/woning/overdrachtsbelasting/tarieven_overdrachtsbelasting/het_tarief_van_de_overdrachtbelasting',
        from: '2027-01-01',
        ownHome: 0.02,
        otherHome: 0.07, // 8% until 31 December 2026.
    },

    // Startersvrijstelling: once in a lifetime, per buyer, on that buyer's share.
    // From 1 January 2028 the limit is 655,000: https://zoek.officielebekendmakingen.nl/stcrt-2026-41510.html
    exemption: {
        source: 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/woning/overdrachtsbelasting/startersvrijstelling/startersvrijstelling',
        from: '2027-01-01',
        maxValue: 615000,
        maxAge: 35,
    },

    // Registering a deed that the notary sends through KIK. Other electronic deeds cost 191.50.
    kadaster: {
        source: 'https://www.kadaster.nl/-/tarieven-kadaster-2027',
        from: '2027-01-01',
        perDeed: 109.5,
    },

    // Nationale Hypotheek Garantie. The limit counts for the home and for the loan.
    // With energy-saving work it is 530,000, which the calculator does not count.
    guarantee: {
        source: 'https://www.nhg.nl/nhg-actueel/nhg-grens-in-2027-naar-500000-euro/',
        from: '2027-01-01',
        limit: 500000,
        fee: 0.004,
    },

    // Income tax in box 1, for people who do not reach the state pension age in 2027.
    incomeTax: {
        source: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/voorlopige-aanslag/content/voorlopige-aanslag-tarieven-en-heffingskortingen',
        from: '2027-01-01',
        brackets: [
            { above: 0, rate: 0.3584 },
            { above: 39337, rate: 0.3802 },
            { above: 80819, rate: 0.495 },
        ],
        // Mortgage interest is deducted at 38.02% at most (Wet IB 2001, article 2.10).
        maxDeductionRate: 0.3802,
        // Algemene heffingskorting. It falls as income rises, so a deduction also raises this credit.
        generalCredit: { amount: 3164, above: 30910, rate: 0.0634, zeroFrom: 80819 },
        // Arbeidskorting: only decides how much tax there is left to save at a low income.
        workCredit: [
            { above: 0, base: 0, rate: 0.08273 },
            { above: 12438, base: 1029, rate: 0.30297 },
            { above: 26865, base: 5400, rate: 0.01869 },
            { above: 47784, base: 5791, rate: -0.0651 },
        ],
    },

    // Eigenwoningforfait: the amount added to income for living in your own home.
    // Staatscourant 2026, 43889, article 3.112. One page of the tax office says 4,950 for the top row. The law says 4,795.
    notionalRent: {
        source: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/koopwoning/content/hoe-werkt-eigenwoningforfait',
        law: 'https://zoek.officielebekendmakingen.nl/stcrt-2026-43889.html',
        from: '2027-01-01',
        steps: [
            { above: 0, rate: 0 },
            { above: 12500, rate: 0.001 },
            { above: 25000, rate: 0.002 },
            { above: 50000, rate: 0.0025 },
            { above: 75000, rate: 0.0035 },
        ],
        top: { above: 1370000, base: 4795, rate: 0.0235 },
        // "Hillen": the part of the forfait above the deductible costs that stays untaxed. It falls 4.8 points a year.
        // https://open.overheid.nl/overheid/openbaarmakingen/api/v0/attachment/069a9693-c0ec-4c94-ac6e-249532632171
        smallDebtRelief: 0.67067,
        smallDebtReliefDrop: 0.048,
    },

    // Loan limits: Tijdelijke regeling hypothecair krediet, articles 3 and 5.
    lending: {
        source: 'https://zoek.officielebekendmakingen.nl/stcrt-2026-38415.html',
        valueSource: 'https://www.rijksoverheid.nl/onderwerpen/huis-kopen/vraag-en-antwoord/maximaal-bedrag-lenen-koopwoning',
        from: '2027-01-01',
        maxShareOfValue: 1,
        // A lender may leave this amount out for one buyer who earns more than 31,000.
        singleExtra: { amount: 18000, above: 31000 },
        // Used for the income test when the rate is fixed for less than 10 years (AFM, first quarter of 2027).
        shortTermTestRate: 5,
        // Table 1: the share of gross income that may go to the mortgage, in tenths of a percent.
        // One row per 1,000 euro of income from 31,000. Columns: rates up to 1.5%, 2%, 2.5% ... 6.5%, and higher.
        firstIncome: 31000,
        shares: [
            '168 178 188 198 207 215 223 229 236 241 246 250',
            '174 186 197 207 216 225 234 241 248 254 259 264',
            '178 190 201 211 221 231 241 250 258 264 270 276',
            '180 190 201 211 221 231 241 250 259 268 278 286',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 190 201 211 221 231 241 250 259 268 278 287',
            '180 191 201 211 221 231 241 250 259 268 278 287',
            '181 191 201 211 221 231 241 250 259 268 278 287',
            '181 191 202 211 221 231 241 250 259 268 278 287',
            '181 192 202 212 221 231 241 250 259 268 278 287',
            '182 192 202 212 222 231 241 250 259 268 278 287',
            '182 193 203 213 222 232 241 250 259 268 278 287',
            '184 194 204 214 224 233 242 251 260 269 278 287',
            '185 196 206 216 226 235 244 253 262 271 279 287',
            '187 197 208 218 228 237 246 255 263 272 281 289',
            '188 199 210 220 230 239 248 257 265 274 282 290',
            '190 201 211 222 232 241 250 259 267 275 284 292',
            '192 203 213 224 234 243 252 261 269 277 286 294',
            '193 204 215 226 236 245 255 263 272 280 287 296',
            '195 206 217 228 238 248 257 266 274 282 289 297',
            '197 208 219 229 240 250 259 268 276 284 292 299',
            '198 209 220 231 242 251 261 270 279 287 294 301',
            '199 211 222 233 243 253 263 272 281 289 296 303',
            '201 212 223 235 245 255 265 274 283 291 299 306',
            '202 213 225 236 246 257 266 276 284 292 300 307',
            '203 215 226 237 248 258 268 277 286 294 302 309',
            '204 215 227 238 249 259 269 278 287 295 303 311',
            '204 216 228 239 249 260 270 279 288 296 304 312',
            '205 217 228 239 250 260 270 280 289 297 305 312',
            '205 217 228 240 250 261 271 280 289 298 306 313',
            '206 217 229 240 251 261 271 280 290 298 306 313',
            '206 217 229 240 251 261 271 281 290 298 306 314',
            '206 218 229 240 251 262 272 281 290 299 307 314',
            '207 218 230 241 252 262 272 281 290 299 307 315',
            '208 219 230 241 252 262 272 282 291 299 307 315',
            '208 219 230 241 252 263 273 282 291 300 308 315',
            '209 220 231 242 252 263 273 282 291 300 308 316',
            '209 220 231 242 253 263 273 283 292 300 308 316',
            '210 221 231 242 253 264 274 283 292 301 309 316',
            '211 221 232 243 253 264 274 283 292 301 309 316',
            '211 222 233 243 254 264 274 284 293 301 309 317',
            '212 223 233 243 254 264 274 284 293 301 310 317',
            '213 223 234 244 254 265 275 284 293 302 310 317',
            '213 224 235 245 255 265 275 284 294 302 310 318',
            '214 225 235 245 255 265 275 285 294 302 310 318',
            '214 225 236 246 256 266 276 285 294 303 311 318',
            '215 226 236 247 256 266 276 285 294 303 311 319',
            '215 226 237 247 257 267 276 286 295 303 311 319',
            '216 227 238 248 258 267 276 286 295 303 312 319',
            '216 227 238 248 258 268 277 286 295 304 312 319',
            '217 228 239 249 259 268 277 286 295 304 312 320',
            '217 228 239 250 259 269 278 287 295 304 312 320',
            '218 229 240 250 260 269 278 287 296 304 312 320',
            '218 229 240 251 261 270 279 288 296 305 313 320',
            '219 230 241 251 261 271 280 288 297 305 313 320',
            '219 230 241 251 262 271 280 289 297 305 313 321',
            '220 231 242 252 262 272 281 289 297 305 313 321',
            '220 231 242 252 262 272 281 290 298 306 314 321',
            '220 232 243 253 263 273 282 290 298 306 314 322',
            '221 232 243 253 263 273 282 291 299 307 314 322',
            '221 233 243 254 264 274 283 291 300 307 315 322',
            '222 233 244 254 264 274 283 292 300 308 315 322',
            '222 233 244 255 265 275 284 293 301 308 316 323',
            '223 234 245 255 265 275 284 293 301 309 316 323',
            '223 234 245 256 266 276 285 294 302 309 317 323',
            '223 235 246 256 266 276 285 294 302 310 317 324',
            '223 235 246 257 267 277 286 294 303 310 318 324',
            '223 235 247 257 267 277 286 295 303 311 318 325',
            '223 236 247 258 268 277 287 295 303 311 319 325',
            '224 236 247 258 268 278 287 296 304 312 319 326',
            '225 236 248 258 269 278 288 296 304 312 320 326',
        ],
    },
}

// Prices that no law sets, all with VAT. The visitor can replace each one.
export const ESTIMATES = {
    checkedOn: '2026-12-29',
    // Averages of published prices: 1,750 for both deeds with 207 of Kadaster fees, so about 1,550 without them.
    // https://www.degoedkoopstenotaris.nl/informatie/notariskosten gives a range of 1,150 to 2,200 or more.
    notary: { source: 'https://www.eengoedenotaris.nl/tarieven', purchaseDeed: 825, mortgageDeed: 725, low: 1150, high: 2200 },
    // 600 to 900 for a valuation on site.
    valuation: { source: 'https://www.consumentenbond.nl/huis-kopen/hoe-kies-je-een-taxateur', amount: 750, low: 600, high: 900 },
    // 2,200 to 2,800 for a first home, 2,800 to 3,400 for a next one.
    advice: { source: 'https://www.consumentenbond.nl/hypotheek/advies-en-bemiddeling', amount: 2500, low: 2200, high: 3400 },
    // 1% to 2% of the price, plus 21% VAT.
    sellingAgent: { source: 'https://www.unive.nl/hypotheek/kosten-aankoopmakelaar-of-verkoopmakelaar', share: 0.015, vat: 0.21 },
}

const cents = (v) => Math.round((v + Number.EPSILON) * 100) / 100
const rowFor = (rows, amount) => rows.filter((r) => amount > r.above).at(-1)

/** `exempt` is how many of the `buyers` use the exemption. Every buyer owns an equal share. */
export function transferTax(price, { ownHome = true, buyers = 1, exempt = 0 } = {}) {
    if (!(price > 0)) return 0
    const { ownHome: low, otherHome } = NL_RULES.transferTax
    if (!ownHome) return cents(price * otherHome)
    const free = price <= NL_RULES.exemption.maxValue ? Math.min(exempt, buyers) / buyers : 0
    return cents(price * low * (1 - free))
}

export const guaranteePossible = (price, loan) => loan > 0 && price <= NL_RULES.guarantee.limit && loan <= NL_RULES.guarantee.limit
export const guaranteeFee = (loan) => cents(loan * NL_RULES.guarantee.fee)

export const kadasterFees = (loan) => (loan > 0 ? 2 : 1) * NL_RULES.kadaster.perDeed

export const sellingAgentEstimate = (price) => cents(price * ESTIMATES.sellingAgent.share * (1 + ESTIMATES.sellingAgent.vat))

// Dutch lenders divide the yearly rate by 12.
export const dutchMonthlyRate = (annualRate) => (annualRate > 0 ? annualRate / 1200 : 0)

/** The highest loan by income, for a rate that is fixed for 10 years or more, without other debts. */
export function maxLoanByIncome(incomes, annualRate, years = 30) {
    const { shares, firstIncome, singleExtra } = NL_RULES.lending
    const income = incomes.reduce((sum, v) => sum + v, 0)
    if (!(income > 0)) return 0
    const row = Math.min(Math.max(Math.floor((income - firstIncome) / 1000), 0), shares.length - 1)
    const column = Math.min(Math.max(Math.ceil(Math.round((annualRate - 1.5) * 1000) / 500), 0), 11)
    const perMonth = (income * Number(shares[row].split(' ')[column])) / 1000 / 12
    const rate = dutchMonthlyRate(annualRate)
    const months = Math.min(years, 30) * 12
    const loan = rate > 0 ? (perMonth * (1 - Math.pow(1 + rate, -months))) / rate : perMonth * months
    const single = incomes.filter((v) => v > 0).length === 1 && income > singleExtra.above
    return Math.floor(loan + (single ? singleExtra.amount : 0))
}

/** Eigenwoningforfait for one year. `value` is the WOZ value. */
export function notionalRent(value) {
    const { steps, top } = NL_RULES.notionalRent
    if (value > top.above) return cents(top.base + (value - top.above) * top.rate)
    return value > 0 ? Math.floor(value * rowFor(steps, value).rate + 1e-6) : 0
}

function workCredit(income) {
    const row = income > 0 && rowFor(NL_RULES.incomeTax.workCredit, income)
    return row ? Math.max(0, row.base + (income - row.above) * row.rate) : 0
}

// Tax of one person in box 1, after the credits. `home` is what the home adds to (or takes from) the income,
// `costs` the deducted interest and loan costs within it.
function personalTax(salary, home = 0, costs = 0) {
    const { brackets, maxDeductionRate, generalCredit } = NL_RULES.incomeTax
    const income = Math.max(0, salary + home)
    const top = brackets.at(-1)
    const tax = brackets.reduce((sum, { above, rate }, i) => sum + Math.max(0, Math.min(income, brackets[i + 1]?.above ?? Infinity) - above) * rate, 0)
    // Article 2.10, paragraph 2: costs deducted from income in the top bracket count at the lower rate.
    const correction = (top.rate - maxDeductionRate) * Math.min(costs, Math.max(0, salary + home + costs - top.above))
    const credit = income >= generalCredit.zeroFrom ? 0 : Math.max(0, generalCredit.amount - Math.max(0, income - generalCredit.above) * generalCredit.rate)
    return Math.max(0, tax + correction - credit - workCredit(salary))
}

/**
 * How much less income tax a household pays in one year because of its home. Negative when the home costs tax.
 * Two people who own the home together may split the result as they like, so this takes the split that saves most.
 */
export function yearlyTaxRelief({ incomes, value, costs, year = NL_RULES.year }) {
    const { smallDebtRelief, smallDebtReliefDrop } = NL_RULES.notionalRent
    const rent = notionalRent(value)
    const untaxed = Math.max(0, smallDebtRelief - smallDebtReliefDrop * (year - NL_RULES.year))
    const home = rent > costs ? (rent - costs) * (1 - untaxed) : rent - costs
    const without = incomes.reduce((sum, income) => sum + personalTax(income), 0)
    const withHome = (share) => incomes.reduce((sum, income, i) => {
        const part = i ? 1 - share : share
        return sum + personalTax(income, home * part, costs * part)
    }, 0)
    if (incomes.length < 2) return cents(without - withHome(1))
    // Tax is a broken line, so the best split is at one of its corners.
    const { brackets, generalCredit } = NL_RULES.incomeTax
    const shares = Array.from({ length: 21 }, (_, i) => i / 20)
    incomes.forEach((income, i) => {
        for (const limit of [...brackets.map((b) => b.above), generalCredit.above]) {
            for (const slope of [home, home + costs]) {
                const share = (limit - income) / slope
                if (share > 0 && share < 1) shares.push(i ? 1 - share : share)
            }
        }
    })
    return cents(without - Math.min(...shares.map(withHome)))
}

/**
 * Tax relief per year of the loan, with the rules of 2027 and an unchanged income and home value.
 * `once` is the extra relief in the first year for the costs of getting the loan.
 */
export function taxReliefPerYear({ incomes, value, table, loanCosts = 0 }) {
    const interest = []
    for (const row of table) {
        const i = Math.floor((row.month - 1) / 12)
        interest[i] = (interest[i] ?? 0) + row.interest
    }
    const perYear = interest.map((costs, i) => yearlyTaxRelief({ incomes, value, costs, year: NL_RULES.year + i }))
    const once = perYear.length ? cents(yearlyTaxRelief({ incomes, value, costs: interest[0] + loanCosts }) - perYear[0]) : 0
    return { perYear, once }
}

// Lenders usually ask no fee when the home is sold (AFM guidance of 20 March 2017, page 4).
// Repaying early without selling can cost the lender's real loss, which nobody can know in advance.
export const EARLY_REPAYMENT = { source: 'https://www.afm.nl/~/profmedia/files/wet-regelgeving/beleidsuitingen/leidraden/vervroegd-aflossen.pdf' }
export const earlyRepaymentFee = () => 0
