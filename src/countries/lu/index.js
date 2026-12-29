// Everything the pages need to know about Luxembourg. docs/adding-a-country.md explains each entry.
import announcements from '../../../data/lu/announcements.json'
import checks from '../../../data/lu/checks.json'
import news from '../../../data/lu/news.json'
import sources from '../../../data/lu/sources.json'
import CostInputs from './CostInputs.vue'
import { useCosts } from './costs'
import { EXAMPLE, guides } from './guides'
import { LU_RULES, earlyRepaymentFee, luxembourgMonthlyRate } from './rules'
import texts from './texts'

export default {
    checkedOn: LU_RULES.checkedOn,
    // The guides use the same example, so their amounts match the calculator.
    start: { price: EXAMPLE.price, loan: EXAMPLE.loan, years: EXAMPLE.years, rate: EXAMPLE.rate, adminFee: EXAMPLE.adminFee, sellingCosts: EXAMPLE.sellingCosts },
    monthlyRate: (annualRate, choice) => luxembourgMonthlyRate(annualRate, choice === 'rounded' ? 'equivalent' : 'twelfth'),
    askRounding: true, // Luxembourg banks turn the yearly rate into a monthly one in two ways.
    roundsPayment: false,
    earlyRepaymentFee,
    useCosts,
    CostInputs,
    texts,
    guides,
    news: { announcements, checks, items: news.items, rules: sources.rules },
}
