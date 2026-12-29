import test from 'node:test'
import assert from 'node:assert/strict'
import { earlyRepaymentFee, registrationDuty, purchaseDeedCosts, mortgageDeedCosts } from '../src/countries/be/rules.js'
import { belgianMonthlyRate, instalment, repaymentTable, breakEven } from '../src/mortgage.js'

// The notary calculators round some steps, so deed costs may differ by up to 2 cents.
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.025, `${actual} is not ${expected}`)

// Anonymous figures from real Belgian loan simulations: loan, rate, instalment, total repaid (240 months).
test('lender that rounds the monthly rate: instalment and total to the cent', () => {
    for (const [loan, rate, monthly, total] of [
        [292000, 3.83, 1733.43, 416020.62],
        [292000, 3.68, 1711.43, 410740.47],
        [292000, 3.41, 1672.20, 401325.86],
        [292000, 3.25, 1649.23, 395814.94],
        [292000, 3.08, 1624.87, 389968.21],
        [270000, 3.37, 1540.93, 369820.90],
        [270000, 2.94, 1484.15, 356195.50],
        [270000, 2.79, 1464.55, 351489.68],
        [270000, 2.66, 1447.64, 347431.73],
    ]) {
        const r = belgianMonthlyRate(rate, 'rounded')
        assert.equal(instalment(loan, r, 240, 'rounded'), monthly)
        const table = repaymentTable(loan, r, 240, 'rounded')
        assert.equal(table.length, 240)
        assert.equal(table.at(-1).balance, 0)
        assert.equal(Math.round(table.reduce((s, x) => s + x.payment * 100, 0)) / 100, total)
    }
})

test('lender that keeps the exact monthly rate', () => {
    const r = belgianMonthlyRate(2.57)
    assert.equal(instalment(292000, r, 240), 1553.04)
    assert.equal(instalment(270000, r, 240), 1436.03)
    assert.equal(repaymentTable(270000, r, 240)[0].interest, 571.55)
})

test('zero interest and empty input do not break', () => {
    assert.equal(instalment(240000, 0, 240), 1000)
    assert.equal(instalment(0, 0.002, 240), 0)
    assert.deepEqual(repaymentTable(0, 0.002, 240), [])
})

test('registration duties per region', () => {
    assert.equal(registrationDuty('flandersOwnHome', 300000, '2026-12-31'), 6000)
    assert.equal(registrationDuty('flandersOwnHome', 300000, '2027-01-01'), 9000)
    assert.equal(registrationDuty('flandersOwnHome', 220000, '2026-12-31'), 2533)
    assert.equal(registrationDuty('flandersOwnHome', 221000, '2026-12-31'), 4420)
    assert.equal(registrationDuty('flandersOwnHome', 230000, '2026-12-31', { coreCity: true }), 2733)
    assert.equal(registrationDuty('flandersOther', 300000, '2027-01-01'), 36000)
    assert.equal(registrationDuty('brusselsOwnHome', 300000, '2027-01-01'), 12500)
    assert.equal(registrationDuty('brusselsOwnHome', 600000, '2027-01-01'), 50000)
    assert.equal(registrationDuty('brusselsOwnHome', 600001, '2027-01-01'), 75000.13)
    assert.equal(registrationDuty('brusselsOwnHome', 150000, '2027-01-01'), 0)
    assert.equal(registrationDuty('walloniaOwnHome', 300000, '2027-01-01'), 9000)
    assert.equal(registrationDuty('walloniaOther', 300000, '2027-01-01'), 37500)
})

// Results of the official notary calculators, read on 22 December 2026, without registration duty.
test('purchase deed costs match the notary calculator', () => {
    for (const [price, own, total] of [
        [150000, true, 3955.18], [200000, true, 4248.60], [220000, true, 4365.97], [221000, true, 4371.84],
        [250000, true, 4542.03], [300000, true, 4723.75], [400000, true, 5086.75], [600000, true, 5691.75],
        [1000000, true, 6659.75], [150000, false, 4222.97], [300000, false, 5034.11], [800000, false, 6244.11],
    ]) near(purchaseDeedCosts(price, own), total)
})

test('mortgage deed costs match the notary calculator', () => {
    near(mortgageDeedCosts(270000, true), 6147.12)
    near(mortgageDeedCosts(272000, true), 6176.59)
    // The other cases were read as a first deed, which costs 482 more plus VAT.
    const firstDeed = (855 - 627 + 309 - 55) * 1.21
    for (const [loan, own, total] of [
        [50000, true, 3103.82], [100000, true, 3960.14], [200000, true, 5610.36], [292000, true, 7944.52],
        [300000, true, 8062.41], [500000, true, 11009.53],
        [150000, false, 5013.64], [270000, false, 7016.87], [400000, false, 9838.23],
    ]) near(mortgageDeedCosts(loan, own) + firstDeed, total)
})

test('break-even includes interest and at most three months of penalty', () => {
    const monthlyRate = belgianMonthlyRate(2.57)
    const table = repaymentTable(270000, monthlyRate, 240)
    const base = { price: 300000, buyingCosts: 20220.87, sellingCosts: 1000, table, penaltyOn: (balance) => earlyRepaymentFee({ balance, monthlyRate }) }
    const five = breakEven({ ...base, years: 5 })
    near(five.penalty, 1363.81)
    near(five.withInterest - five.withoutInterest, table[59].interestSoFar)
    assert.equal(breakEven({ ...base, years: 5, rentSaved: 100 }).withInterest, Math.round((five.withInterest - 6000) * 100) / 100)
    assert.equal(breakEven({ ...base, years: 20 }).penalty, 0)
})
