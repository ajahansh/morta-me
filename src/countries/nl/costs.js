import { computed, reactive, ref, watch } from 'vue'
import { EXAMPLE } from './guides'
import { ESTIMATES, NL_RULES, guaranteeFee, guaranteePossible, kadasterFees, maxLoanByIncome, taxReliefPerYear, transferTax } from './rules'

const num = (v) => Math.max(0, Number(v) || 0)

/** Taxes, deeds and tax relief in the Netherlands. CostInputs.vue shows them, and the calculator reads `tax`, `fees` and `taxRelief`. */
export function useCosts(price, loan, { rate, years }) {
    const ownHome = ref(true)
    const buyers = ref(EXAMPLE.incomes.length)
    const exempt = ref(0)
    const income1 = ref(EXAMPLE.incomes[0])
    const income2 = ref(EXAMPLE.incomes[1])
    const value = ref(0) // The WOZ value. It follows the price until the visitor changes it.
    const purchaseDeed = ref(ESTIMATES.notary.purchaseDeed)
    const mortgageDeed = ref(ESTIMATES.notary.mortgageDeed)
    const valuation = ref(ESTIMATES.valuation.amount)
    const other = ref(0)
    const wantsGuarantee = ref(true)

    watch(buyers, (n) => { exempt.value = Math.min(exempt.value, n) })
    watch(price, () => { value.value = price.value }, { immediate: true })

    const hasLoan = computed(() => loan.value > 0)
    const tax = computed(() => transferTax(price.value, { ownHome: ownHome.value, buyers: buyers.value, exempt: exempt.value }))
    const canGuarantee = computed(() => ownHome.value && guaranteePossible(price.value, loan.value))
    const guarantee = computed(() => (wantsGuarantee.value && canGuarantee.value ? guaranteeFee(loan.value) : 0))
    const kadaster = computed(() => kadasterFees(loan.value))
    const loanCosts = computed(() => (hasLoan.value ? num(mortgageDeed.value) + num(valuation.value) + guarantee.value + kadaster.value / 2 : 0))
    const fees = computed(() => num(purchaseDeed.value) + num(other.value) + (hasLoan.value ? kadaster.value / 2 : kadaster.value) + loanCosts.value)

    const incomes = computed(() => (buyers.value > 1 ? [income1, income2] : [income1]).map((v) => num(v.value)))
    const maxLoan = computed(() => maxLoanByIncome(incomes.value, rate.value, years.value))
    const loanTooHigh = computed(() => loan.value > maxLoan.value)
    const exemptTooHigh = computed(() => exempt.value > 0 && price.value > NL_RULES.exemption.maxValue)
    /** Null when there is nothing to deduct: a home to let falls outside box 1. */
    const taxRelief = ({ table, adminFee }) => (ownHome.value && table.length
        ? taxReliefPerYear({ incomes: incomes.value, value: num(value.value), table, loanCosts: loanCosts.value + adminFee })
        : null)

    return reactive({
        ownHome, buyers, exempt, income1, income2, value, purchaseDeed, mortgageDeed, valuation, other, wantsGuarantee,
        tax, canGuarantee, guarantee, kadaster, fees, maxLoan, loanTooHigh, exemptTooHigh, taxRelief,
    })
}
