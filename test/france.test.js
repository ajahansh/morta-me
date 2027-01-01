import test from 'node:test'
import assert from 'node:assert/strict'
import { breakEven, instalment, repaymentTable } from '../src/mortgage.js'
import {
    FR_RULES, billed, earlyRepaymentFee, frenchMonthlyRate, gainAllowance, gainTax, guaranteeCost, maxLoanByIncome, mortgageCost, notaryExtras, notaryFee,
    priceBeforeGainTax, purchaseDeed, registrationFee, releaseCost, surtax, transferTax, usuryLimit, yearlyCost, zeroRateLoan,
} from '../src/countries/fr/rules.js'

const near = (a, b, margin) => assert.ok(Math.abs(a - b) <= margin, `${a} is not ${b}`)

test('transfer tax follows the department, and a first home keeps the old rate', () => {
    // Calculator of the ANIL, 29 December 2026: https://www.anil.org/outils/outils-de-calcul/frais-dacquisition-dits-frais-de-notaire/
    assert.equal(transferTax(300000, '75', { firstHome: true }), 17420)
    near(transferTax(300000, '75'), 18960, 5) // The ANIL rounds the rate to 6.32%.
    assert.equal(transferTax(200000, '974', { firstHome: true }), 11613)
    assert.equal(transferTax(200000, '36'), 10180) // 5.09006%
    assert.equal(transferTax(200000, '06'), transferTax(200000, '06', { firstHome: true }))
    assert.equal(transferTax(0, '75'), 0)
})

test('every department is in the table once', () => {
    const codes = FR_RULES.departments.map(([code]) => code)
    assert.equal(codes.length, 101)
    assert.equal(new Set(codes).size, 101)
    assert.equal(FR_RULES.departments.filter(([, , rate]) => rate === 5).length, 89)
    for (const [code, , rate, first] of FR_RULES.departments) assert.ok(rate >= first && [3.8, 4.5].includes(first), code)
})

test('notary fees match service-public.gouv.fr and the ANIL', () => {
    assert.equal(notaryFee('sale', 200000), 1995.25) // Example of service-public.gouv.fr.
    assert.equal(notaryFee('sale', 5000), 193.5)
    near(notaryFee('sale', 300000), 2794, 0.5)
    near(notaryFee('loan', 480000), 1410, 0.5)
    near(purchaseDeed(200000, '69'), 2394.3, 0.001)
    // Overseas: +36% on 1,995.25 + 850, then 8.5% VAT.
    near(billed(1995.25 + 850, '974'), 3870 + 329, 1)
    near(billed(1995.25 + 850, '973'), 3414, 1)
})

test('the total for a purchase matches the ANIL', () => {
    const total = (price, code, firstHome) => transferTax(price, code, { firstHome }) + purchaseDeed(price, code) + registrationFee(price) + notaryExtras(code)
    near(total(300000, '75', true), 22493, 2)
    near(total(200000, '67', true), 15628, 2)
    near(total(200000, '974', true), 16412, 2)
})

test('the guarantee matches the calculator of Crédit Logement', () => {
    for (const [loan, cost, refund] of [[200000, 2660, 1415], [50000, 925, null], [100000, 1620, null], [300000, 3650, null], [500000, 5530, null]]) {
        assert.equal(guaranteeCost(loan).cost, cost)
        if (refund) assert.equal(guaranteeCost(loan).refund, refund)
    }
    for (const [loan, cost, refund] of [[50000, 975, 475], [200000, 2790, 1415], [300000, 3800, 2041], [500000, 5700, 3294]]) {
        assert.deepEqual(guaranteeCost(loan, { ownHome: false }), { cost, refund })
    }
    assert.deepEqual(guaranteeCost(0), { cost: 0, refund: 0 })
})

test('a mortgage costs the legal fee, a fixed duty and 0.05%', () => {
    // (771.16 + 300) x 1.2 + 25 + 144
    assert.equal(mortgageCost(240000, '69'), 1454)
    assert.equal(releaseCost(200000, '69'), 300)
    assert.equal(releaseCost(50000, '69'), 124)
    assert.equal(mortgageCost(0, '69') + releaseCost(0, '69'), 0)
})

test('early repayment costs six months of interest, or 3% if that is lower', () => {
    assert.equal(earlyRepaymentFee({ balance: 150000, monthlyRate: 0.02 / 12 }), 1500)
    assert.equal(earlyRepaymentFee({ balance: 100000, monthlyRate: 0.08 / 12 }), 3000)
    assert.equal(earlyRepaymentFee({ balance: 0, monthlyRate: 0.01 }), 0)
})

