import { computed, reactive, ref } from 'vue'
import { EXAMPLE } from './guides'
import { DE_RULES, ESTIMATES, chargeDeed, maxLoanByIncome, priceBeforeGainTax, purchaseDeed, releaseCost, sum, transferTax } from './rules'

const num = (v) => Math.max(0, Number(v) || 0)
const cents = (v) => Math.round(v * 100) / 100

/** Tax, deeds and agent in Germany. CostInputs.vue shows them, and the calculator reads `tax`, `fees`, `dueOnSale` and `priceBeforeTax`. */
export function useCosts(price, loan, { rate, plan }) {
    const use = ref('own') // 'own': the buyer lives there. 'let': the home is let.
    const code = ref(EXAMPLE.state)
    const movables = ref(0)
    const agentRate = ref(ESTIMATES.agent.share)
    const taxRate = ref(ESTIMATES.taxRate)
    const buildingShare = ref(ESTIMATES.buildingShare)
    const income = ref(EXAMPLE.income)

    const tax = computed(() => transferTax(price.value, code.value, num(movables.value)))
    const deed = computed(() => sum(purchaseDeed(price.value)))
    const charge = computed(() => sum(chargeDeed(loan.value)))
    const agent = computed(() => cents((price.value * num(agentRate.value)) / 100))
    const fees = computed(() => deed.value + charge.value + agent.value)
    const release = computed(() => releaseCost(loan.value))

    const debtShare = computed(() => (num(income.value) > 0 ? (plan.table[0]?.payment ?? 0) / num(income.value) : 0))
    const maxLoan = computed(() => maxLoanByIncome({ income: num(income.value), rate: rate.value, startRepayment: plan.repayment }))

    const dueOnSale = () => release.value
    /** The profit on a home that the owner lived in is not taxed. */
    const priceBeforeTax = (needed, soldAfter, sellingCosts) => (use.value === 'own' ? needed : priceBeforeGainTax(needed, {
        price: price.value,
        buyingCosts: tax.value + deed.value + agent.value,
        sellingCosts: sellingCosts + release.value + plan.earlyRepaymentFee(soldAfter),
        buildingShare: Math.min(num(buildingShare.value), 100),
        taxRate: Math.min(num(taxRate.value), 60),
        years: soldAfter,
    }))

    return reactive({
        use, code, movables, agentRate, taxRate, buildingShare, income,
        tax, deed, charge, agent, fees, release, debtShare, maxLoan, dueOnSale, priceBeforeTax,
        states: DE_RULES.transferTax.states,
    })
}
