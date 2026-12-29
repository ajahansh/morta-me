import test from 'node:test'
import assert from 'node:assert/strict'
import { guides } from '../src/countries/nl/guides.js'
import { breakEven, repaymentTable } from '../src/mortgage.js'
import {
    NL_RULES, dutchMonthlyRate, guaranteeFee, guaranteePossible, kadasterFees, maxLoanByIncome,
    notionalRent, taxReliefPerYear, transferTax, yearlyTaxRelief,
} from '../src/countries/nl/rules.js'

const near = (a, b, margin) => assert.ok(Math.abs(a - b) <= margin, `${a} is not ${b}`)

test('transfer tax is 2% or 7%, and free per buyer under 35 up to €615,000', () => {
    assert.equal(transferTax(500000), 10000)
    assert.equal(transferTax(500000, { ownHome: false, exempt: 1 }), 35000)
    assert.equal(transferTax(615000, { exempt: 1 }), 0)
    assert.equal(transferTax(615000, { buyers: 2, exempt: 1 }), 6150)
    // Example of the tax office: a home of 630,000, two buyers under 35. No exemption.
    assert.equal(transferTax(630000, { buyers: 2, exempt: 2 }), 12600)
})

test('NHG costs 0.4% and stops above €500,000; the Kadaster charges per deed', () => {
    assert.equal(guaranteeFee(300000), 1200) // Example of rijksoverheid.nl.
    assert.equal(guaranteePossible(500000, 500000), true)
    assert.equal(guaranteePossible(500001, 400000), false)
    assert.equal(guaranteePossible(400000, 0), false)
    assert.equal(kadasterFees(400000), 219)
    assert.equal(kadasterFees(0), 109.5)
})

test('the highest loan matches the examples of Nibud for 2027', () => {
    // Advies hypotheeknormen 2027, tables 3 and 4: https://www.tweedekamer.nl/downloads/document?id=2026D54667
    const nibud = { 4.25: { 35000: 142887, 50000: 204124, 70000: 294074, 100000: 467537, 72590: 309873, 103700: 484836 }, 5: { 35000: 135830, 50000: 194043, 70000: 279267, 100000: 442419, 103700: 460398 } }
    for (const [rate, loans] of Object.entries(nibud)) {
        for (const [income, loan] of Object.entries(loans)) near(maxLoanByIncome([income / 2, income / 2], Number(rate)), loan, 1)
    }
})

test('one buyer above €31,000 may get €18,000 more; the table has its limits', () => {
    assert.equal(maxLoanByIncome([50000], 4) - maxLoanByIncome([25000, 25000], 4), 18000)
    assert.equal(maxLoanByIncome([31000], 4), maxLoanByIncome([15500, 15500], 4))
    assert.equal(maxLoanByIncome([0], 4), 0)
    assert.ok(maxLoanByIncome([300000], 9) > 0 && maxLoanByIncome([10000], 0) > 0)
    const { shares } = NL_RULES.lending
    assert.equal(shares.length, 95) // 31,000 to 125,000.
    for (const row of shares) {
        const numbers = row.split(' ').map(Number)
        assert.equal(numbers.length, 12)
        assert.ok(numbers.every((n, i) => i === 0 || n >= numbers[i - 1]), row)
    }
})

test('eigenwoningforfait follows the table of 2027', () => {
    assert.equal(notionalRent(280000), 980) // Example of the tax office.
    assert.equal(notionalRent(12500), 0)
    assert.equal(notionalRent(60000), 150)
    assert.equal(notionalRent(1370000), 4795)
    assert.equal(notionalRent(1500000), 7850)
})

test('the deduction follows the brackets, the limit of 38.02% and the general tax credit', () => {
    const save = (incomes, costs, value = 500000) => yearlyTaxRelief({ incomes, value, costs })
    // 60,000: 38.02% plus 6.34% of a higher credit, on 11,750 - 1,750.
    near(save([60000], 11750), 10000 * (0.3802 + 0.0634), 0.01)
    // 120,000: interest at 38.02%, the forfait at 49.50%.
    near(save([120000], 17600), 17600 * 0.3802 - 1750 * 0.495, 0.01)
    // 30,000: only the first bracket, below the fall of the credit.
    near(save([30000], 3750), 2000 * 0.3584, 0.01)
    // Without a loan, 67.067% of the forfait stays untaxed.
    near(save([120000], 0), -1750 * (1 - 0.67067) * 0.495, 0.01)
    // The tax can never fall below zero.
    assert.ok(save([14000], 20000) < 700)
})

test('two partners get the best division', () => {
    const home = { value: 500000, costs: 17600 }
    const both = yearlyTaxRelief({ ...home, incomes: [100000, 60000] })
    assert.ok(both >= yearlyTaxRelief({ ...home, incomes: [100000] }))
    assert.ok(both >= yearlyTaxRelief({ ...home, incomes: [60000] }))
    assert.equal(both, yearlyTaxRelief({ ...home, incomes: [60000, 100000] }))
})

test('linear repayment matches the example of De Hypotheker, and annuity ends at zero', () => {
    // €216,000, 4%, 30 years: https://www.hypotheker.nl/begrippenlijst/hypotheek-afsluiten/lineaire-hypotheek/
    const linear = repaymentTable(216000, dutchMonthlyRate(4), 360, 'exact', { linear: true })
    assert.deepEqual([linear[0].interest, linear[0].payment, linear[1].payment, linear.length, linear.at(-1).balance], [720, 1320, 1318, 360, 0])
    const annuity = repaymentTable(216000, dutchMonthlyRate(4), 360)
    assert.equal(annuity.at(-1).balance, 0)
    assert.ok(annuity.at(-1).interestSoFar > linear.at(-1).interestSoFar)
    // Uneven amounts still end at zero.
    assert.equal(repaymentTable(100001, dutchMonthlyRate(3.95), 84, 'exact', { linear: true }).at(-1).balance, 0)
})

test('tax relief lowers only the break-even price with interest', () => {
    const table = repaymentTable(450000, dutchMonthlyRate(3.95), 360)
    const relief = taxReliefPerYear({ incomes: [60000, 45000], value: 500000, table, loanCosts: 5884.5 })
    assert.equal(relief.perYear.length, 30)
    assert.ok(relief.once > 0 && relief.perYear[0] > relief.perYear[10] && relief.perYear[29] < 0)
    const at = (taxRelief) => breakEven({ price: 500000, buyingCosts: 0, sellingCosts: 0, table, penaltyOn: () => 0, years: 1, taxRelief })
    assert.equal(at(1000).withoutInterest, at(0).withoutInterest)
    near(at(0).withInterest - at(1000).withInterest, 1000, 0.001)
})

test('the guides show the amounts of the calculator', () => {
    const rows = guides.duties.en().sections[0].table.rows
    assert.deepEqual(rows[2], ['€500.000', '€35.000', '€10.000', '€5.000', '€0'])
    assert.deepEqual(rows[4], ['€700.000', '€49.000', '€14.000', '€14.000', '€14.000'])
})
