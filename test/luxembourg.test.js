import test from 'node:test'
import assert from 'node:assert/strict'
import { guides } from '../src/countries/lu/guides.js'
import { instalment } from '../src/mortgage.js'
import {
    purchaseDuties, notaryFee, purchaseDeedCosts, mortgageDeedCosts, mortgageReleaseMaximum,
    luxembourgMonthlyRate, earlyRepaymentFee, earlyRepaymentIsCapped, creditToRepay, deductibleInterest,
} from '../src/countries/lu/rules.js'

test('duties are 7%, less €45,000 per buyer, with a €100 minimum', () => {
    assert.deepEqual(purchaseDuties(600000), { duties: 42000, credit: 41900, due: 100 })
    assert.equal(purchaseDuties(800000).due, 11000)
    assert.equal(purchaseDuties(800000, { buyers: 2 }).due, 100)
    assert.equal(purchaseDuties(1400000, { buyers: 2 }).due, 8000)
    assert.equal(purchaseDuties(800000, { creditUsed: 40000 }).due, 51000)
})

test('no credit for a home to let; the city surcharge adds 3% where it applies', () => {
    assert.equal(purchaseDuties(600000, { ownHome: false }).due, 42000)
    assert.equal(purchaseDuties(600000, { ownHome: false, citySurcharge: true }).due, 60000)
    assert.equal(purchaseDuties(600000, { ownHome: true, citySurcharge: true }).due, 100)
})

test('notary fees follow scales 7 and 5 of 1984', () => {
    // 1,000,000 francs: 6,000 + 3,000 + 6,000 + 2,400 for a sale; 3,750 + 2,625 + 4,000 + 1,500 for a loan.
    const million = 1e6 / 40.3399
    assert.ok(Math.abs(notaryFee('sale', million) - 17400 / 40.3399) < 0.01)
    assert.ok(Math.abs(notaryFee('loan', million) - 11875 / 40.3399) < 0.01)
    assert.equal(notaryFee('sale', 600000), 1750.23)
    assert.equal(notaryFee('sale', 100), 99.16)
    assert.equal(purchaseDeedCosts(600000), 2047.77)
})

test('loan deed adds 0.24% and 0.05% of the loan', () => {
    const fee = notaryFee('loan', 480000)
    assert.ok(Math.abs(mortgageDeedCosts(480000) - (fee * 1.17 + 1152 + 240)) < 0.011)
    assert.equal(mortgageDeedCosts(0), 0)
    assert.equal(mortgageReleaseMaximum(), 87.01)
})

test('instalments match the examples published by two Luxembourg banks', () => {
    // Banque de Luxembourg, mortgage guide: €250,000, 5.81%, 20 years.
    assert.equal(instalment(250000, luxembourgMonthlyRate(5.81, 'equivalent'), 240), 1742.5)
    // BIL, general information: €200,000, 2%, 25 years: €848.97 including account charges.
    const bil = instalment(200000, luxembourgMonthlyRate(2), 300)
    assert.equal(bil, 847.71)
    assert.ok(848.97 - bil < 1.5)
})

test('early repayment counts 6 months of interest, and says when the law sets no cap', () => {
    const monthlyRate = luxembourgMonthlyRate(3)
    assert.equal(earlyRepaymentFee({ balance: 400000, monthlyRate }), 6000)
    assert.equal(earlyRepaymentFee({ balance: 0, monthlyRate }), 0)
    assert.equal(earlyRepaymentIsCapped({ balance: 450000, years: 2 }), true)
    assert.equal(earlyRepaymentIsCapped({ balance: 450001, years: 2 }), false)
    assert.equal(earlyRepaymentIsCapped({ balance: 400000, years: 1 }), false)
})

test('the tax credit is paid back on a sale within 2 years', () => {
    assert.equal(creditToRepay(45000, 1), 45000)
    assert.equal(creditToRepay(45000, 2), 0)
})

test('interest deduction steps down over the years', () => {
    assert.equal(deductibleInterest(15000, 1), 15000)
    assert.equal(deductibleInterest(15000, 2), 4000)
    assert.equal(deductibleInterest(15000, 5, 2), 8000)
    assert.equal(deductibleInterest(15000, 6), 3000)
    assert.equal(deductibleInterest(15000, 10), 3000)
    assert.equal(deductibleInterest(15000, 11, 4), 8000)
})

test('the guides show the amounts of the calculator', () => {
    const rows = guides.duties.en().sections[0].table.rows
    assert.deepEqual(rows[1], ['€700.000', '€49.000', '€4.000', '€100'])
    assert.deepEqual(rows[4], ['€1.500.000', '€105.000', '€60.000', '€15.000'])
    const deduction = guides.support.en().sections[0].table.rows
    assert.deepEqual(deduction, [['Years 1 and 2', 'All', 'All', 'All'], ['Years 3 to 6', '€4.000', '€8.000', '€16.000'], ['Years 7 to 11', '€3.000', '€6.000', '€12.000'], ['From year 12', '€2.000', '€4.000', '€8.000']])
    // Selling after 1 year includes the credit of 45,000 that must be paid back; after 2 years it does not.
    const amount = (text) => Number(text.replace(/[^\d]/g, ''))
    const sale = guides.selling.en().sections[0].table.rows
    assert.ok(amount(sale[0][2]) - amount(sale[1][2]) > 45000)
})
