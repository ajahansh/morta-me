<script setup>
import { computed } from 'vue'
import { euro, percent } from '../../format'
import { formatDay } from '../../news'
import { TAX_OPTIONS } from './costs'
import { BE_RULES, ruleOn } from './rules'

const props = defineProps({
  costs: { type: Object, required: true }, // From useCosts() in costs.js.
  t: { type: Object, required: true },
  lang: { type: String, required: true },
})
const source = computed(() => props.costs.isCustom ? null : BE_RULES.registration[props.costs.option.regime].source)
const note = computed(() => {
  const { t, lang, costs } = props
  if (costs.isCustom) return ''
  const { rate, exempt, exemptMaxPrice } = ruleOn(BE_RULES.registration[costs.option.regime].versions, costs.agreementDate)
  const text = percent(rate, lang)
  if (!exempt) return text
  return costs.price <= exemptMaxPrice ? t.exemptBelow(text, euro(exempt, lang)) : t.exemptLost(text, euro(exemptMaxPrice, lang))
})
</script>

<template>
  <div class="tax-card space-y-6">
    <div class="space-y-2">
      <label for="region" class="tiny-label-indigo">{{ t.registrationTax }}</label>
      <div class="flex gap-2">
        <select id="region" v-model="costs.selectedId" class="select-field">
          <option v-for="tax in TAX_OPTIONS" :key="tax.id" :value="tax.id">{{ t.taxes[tax.id] }}</option>
        </select>
        <input v-if="costs.isCustom" type="number" step="0.001" v-model="costs.customRate" :aria-label="t.customRate" class="select-field-sm">
      </div>
      <p v-if="note" class="hint">{{ note }}. <a :href="source" target="_blank" rel="noopener" class="underline">{{ t.source }}</a>, {{ t.checkedOn(formatDay(BE_RULES.checkedOn)) }}.</p>
    </div>
    <div v-if="costs.isFlandersOwnHome" class="space-y-2">
      <label for="agreement" class="tiny-label-indigo">{{ t.agreement }}</label>
      <input id="agreement" type="date" v-model="costs.agreementDate" class="select-field w-full">
      <p class="hint">{{ t.agreementHint }}</p>
      <label v-if="costs.askCoreCity" class="flex items-center gap-2 text-xs font-bold text-slate-600">
        <input type="checkbox" v-model="costs.coreCity"> {{ t.coreCity }}
      </label>
    </div>
    <div class="grid grid-cols-2 gap-4">
      <div class="edit-cell"><label for="tax-amount">{{ t.taxAmount }}</label><input id="tax-amount" type="number" v-model="costs.tax" :readonly="!costs.isCustom"></div>
      <div class="edit-cell"><label for="purchase-deed">{{ t.purchaseDeed }}</label><input id="purchase-deed" type="number" step="0.01" v-model="costs.purchaseDeed"></div>
      <div class="edit-cell"><label for="mortgage-deed">{{ t.mortgageDeed }}</label><input id="mortgage-deed" type="number" step="0.01" v-model="costs.mortgageDeed"></div>
      <slot /><!-- The selling costs, which every country has. -->
    </div>
    <p class="hint">{{ t.deedHint[0] }} <a :href="BE_RULES.deeds.source" target="_blank" rel="noopener" class="underline">{{ t.deedHint[1] }}</a> {{ t.deedHint[2] }}</p>
  </div>
</template>
