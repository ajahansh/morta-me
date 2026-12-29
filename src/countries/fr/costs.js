import { computed, reactive, ref, watch } from 'vue'
import { instalment } from '../../mortgage'
import { EXAMPLE } from './guides'
import {
    ESTIMATES, FR_RULES, frenchMonthlyRate, guaranteeCost, maxLoanByIncome, mortgageCost, notaryExtras, priceBeforeGainTax,
    purchaseDeed, registrationFee, releaseCost, transferTax, usuryLimit, yearlyCost,
} from './rules'

const num = (v) => Math.max(0, Number(v) || 0)

/** Taxes, deeds, guarantee and insurance in France. CostInputs.vue shows them, and the calculator reads `tax`, `fees`, `insurance`, `dueOnSale` and `priceBeforeTax`. */
export function useCosts(price, loan, { rate, years, adminFee }) {
    const use = ref('first') // 'first': main home, no main home owned in the last 2 years. 'own': main home. 'other': to let or second home.
    const code = ref(EXAMPLE.department)
    const guarantee = ref('body') // 'body': a guarantee body. 'mortgage'. 'other': the visitor enters the costs.
    const otherGuarantee = ref(0)
    const extras = ref(0)
    const insuranceRate = ref(ESTIMATES.insurance.rate)
    const income = ref(EXAMPLE.income)
    const otherLoans = ref(0)

    // The visitor can replace this estimate, until the department changes.
    watch(code, () => { extras.value = notaryExtras(code.value) }, { immediate: true })

    const ownHome = computed(() => use.value !== 'other')
    const tax = computed(() => transferTax(price.value, code.value, { firstHome: use.value === 'first' }) + registrationFee(price.value))
    const deed = computed(() => purchaseDeed(price.value, code.value))
    const body = computed(() => guaranteeCost(loan.value, { ownHome: ownHome.value }))
    const guaranteeFee = computed(() => {
        if (!(loan.value > 0)) return 0
        if (guarantee.value === 'body') return body.value.cost
        return guarantee.value === 'mortgage' ? mortgageCost(loan.value, code.value) : num(otherGuarantee.value)
    })
    const purchaseCosts = computed(() => deed.value + num(extras.value))
    const fees = computed(() => purchaseCosts.value + guaranteeFee.value)

    const insurance = computed(() => Math.round((loan.value * num(insuranceRate.value)) / 12) / 100)
    const months = computed(() => years.value * 12)
    const payment = computed(() => instalment(loan.value, frenchMonthlyRate(rate.value), months.value))
    const totalRate = computed(() => yearlyCost({ loan: loan.value, payment: payment.value, insurance: insurance.value, costs: adminFee.value + guaranteeFee.value, months: months.value }))
    const limit = computed(() => usuryLimit(years.value))
    const debtShare = computed(() => (num(income.value) > 0 ? (payment.value + insurance.value + num(otherLoans.value)) / num(income.value) : 0))
    const maxLoan = computed(() => maxLoanByIncome({ income: num(income.value), otherLoans: num(otherLoans.value), annualRate: rate.value, insuranceRate: num(insuranceRate.value), years: years.value }))

    const release = computed(() => (guarantee.value === 'mortgage' ? releaseCost(loan.value, code.value) : 0))
    /** What the guarantee body gives back, or the costs to release the mortgage. */
    const dueOnSale = () => (guarantee.value === 'body' ? -body.value.refund : release.value)
    /** The profit on a main home is not taxed. */
    const priceBeforeTax = (needed, soldAfter, sellingCosts) => (ownHome.value ? needed : priceBeforeGainTax(needed, {
        price: price.value,
        buyingCosts: tax.value + purchaseCosts.value,
        sellingCosts: sellingCosts + release.value,
        years: soldAfter,
    }))

    return reactive({
        use, code, guarantee, otherGuarantee, extras, insuranceRate, income, otherLoans,
        ownHome, tax, deed, body, guaranteeFee, fees, insurance, totalRate, limit, debtShare, maxLoan, dueOnSale, priceBeforeTax,
        departments: FR_RULES.departments,
    })
}