test('the total yearly cost matches a published example, and has its own limit per duration', () => {
    // 250,000 over 25 years at 4.10%, 3,500 of costs and insurance of 0.75%: about 5.47%.
    // https://www.mysweetimmo.com/2026/12/28/credit-immobilier-taux-usure-janvier-2027/
    const payment = instalment(250000, frenchMonthlyRate(4.1), 300)
    near(yearlyCost({ loan: 250000, payment, insurance: (250000 * 0.0075) / 12, costs: 3500, months: 300 }), 5.47, 0.01)
    near(yearlyCost({ loan: 250000, payment, months: 300 }), (Math.pow(1 + 0.041 / 12, 12) - 1) * 100, 0.001)
    assert.deepEqual([9, 10, 19, 20, 25].map(usuryLimit), [4.13, 4.73, 4.73, 5.53, 5.53])
    assert.equal(yearlyCost({ loan: 0, payment: 0, months: 300 }), 0)
})

test('tax on a profit follows the examples of the tax office', () => {
    near(gainAllowance(10).incomeTax, 0.3, 1e-9)
    near(gainAllowance(10).social, 0.0825, 1e-9)
    near(gainAllowance(25).social, 0.55, 1e-9)
    assert.deepEqual([gainAllowance(5).incomeTax, gainAllowance(22).incomeTax, gainAllowance(30).social], [0, 1, 1])
    near(gainAllowance(29).social, 0.91, 1e-9)
    near(surtax(103400), 2442, 0.01)
    near(surtax(52500), 675, 0.01)
    near(surtax(61000), 1220, 0.01)
    assert.equal(surtax(50000), 0)
    // 20,000 of profit: 3,800 + 3,440.
    assert.equal(gainTax({ salePrice: 127500, price: 100000, buyingCosts: 7500, years: 3 }), 7240)
    assert.equal(gainTax({ salePrice: 100000, price: 100000, years: 3 }), 0)
})

test('the price before tax leaves the amount that is needed', () => {
    for (const years of [1, 5, 6, 15, 25]) {
        const details = { price: 300000, buyingCosts: 25000, sellingCosts: 17000, years }
        const salePrice = priceBeforeGainTax(600000, details)
        near(salePrice - gainTax({ ...details, salePrice }), 600000, 1.5)
    }
    assert.equal(priceBeforeGainTax(300000, { price: 300000, years: 1 }), 300000)
})

test('the interest-free loan matches the examples of service-public.gouv.fr', () => {
    // Zone C, two people, 30,000 of income, cost 163,000: 40% of 150,000.
    assert.equal(zeroRateLoan({ cost: 163000, people: 2, income: 30000, zone: 'C' }), 60000)
    assert.equal(zeroRateLoan({ cost: 100000, people: 1, income: 11000, zone: 'C' }), 50000)
    assert.equal(zeroRateLoan({ cost: 150000, people: 1, income: 40000, zone: 'B2' }), 0)
})

test('insurance counts only in the break-even price with interest, and the tax on both', () => {
    const table = repaymentTable(240000, frenchMonthlyRate(3.66), 300)
    const at = (extra) => breakEven({ price: 300000, buyingCosts: 0, sellingCosts: 0, table, penaltyOn: () => 0, years: 2, ...extra })
    assert.equal(at({ insurance: 42 }).withoutInterest, at({}).withoutInterest)
    near(at({ insurance: 42 }).withInterest - at({}).withInterest, 42 * 24, 0.001)
    const taxed = at({ beforeTax: (needed) => needed + 100 })
    near(taxed.withoutInterest - at({}).withoutInterest, 100, 0.001)
    near(taxed.withInterest - at({}).withInterest, 100, 0.001)
})

test('the highest loan by income stays just under 35%, insurance included', () => {
    const details = { income: 4500, otherLoans: 200, annualRate: 3.66, insuranceRate: 0.21, years: 25 }
    const loan = maxLoanByIncome(details)
    const cost = (amount) => instalment(amount, frenchMonthlyRate(3.66), 300) + (amount * 0.0021) / 12 + 200
    assert.ok(cost(loan) <= 4500 * 0.35)
    assert.ok(cost(loan + 110) > 4500 * 0.35)
    assert.equal(maxLoanByIncome({ ...details, otherLoans: 1600 }), 0)
})
