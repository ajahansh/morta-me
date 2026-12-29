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
