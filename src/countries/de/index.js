// Everything the pages need to know about Germany. docs/adding-a-country.md explains each entry.
import announcements from '../../../data/de/announcements.json'
import checks from '../../../data/de/checks.json'
import news from '../../../data/de/news.json'
import sources from '../../../data/de/sources.json'
import CostInputs from './CostInputs.vue'
import LoanInputs from './LoanInputs.vue'
import { useCosts } from './costs'
import { EXAMPLE, guides } from './guides'
import { useLoan } from './loan'
import { DE_RULES } from './rules'
import texts from './texts'

export default {
    checkedOn: DE_RULES.checkedOn,
    // The guides use the same example, so their amounts match the calculator.
    start: { price: EXAMPLE.price, loan: EXAMPLE.loan, rate: EXAMPLE.rate, adminFee: 0, sellingCosts: EXAMPLE.sellingCosts },
    monthlyRate: (annualRate) => (annualRate > 0 ? annualRate / 1200 : 0),
    askRounding: false,
    earlyRepaymentFee: ({ plan, years }) => plan.earlyRepaymentFee(years),
    useLoan,
    LoanInputs,
    useCosts,
    CostInputs,
    texts,
    guides,
    news: { announcements, checks, items: news.items, rules: sources.rules },
}
