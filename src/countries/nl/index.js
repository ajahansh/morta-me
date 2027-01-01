// Everything the pages need to know about the Netherlands. docs/adding-a-country.md explains each entry.
import announcements from '../../../data/nl/announcements.json'
import checks from '../../../data/nl/checks.json'
import news from '../../../data/nl/news.json'
import sources from '../../../data/nl/sources.json'
import CostInputs from './CostInputs.vue'
import { useCosts } from './costs'
import { EXAMPLE, guides } from './guides'
import { NL_RULES, dutchMonthlyRate, earlyRepaymentFee } from './rules'
import texts from './texts'

export default {
    checkedOn: NL_RULES.checkedOn,
    // The guides use the same example, so their amounts match the calculator.
    start: { price: EXAMPLE.price, loan: EXAMPLE.loan, years: EXAMPLE.years, rate: EXAMPLE.rate, adminFee: EXAMPLE.adminFee, sellingCosts: EXAMPLE.sellingCosts },
    monthlyRate: dutchMonthlyRate,
    askRounding: false,
    askRepayment: true, // Interest is only deductible with an annuity or a linear loan, so buyers choose between these two.
    earlyRepaymentFee,
    useCosts,
    CostInputs,
    texts,
    guides,
    news: { announcements, checks, items: news.items, rules: sources.rules },
}
