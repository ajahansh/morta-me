// Everything the pages need to know about Belgium. docs/adding-a-country.md explains each entry.
import announcements from '../../../data/be/announcements.json'
import checks from '../../../data/be/checks.json'
import news from '../../../data/be/news.json'
import sources from '../../../data/be/sources.json'
import { belgianMonthlyRate } from '../../mortgage'
import CostInputs from './CostInputs.vue'
import { useCosts } from './costs'
import { guides } from './guides'
import { BE_RULES, earlyRepaymentFee } from './rules'
import texts from './texts'

export default {
    checkedOn: BE_RULES.checkedOn,
    // What the calculator shows first.
    start: { price: 300000, loan: 270000, years: 20, rate: 2.57, adminFee: 350, sellingCosts: 1000 },
    monthlyRate: belgianMonthlyRate,
    askRounding: true, // Belgian banks round the monthly rate in two ways.
    earlyRepaymentFee,
    useCosts,
    CostInputs,
    texts,
    guides,
    news: { announcements, checks, items: news.items, rules: sources.rules },
}
