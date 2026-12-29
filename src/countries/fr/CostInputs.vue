<script setup>
import { computed } from 'vue'
import { euro, percent } from '../../format'
import { formatDay } from '../../news'
import { ESTIMATES, FR_RULES } from './rules'

const props = defineProps({
  costs: { type: Object, required: true }, // From useCosts() in costs.js.
  t: { type: Object, required: true },
  lang: { type: String, required: true },
})
const tooExpensive = computed(() => props.costs.totalRate > props.costs.limit)
const tooMuchDebt = computed(() => props.costs.debtShare > FR_RULES.lending.maxDebtShare)
const share = (v) => percent(Math.round(v * 1000) / 1000, props.lang)
const rate = (v) => percent(Math.round(v * 100) / 1e4, props.lang)
</script>

<template>
  <div class="tax-card space-y-6">
    <div class="space-y-2">
      <label for="use" class="tiny-label-indigo">{{ t.use }}</label>
      <select id="use" v-model="costs.use" class="select-field w-full">
        <option value="first">{{ t.firstHome }}</option>
        <option value="own">{{ t.nextHome }}</option>
        <option value="other">{{ t.otherHome }}</option>
      </select>
    </div>
    <div class="space-y-2">
      <label for="department" class="tiny-label-indigo">{{ t.department }}</label>
      <select id="department" v-model="costs.code" class="select-field w-full">
        <option v-for="[code, name] in costs.departments" :key="code" :value="code">{{ code }} · {{ name }}</option>
      </select>
    </div>
    <p class="hint">
      {{ costs.use === 'first' ? t.firstHint : costs.use === 'own' ? t.nextHint : t.otherHint }}
      <a :href="FR_RULES.transferTax.source" target="_blank" rel="noopener" class="underline">{{ t.source }}</a>, {{ t.checkedOn(formatDay(FR_RULES.checkedOn)) }}.
    </p>
    <div class="grid grid-cols-2 gap-4">
      <div class="edit-cell"><label for="tax-amount">{{ t.taxAmount }}</label><input id="tax-amount" type="number" :value="costs.tax" readonly></div>
      <div class="edit-cell"><label for="purchase-deed">{{ t.purchaseDeed }}</label><input id="purchase-deed" type="number" :value="costs.deed" readonly></div>
      <div class="edit-cell"><label for="notary-extras">{{ t.extras }}</label><input id="notary-extras" type="number" min="0" v-model="costs.extras"></div>
      <slot /><!-- The selling costs, which every country has. -->
    </div>
    <p class="hint">{{ t.deedHint[0] }} <a :href="FR_RULES.notaryFees.source" target="_blank" rel="noopener" class="underline">{{ t.deedHint[1] }}</a>{{ t.deedHint[2] }}</p>

    <div class="space-y-2">
      <label for="guarantee" class="tiny-label-indigo">{{ t.guarantee }}</label>
      <select id="guarantee" v-model="costs.guarantee" class="select-field w-full">
        <option value="body">{{ t.guaranteeBody }}</option>
        <option value="mortgage">{{ t.guaranteeMortgage }}</option>
        <option value="other">{{ t.guaranteeOther }}</option>
      </select>
    </div>
    <div class="grid grid-cols-2 gap-4">
      <div class="edit-cell">
        <label for="guarantee-cost">{{ t.guaranteeCost }}</label>
        <input v-if="costs.guarantee === 'other'" id="guarantee-cost" type="number" min="0" v-model="costs.otherGuarantee">
        <input v-else id="guarantee-cost" type="number" :value="costs.guaranteeFee" readonly>
      </div>
      <div class="edit-cell"><label for="insurance">{{ t.insuranceRate }}</label><input id="insurance" type="number" min="0" step="0.01" v-model="costs.insuranceRate"></div>
    </div>
    <p class="hint">
      {{ costs.guarantee === 'body' ? t.bodyHint(euro(costs.body.refund, lang)) : costs.guarantee === 'mortgage' ? t.mortgageHint : t.guaranteeOtherHint }}
      <a v-if="costs.guarantee === 'body'" :href="FR_RULES.guarantee.source" target="_blank" rel="noopener" class="underline">{{ t.source }}</a>
    </p>
    <p class="hint">{{ t.insuranceHint }} <a :href="ESTIMATES.insurance.source" target="_blank" rel="noopener" class="underline">{{ t.source }}</a></p>

    <div class="grid grid-cols-2 gap-4">
      <div class="edit-cell"><label for="income">{{ t.income }}</label><input id="income" type="number" min="0" v-model="costs.income"></div>
      <div class="edit-cell"><label for="other-loans">{{ t.otherLoans }}</label><input id="other-loans" type="number" min="0" v-model="costs.otherLoans"></div>
    </div>
    <p class="hint">
      <span :class="{ 'font-bold text-rose-600': tooMuchDebt }">{{ t.debtShare(share(costs.debtShare)) }}</span>
      {{ t.maxLoan(euro(costs.maxLoan, lang)) }}
      <a :href="FR_RULES.lending.source" target="_blank" rel="noopener" class="underline">{{ t.source }}</a>
    </p>
    <p class="hint">
      <span :class="{ 'font-bold text-rose-600': tooExpensive }">{{ (tooExpensive ? t.usuryOver : t.usuryUnder)(rate(costs.totalRate), rate(costs.limit)) }}</span>
      {{ t.usuryHint }}
      <a :href="FR_RULES.usury.source" target="_blank" rel="noopener" class="underline">{{ t.source }}</a>
    </p>
  </div>
</template>
