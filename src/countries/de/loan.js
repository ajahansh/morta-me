import { computed, reactive, ref } from 'vue'
import { fixedPeriodTable } from '../../mortgage'
import { EXAMPLE } from './guides'
import { earlyRepaymentFee } from './rules'

const num = (v) => Math.max(0, Number(v) || 0)

/** A German loan: the first repayment sets the payment, and the rate is fixed for a part of the loan. LoanInputs.vue shows the inputs. */
export function useLoan(loan, rate) {
    const startRepayment = ref(EXAMPLE.startRepayment)
    const fixedYears = ref(EXAMPLE.fixedYears)
    const laterRate = ref(EXAMPLE.rate)
    const extra = ref(0)
    const shift = ref(0) // Interest rates when the home is sold, compared with today.

    // Below 1% a loan takes more than 50 years, and an empty field would never end.
    const repayment = computed(() => Math.min(Math.max(num(startRepayment.value), 1), 100))
    const table = computed(() => fixedPeriodTable(loan.value, {
        rate: num(rate.value), startRepayment: repayment.value, fixedMonths: fixedYears.value * 12, laterRate: num(laterRate.value), extra: num(extra.value),
    }))
    const years = computed(() => Math.max(1, Math.ceil(table.value.length / 12)))
    const balance = computed(() => table.value[fixedYears.value * 12 - 1]?.balance ?? 0)
    const laterPayment = computed(() => table.value[fixedYears.value * 12]?.payment ?? 0)

    return reactive({
        startRepayment, fixedYears, laterRate, extra, shift, repayment, table, years, balance, laterPayment,
        earlyRepaymentFee: (soldAfter) => earlyRepaymentFee({ table: table.value, fixedYears: fixedYears.value, years: soldAfter, shift: shift.value }),
    })
}
