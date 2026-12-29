import { computed, reactive, ref, watch } from 'vue'
import { creditToRepay, mortgageDeedCosts, purchaseDeedCosts, purchaseDuties } from './rules'

/** Taxes and deed costs in Luxembourg. CostInputs.vue shows them, and the calculator reads `tax`, `fees` and `dueOnSale`. */
export function useCosts(price, loan) {
    const ownHome = ref(true)
    const buyers = ref(1)
    const creditUsed = ref(0)
    const citySurcharge = ref(false)
    const purchaseDeed = ref(0)
    const mortgageDeed = ref(0)

    const duties = computed(() => purchaseDuties(price.value, {
        ownHome: ownHome.value,
        buyers: buyers.value,
        creditUsed: Math.max(0, Number(creditUsed.value) || 0),
        citySurcharge: citySurcharge.value,
    }))
    const tax = computed(() => duties.value.due)
    // The visitor can replace the deed costs, until the price or the loan changes.
    watch(price, () => { purchaseDeed.value = purchaseDeedCosts(price.value) }, { immediate: true })
    watch(loan, () => { mortgageDeed.value = mortgageDeedCosts(loan.value) }, { immediate: true })
    const fees = computed(() => (Number(purchaseDeed.value) || 0) + (Number(mortgageDeed.value) || 0))
    const dueOnSale = (years) => creditToRepay(duties.value.credit, years)

    return reactive({ ownHome, buyers, creditUsed, citySurcharge, duties, tax, purchaseDeed, mortgageDeed, fees, dueOnSale })
}
