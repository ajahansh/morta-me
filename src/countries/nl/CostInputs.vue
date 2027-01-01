<script setup>
import { euro } from '../../format'
import { formatDay } from '../../news'
import { ESTIMATES, NL_RULES } from './rules'

defineProps({
  costs: { type: Object, required: true }, // From useCosts() in costs.js.
  t: { type: Object, required: true },
  lang: { type: String, required: true },
})
const select = 'bg-transparent font-bold text-sm outline-none text-slate-900 w-full'
</script>

<template>
  <div class="tax-card space-y-6">
    <div class="space-y-2">
      <label for="use" class="tiny-label-indigo">{{ t.use }}</label>
      <select id="use" v-model="costs.ownHome" class="select-field w-full">
        <option :value="true">{{ t.ownHome }}</option>
        <option :value="false">{{ t.otherHome }}</option>
      </select>
    </div>
    <template v-if="costs.ownHome">
      <div class="grid grid-cols-2 gap-4">
        <div class="edit-cell">
          <label for="buyers">{{ t.buyers }}</label>
          <select id="buyers" v-model.number="costs.buyers" :class="select"><option v-for="n in 2" :key="n" :value="n">{{ n }}</option></select>
        </div>
        <div class="edit-cell">
          <label for="exempt">{{ t.exempt }}</label>
          <select id="exempt" v-model.number="costs.exempt" :class="select"><option v-for="n in costs.buyers + 1" :key="n" :value="n - 1">{{ n - 1 }}</option></select>
        </div>
      </div>
      <p class="hint">
        <span v-if="costs.exemptTooHigh" class="font-bold text-rose-600">{{ t.exemptTooHigh }}</span>
        {{ t.exemptHint }}
        <a :href="NL_RULES.exemption.source" target="_blank" rel="noopener" class="underline">{{ t.source }}</a>, {{ t.checkedOn(formatDay(NL_RULES.checkedOn)) }}.
      </p>
      <div class="grid grid-cols-2 gap-4">
        <div class="edit-cell"><label for="income1">{{ costs.buyers > 1 ? t.income1 : t.income }}</label><input id="income1" type="number" min="0" v-model="costs.income1"></div>
        <div v-if="costs.buyers > 1" class="edit-cell"><label for="income2">{{ t.income2 }}</label><input id="income2" type="number" min="0" v-model="costs.income2"></div>
        <div class="edit-cell"><label for="woz">{{ t.woz }}</label><input id="woz" type="number" min="0" v-model="costs.value"></div>
      </div>
      <p class="hint">
        <span :class="{ 'font-bold text-rose-600': costs.loanTooHigh }">{{ t.maxLoan(euro(costs.maxLoan, lang)) }}</span> {{ t.maxLoanHint }}
        <a :href="NL_RULES.lending.source" target="_blank" rel="noopener" class="underline">{{ t.source }}</a>.
      </p>
      <p class="hint">{{ t.incomeHint }}</p>
      <label class="flex items-center gap-2 text-xs font-bold text-slate-600">
        <input type="checkbox" v-model="costs.wantsGuarantee" :disabled="!costs.canGuarantee"> {{ t.guarantee }}
      </label>
      <p class="hint">
        {{ !costs.canGuarantee ? t.guaranteeNo : costs.guarantee ? t.guaranteeYes(euro(costs.guarantee, lang)) : t.guaranteeOff }}
        <a :href="NL_RULES.guarantee.source" target="_blank" rel="noopener" class="underline">{{ t.source }}</a>.
      </p>
    </template>
    <p v-else class="hint">
      {{ t.otherHint }}
      <a :href="NL_RULES.transferTax.source" target="_blank" rel="noopener" class="underline">{{ t.source }}</a>, {{ t.checkedOn(formatDay(NL_RULES.checkedOn)) }}.
    </p>
    <div class="grid grid-cols-2 gap-4">
      <div class="edit-cell"><label for="tax-amount">{{ t.taxAmount }}</label><input id="tax-amount" type="number" :value="costs.tax" readonly></div>
      <div class="edit-cell"><label for="kadaster">{{ t.kadaster }}</label><input id="kadaster" type="number" :value="costs.kadaster" readonly></div>
      <div class="edit-cell"><label for="purchase-deed">{{ t.purchaseDeed }}</label><input id="purchase-deed" type="number" min="0" v-model="costs.purchaseDeed"></div>
      <div class="edit-cell"><label for="mortgage-deed">{{ t.mortgageDeed }}</label><input id="mortgage-deed" type="number" min="0" v-model="costs.mortgageDeed"></div>
      <div class="edit-cell"><label for="valuation">{{ t.valuation }}</label><input id="valuation" type="number" min="0" v-model="costs.valuation"></div>
      <div class="edit-cell"><label for="other-costs">{{ t.other }}</label><input id="other-costs" type="number" min="0" v-model="costs.other"></div>
      <slot /><!-- The selling costs, which every country has. -->
    </div>
    <p class="hint">{{ t.deedHint[0] }} <a :href="ESTIMATES.notary.source" target="_blank" rel="noopener" class="underline">{{ t.deedHint[1] }}</a>{{ t.deedHint[2] }}</p>
  </div>
</template>
