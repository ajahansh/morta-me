// Loan maths without any country rules. Amounts are in euro, rates in percent per year.
const cents = (v) => Math.round((v + Number.EPSILON) * 100) / 100

// Belgian lenders convert the yearly rate to its monthly equivalent, but round differently:
// 'exact'   keeps the full monthly rate and rounds the instalment to the nearest cent;
// 'rounded' rounds the monthly rate to 4 decimals of a percent and the instalment up.
export function belgianMonthlyRate(annualRate, rounding = 'exact') {
    if (!(annualRate > 0)) return 0
    const rate = Math.pow(1 + annualRate / 100, 1 / 12) - 1
    return rounding === 'rounded' ? Math.round(rate * 1e6) / 1e6 : rate
}

export function instalment(loan, monthlyRate, months, rounding = 'exact') {
    if (!(loan > 0) || !(months > 0)) return 0
    const raw = monthlyRate > 0
        ? (loan * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months))
        : loan / months
    return rounding === 'rounded' ? Math.ceil(raw * 100 - 1e-6) / 100 : cents(raw)
}

// Month-by-month table, in whole cents. The last instalment clears what is left.
// With `linear`, the same part of the loan is repaid every month, so the payment falls over time.
export function repaymentTable(loan, monthlyRate, months, rounding = 'exact', { linear = false } = {}) {
    const pay = Math.round(instalment(loan, monthlyRate, months, rounding) * 100)
    const fixedCapital = Math.round((loan > 0 ? loan : 0) * 100 / months)
    const rows = []
    let balance = Math.round((loan > 0 ? loan : 0) * 100)
    let interestSoFar = 0
    for (let month = 1; month <= months && balance > 0; month++) {
        const interest = Math.round(balance * monthlyRate)
        const capital = month === months ? balance : Math.min(balance, linear ? fixedCapital : pay - interest)
        balance -= capital
        interestSoFar += interest
        rows.push({
            month,
            interest: interest / 100,
            capital: capital / 100,
            payment: (interest + capital) / 100,
            balance: balance / 100,
            interestSoFar: interestSoFar / 100,
        })
    }
    return rows
}

// Month-by-month table of a loan with a fixed rate for a limited time, as in Germany. In whole cents.
// The payment is the first year's interest plus `startRepayment`, both in percent of the loan, divided by 12.
// After `fixedMonths` the rest continues at `laterRate`, with a new payment that keeps the original end date.
// `extra` is repaid at the end of each full year of the fixed period.
export function fixedPeriodTable(loan, { rate, startRepayment, fixedMonths, laterRate, extra = 0 }) {
    const start = Math.round((loan > 0 ? loan : 0) * 100)
    const pay = Math.round(start * (rate + startRepayment) / 1200)
    const monthly = rate / 1200
    if (!start || !(startRepayment > 0)) return []
    // The end date that the payment leads to when the rate never changes and nothing extra is repaid.
    let months = 0
    for (let balance = start; balance > 0; months++) balance -= pay - Math.round(balance * monthly)

    const rows = []
    let balance = start
    let interestSoFar = 0
    let payment = pay
    for (let month = 1; month <= months && balance > 0; month++) {
        const later = month > fixedMonths
        if (month === fixedMonths + 1) payment = Math.round(instalment(balance / 100, laterRate / 1200, months - fixedMonths) * 100)
        const interest = Math.round(balance * (later ? laterRate / 1200 : monthly))
        const regular = month === months ? balance : Math.min(balance, payment - interest)
        const added = !later && month % 12 === 0 ? Math.min(balance - regular, Math.round(extra * 100)) : 0
        balance -= regular + added
        interestSoFar += interest
        rows.push({
            month,
            interest: interest / 100,
            capital: (regular + added) / 100,
            payment: (interest + regular + added) / 100,
            balance: balance / 100,
            interestSoFar: interestSoFar / 100,
        })
    }
    return rows
}

// Sale price at which the owner gets back everything paid, when selling after `years`.
// `penaltyOn` gives the early repayment fee for what is still owed at that moment.
// `taxRelief` is the income tax saved until then, in countries where interest is deductible.
// `insurance` is the monthly price of an insurance on the loan. It counts together with the interest.
// `beforeTax` turns the amount the owner needs into a sale price, in countries that tax the profit.
export function breakEven({ price, buyingCosts, sellingCosts, table, penaltyOn, years, rentSaved = 0, taxRelief = 0, insurance = 0, beforeTax = (needed) => needed }) {
    const row = table[Math.min(years * 12, table.length) - 1]
    const balance = row?.balance ?? 0
    const interest = row?.interestSoFar ?? 0
    const penalty = penaltyOn(balance)
    const withoutInterest = cents(price + buyingCosts + sellingCosts + penalty)
    return {
        years,
        interest,
        penalty,
        withoutInterest: beforeTax(withoutInterest),
        withInterest: beforeTax(cents(withoutInterest + interest + insurance * Math.min(years * 12, table.length) - taxRelief - rentSaved * 12 * years)),
    }
}
