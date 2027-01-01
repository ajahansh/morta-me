<script setup>
import { computed } from 'vue'
import { euro, percent } from '../../format'
import { formatDay } from '../../news'
import { DE_RULES, ESTIMATES } from './rules'

const props = defineProps({
  costs: { type: Object, required: true }, // From useCosts() in costs.js.
  plan: { type: Object, required: true }, // From useLoan() in loan.js.
  t: { type: Object, required: true },
  lang: { type: String, required: true },
})
const tooMuchDebt = computed(() => props.costs.debtShare > ESTIMATES.lending.maxShare)
const share = (v) => percent(Math.round(v * 1000) / 1000, props.lang)
</script>

<template>
  <div class="tax-card space-y-6">
    <div class="space-y-2">
      <label for="state" class="tiny-label-indigo">{{ t.state }}</label>
      <select id="state" v-model="costs.code" class="select-field w-full">
        <option v-for="[code, name, rate] in costs.states" :key="code" :value="code">{{ name }} · {{ percent(rate / 100, lang) }}</option>
      </select>
    </div>
    <p class="hint">
      {{ t.stateHint }}
      <a :href="DE_RULES.transferTax.source" target="_blank" rel="noopener" class="underline">{{ t.source }}</a>, {{ t.checkedOn(formatDay(DE_RULES.checkedOn)) }}.
    </p>
    <div class="grid grid-cols-2 gap-4">
      <div class="edit-cell"><label for="tax-amount">{{ t.taxAmount }}</label><input id="tax-amount" type="number" :value="costs.tax" readonly></div>
      <div class="edit-cell"><label for="movables">{{ t.movables }}</label><input id="movables" type="number" min="0" v-model="costs.movables"></div>
      <div class="edit-cell"><label for="purchase-deed">{{ t.purchaseDeed }}</label><input id="purchase-deed" type="number" :value="costs.deed" readonly></div>
      <div class="edit-cell"><label for="charge-deed">{{ t.chargeDeed }}</label><input id="charge-deed" type="number" :value="costs.charge" readonly></div>
      <div class="edit-cell"><label for="agent-rate">{{ t.agentRate }}</label><input id="agent-rate" type="number" min="0" step="0.01" v-model="costs.agentRate"></div>
      <slot /><!-- The selling costs, which every country has. -->
    </div>
    <p class="hint">{{ t.deedHint[0] }} <a :href="DE_RULES.fees.source" target="_blank" rel="noopener" class="underline">{{ t.deedHint[1] }}</a>{{ t.deedHint[2] }}</p>
    <p class="hint">{{ t.agentHint(euro(costs.agent, lang)) }} <a :href="ESTIMATES.agent.source" target="_blank" rel="noopener" class="underline">{{ t.source }}</a></p>

    <div class="space-y-2">
      <label for="use" class="tiny-label-indigo">{{ t.use }}</label>
      <select id="use" v-model="costs.use" class="select-field w-full">
        <option value="own">{{ t.ownHome }}</option>
        <option value="let">{{ t.letHome }}</option>
      </select>
    </div>
    <div v-if="costs.use === 'let'" class="grid grid-cols-2 gap-4">
      <div class="edit-cell"><label for="tax-rate">{{ t.taxRate }}</label><input id="tax-rate" type="number" min="0" max="60" step="0.1" v-model="costs.taxRate"></div>
      <div class="edit-cell"><label for="building-share">{{ t.buildingShare }}</label><input id="building-share" type="number" min="0" max="100" v-model="costs.buildingShare"></div>
    </div>
    <p class="hint">
      {{ costs.use === 'own' ? t.ownHint : t.letHint }}
      <a :href="DE_RULES.gain.source" target="_blank" rel="noopener" class="underline">{{ t.source }}</a>
    </p>

    <div class="space-y-2">
      <label for="shift" class="tiny-label-indigo">{{ t.shift }}</label>
      <select id="shift" v-model.number="plan.shift" class="select-field w-full">
        <option v-for="v in [0, -1, -2, 1]" :key="v" :value="v">{{ t.shiftOptions[v] }}</option>
      </select>
    </div>
    <p class="hint">{{ t.shiftHint(formatDay(ESTIMATES.bondYields.day)) }} <a :href="ESTIMATES.bondYields.source" target="_blank" rel="noopener" class="underline">{{ t.source }}</a></p>

    <div class="edit-cell"><label for="income">{{ t.income }}</label><input id="income" type="number" min="0" v-model="costs.income"></div>
    <p class="hint">
      <span :class="{ 'font-bold text-rose-600': tooMuchDebt }">{{ t.debtShare(share(costs.debtShare)) }}</span>
      {{ t.maxLoan(euro(costs.maxLoan, lang)) }}
      <a :href="ESTIMATES.lending.source" target="_blank" rel="noopener" class="underline">{{ t.source }}</a>
    </p>
  </div>
</template>
