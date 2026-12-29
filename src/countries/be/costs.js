import { computed, onMounted, reactive, ref, watch } from 'vue'
import { BE_RULES, mortgageDeedCosts, purchaseDeedCosts, registrationDuty } from './rules'

// The names of these options are in texts.js, by `id`.
export const TAX_OPTIONS = [
    { id: 'be_fl_own', regime: 'flandersOwnHome', ownHome: true },
    { id: 'be_fl_other', regime: 'flandersOther', ownHome: false },
    { id: 'be_bru_own', regime: 'brusselsOwnHome', ownHome: true },
    { id: 'be_bru_other', regime: 'brusselsOther', ownHome: false },
    { id: 'be_wal_own', regime: 'walloniaOwnHome', ownHome: true },
    { id: 'be_wal_other', regime: 'walloniaOther', ownHome: false },
    { id: 'be_custom', regime: null, ownHome: false },
]

/** Taxes and deed costs in Belgium. CostInputs.vue shows them, and the calculator reads `tax` and `fees`. */
export function useCosts(price, loan) {
    const selectedId = ref('be_fl_own')
    // Fixed date for the pre-rendered page; replaced by today's date in the browser.
    const agreementDate = ref('2027-01-01')
    const coreCity = ref(false)
    const customRate = ref(2)
    const purchaseDeed = ref(0)
    const mortgageDeed = ref(0)
    const customTax = ref(0)

    onMounted(() => {
        const now = new Date()
        const two = (v) => String(v).padStart(2, '0')
        agreementDate.value = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
    })

    const option = computed(() => TAX_OPTIONS.find((o) => o.id === selectedId.value))
    const isCustom = computed(() => option.value.regime === null)
    const isFlandersOwnHome = computed(() => option.value.regime === 'flandersOwnHome')
    const { modest } = BE_RULES.registration.flandersOwnHome
    const askCoreCity = computed(() => isFlandersOwnHome.value && price.value > modest.maxPrice && price.value <= modest.maxPriceCoreCity)

    watch([price, customRate], () => { customTax.value = Math.round(price.value * (Number(customRate.value) || 0)) / 100 }, { immediate: true })
    const tax = computed({
        get: () => (isCustom.value ? customTax.value : registrationDuty(option.value.regime, price.value, agreementDate.value, { coreCity: coreCity.value })),
        set: (value) => { customTax.value = value },
    })
    // The visitor can replace the deed costs, until the price, the loan or the option changes.
    watch([option, price], () => { purchaseDeed.value = purchaseDeedCosts(price.value, option.value.ownHome) }, { immediate: true })
    watch([option, loan], () => { mortgageDeed.value = mortgageDeedCosts(loan.value, option.value.ownHome) }, { immediate: true })
    const fees = computed(() => (Number(purchaseDeed.value) || 0) + (Number(mortgageDeed.value) || 0))

    return reactive({ price, selectedId, option, agreementDate, coreCity, askCoreCity, customRate, isCustom, isFlandersOwnHome, tax, purchaseDeed, mortgageDeed, fees })
}
