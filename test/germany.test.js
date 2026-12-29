import test from 'node:test'
import assert from 'node:assert/strict'
import { fixedPeriodTable } from '../src/mortgage.js'
import {
    DE_RULES, chargeDeed, earlyRepaymentFee, fullFee, gainTax, hesseGrant, maxLoanByIncome, priceBeforeGainTax, purchaseDeed, releaseCost, transferTax,
} from '../src/countries/de/rules.js'

const near = (a, b, margin) => assert.ok(Math.abs(a - b) <= margin, `${a} is not ${b}`)
const loan = (amount, changes) => fixedPeriodTable(amount, { rate: 4, startRepayment: 2, fixedMonths: 120, laterRate: 4, ...changes })

test('transfer tax: every state once, rounded down, without movable things', () => {
    const { states } = DE_RULES.transferTax
    assert.equal(new Set(states.map(([code]) => code)).size, 16)
    assert.deepEqual([transferTax(400000, 'BY'), transferTax(400000, 'HB'), transferTax(400000, 'NW')], [14000, 22000, 26000])
    assert.equal(transferTax(333333, 'NW'), 21666) // 21,666.645
    assert.equal(transferTax(400000, 'NW', 10000), 25350)
    assert.equal(transferTax(0, 'NW'), 0)
})

test('the full fee follows table B of the GNotKG', () => {
    const table = { 500: 15, 1000: 19, 2000: 27, 10000: 75, 25000: 115, 50000: 165, 110000: 273, 200000: 435, 230000: 485, 320000: 635, 410000: 785, 500000: 935, 550000: 1015, 1000000: 1735, 1500000: 2535, 3000000: 4935 }
    for (const [value, fee] of Object.entries(table)) assert.equal(fullFee(Number(value)), fee, value)
    assert.equal(fullFee(200001), 485)
})

test('notary and land registry match a published bill, to the cent', () => {
    // 400,000 with a land charge of 320,000: https://eigenheim-finanzierung.de/rechner/notarkostenrechner/
    assert.deepEqual(purchaseDeed(400000), { notary: 2937.52, register: 1202.5 })
    assert.deepEqual(chargeDeed(320000), { notary: 935.34, register: 635 })
    assert.deepEqual([purchaseDeed(0).notary, chargeDeed(0).notary, releaseCost(0)], [0, 0, 0])
    // 200,000: 217.50 each for the notary and the registry, before VAT and postage.
    near(releaseCost(200000), (217.5 + 20) * 1.19 + 217.5, 0.01)
})

test('the payment is the rate plus the first repayment', () => {
    // 300,000 at 3.58% and 4.03%: https://aktiencheck.de/artikel/bauzinsen-aktuell-kw-50-2026
    assert.equal(loan(300000, { rate: 3.58 })[0].payment, 1395)
    assert.equal(loan(300000, { rate: 4.03 })[0].payment, 1507.5)
})

test('the remaining debt matches the formula, and the loan is repaid in full', () => {
    const rows = loan(320000)
    const growth = Math.pow(1 + 0.04 / 12, 120)
    near(rows[119].balance, 320000 * growth - 1600 * ((growth - 1) / (0.04 / 12)), 0.5)
    assert.equal(rows.at(-1).balance, 0)
    near(rows.reduce((all, row) => all + row.capital, 0), 320000, 0.01)
    assert.equal(rows.length, 331)
    near(rows[120].payment, 1600, 5) // The same rate afterwards: only the smaller last payment is spread out.
})

test('a later rate changes the payment, not the end date', () => {
    const rows = loan(320000, { laterRate: 6 })
    assert.equal(rows.length, 331)
    assert.ok(rows[120].payment > 1850 && rows[120].payment < 1950, String(rows[120].payment))
    assert.equal(rows.at(-1).balance, 0)
})

test('extra repayments lower the debt, and strange inputs end', () => {
    const more = loan(320000, { extra: 5000 })
    near(loan(320000)[119].balance - more[119].balance, 5000 * ((Math.pow(1 + 0.04 / 12, 120) - 1) / (Math.pow(1 + 0.04 / 12, 12) - 1)), 0.5)
    assert.equal(loan(10000, { extra: 50000 }).length, 12)
    assert.equal(loan(120000, { rate: 0, laterRate: 0, startRepayment: 1 }).length, 1200)
    assert.equal(loan(100000, { fixedMonths: 360, startRepayment: 10 }).at(-1).balance, 0)
    assert.deepEqual([loan(0), loan(1000, { startRepayment: 0 })], [[], []])
})

test('the early repayment charge follows the market, and ends after ten years and six months', () => {
    const rows = loan(320000, { fixedMonths: 180 })
    const fee = (years, shift) => earlyRepaymentFee({ table: rows, fixedYears: 15, years, shift })
    assert.ok(fee(2, -2) > fee(2, -1) && fee(2, -1) > fee(2, 0))
    assert.equal(fee(2, 2), 0)
    assert.ok(fee(10, -2) > 0 && fee(10, -2) < fee(9, -2))
    assert.deepEqual([fee(11, -2), fee(15, -2)], [0, 0])
    assert.equal(earlyRepaymentFee({ table: loan(320000), fixedYears: 10, years: 10, shift: -2 }), 0)
    // A loan without repayment: 100,000 at 4%, one year left, bonds at 1.40% (3.40 - 2), less 0.06% and 30 euro.
    const flat = Array.from({ length: 24 }, (_, i) => ({ month: i + 1, payment: 4000 / 12, balance: 100000 }))
    let worth = 100000 / 1.014
    for (let m = 1; m <= 12; m++) worth += (4000 - 60 - 30) / 12 / Math.pow(1.014, m / 12)
    near(earlyRepaymentFee({ table: flat, fixedYears: 2, years: 1, shift: -2 }), worth - 100000, 0.01)
})

test('tax on a profit: ten years, the 1,000 euro limit and depreciation', () => {
    const details = { price: 200000, buyingCosts: 20000, buildingShare: 50, years: 5, taxRate: 40 }
    // Depreciation: 220,000 x 50% x 2% x 5 = 11,000. Profit: 250,000 - 10,000 - 209,000 = 31,000.
    assert.equal(gainTax({ ...details, salePrice: 250000, sellingCosts: 10000 }), 12400)
    assert.equal(gainTax({ ...details, salePrice: 209999 }), 0)
    assert.equal(gainTax({ ...details, salePrice: 210000 }), 400)
    assert.equal(gainTax({ ...details, salePrice: 900000, years: 10 }), 0)
    const salePrice = priceBeforeGainTax(260000, details)
    near(salePrice - gainTax({ ...details, salePrice }), 260000, 1)
    assert.equal(priceBeforeGainTax(200000, details), 200000)
})

test('the Hessengeld follows the examples of the ministry', () => {
    // 6% of 400,000 is 24,000, less than 2 x 10,000 + 2 x 5,000.
    assert.equal(hesseGrant({ price: 400000, buyers: 2, children: 2 }), 24000)
    assert.equal(hesseGrant({ price: 600000, buyers: 2, children: 2 }), 30000)
    assert.equal(hesseGrant({ price: 400000, buyers: 3, children: 0 }), 20000)
})

test('the highest loan keeps the payment at 40% of the income', () => {
    assert.equal(maxLoanByIncome({ income: 4500, rate: 4, startRepayment: 2 }), 360000)
    assert.equal(maxLoanByIncome({ income: 0, rate: 4, startRepayment: 2 }), 0)
})
