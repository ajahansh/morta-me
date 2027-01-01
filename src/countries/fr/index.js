// Everything the pages need to know about France. docs/adding-a-country.md explains each entry.
import announcements from '../../../data/fr/announcements.json'
import checks from '../../../data/fr/checks.json'
import news from '../../../data/fr/news.json'
import sources from '../../../data/fr/sources.json'
import CostInputs from './CostInputs.vue'
import { useCosts } from './costs'
import { EXAMPLE, guides } from './guides'
import { FR_RULES, earlyRepaymentFee, frenchMonthlyRate } from './rules'
import texts from './texts'

export default {
    checkedOn: FR_RULES.checkedOn,
    // The guides use the same example, so their amounts match the calculator.
    start: { price: EXAMPLE.price, loan: EXAMPLE.loan, years: EXAMPLE.years, rate: EXAMPLE.rate, adminFee: EXAMPLE.adminFee, sellingCosts: EXAMPLE.sellingCosts },
    monthlyRate: frenchMonthlyRate,
    askRounding: false,
    maxYears: FR_RULES.lending.maxYears,
    earlyRepaymentFee,
    useCosts,
    CostInputs,
    texts,
    guides,
    news: { announcements, checks, items: news.items, rules: sources.rules },
}
