<script setup>
import { euro } from '../../format'
import { formatDay } from '../../news'
import { LU_RULES } from './rules'

defineProps({
  costs: { type: Object, required: true }, // From useCosts() in costs.js.
  t: { type: Object, required: true },
  lang: { type: String, required: true },
})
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
    <div v-if="costs.ownHome" class="grid grid-cols-2 gap-4">
      <div class="edit-cell">
        <label for="buyers">{{ t.buyers }}</label>
        <select id="buyers" v-model.number="costs.buyers" class="bg-transparent font-bold text-sm outline-none text-slate-900 w-full">
          <option v-for="n in 4" :key="n" :value="n">{{ n }}</option>
        </select>
      </div>
      <div class="edit-cell"><label for="credit-used">{{ t.creditUsed }}</label><input id="credit-used" type="number" min="0" v-model="costs.creditUsed"></div>
    </div>
    <label v-else class="flex items-center gap-2 text-xs font-bold text-slate-600">
      <input type="checkbox" v-model="costs.citySurcharge"> {{ t.citySurcharge }}
    </label>
    <p class="hint">
      {{ costs.ownHome ? t.creditHint(euro(costs.duties.duties, lang), euro(costs.duties.credit, lang)) : t.otherHint }}
      <a :href="LU_RULES.taxCredit.source" target="_blank" rel="noopener" class="underline">{{ t.source }}</a>, {{ t.checkedOn(formatDay(LU_RULES.checkedOn)) }}.
    </p>
    <div class="grid grid-cols-2 gap-4">
      <div class="edit-cell"><label for="tax-amount">{{ t.taxAmount }}</label><input id="tax-amount" type="number" :value="costs.tax" readonly></div>
      <div class="edit-cell"><label for="purchase-deed">{{ t.purchaseDeed }}</label><input id="purchase-deed" type="number" step="0.01" v-model="costs.purchaseDeed"></div>
      <div class="edit-cell"><label for="mortgage-deed">{{ t.mortgageDeed }}</label><input id="mortgage-deed" type="number" step="0.01" v-model="costs.mortgageDeed"></div>
      <slot /><!-- The selling costs, which every country has. -->
    </div>
    <p class="hint">{{ t.deedHint[0] }} <a :href="LU_RULES.notaryFees.source" target="_blank" rel="noopener" class="underline">{{ t.deedHint[1] }}</a>{{ t.deedHint[2] }}</p>
  </div>
</template>
