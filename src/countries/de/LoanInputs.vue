<script setup>
// Shown inside the grid of the loan panel. The rate and the bank's costs stand next to these cells.
defineProps({
  plan: { type: Object, required: true }, // From useLoan() in loan.js.
  t: { type: Object, required: true },
  lang: { type: String, required: true },
})
</script>

<template>
  <div class="input-cell"><label for="start-repayment">{{ t.startRepayment }}</label><input id="start-repayment" type="number" min="1" max="100" step="0.1" v-model="plan.startRepayment"></div>
  <div class="input-cell col-span-2">
    <div class="flex justify-between items-center mb-1">
      <label for="fixed-years">{{ t.fixedYears }}</label>
      <span class="text-sm font-black text-indigo-600">{{ t.years(plan.fixedYears) }}</span>
    </div>
    <input id="fixed-years" type="range" v-model.number="plan.fixedYears" min="5" max="30" step="1" class="range-slider mt-2">
  </div>
  <div class="input-cell"><label for="later-rate">{{ t.laterRate }}</label><input id="later-rate" type="number" min="0" step="0.01" v-model="plan.laterRate"></div>
  <div class="input-cell"><label for="extra">{{ t.extra }}</label><input id="extra" type="number" min="0" step="100" v-model="plan.extra"></div>
  <p class="hint col-span-2">{{ t.loanHint(t.years(plan.years)) }}</p>
</template>
