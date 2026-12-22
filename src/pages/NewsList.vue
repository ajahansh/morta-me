<script setup>
import { computed } from 'vue'
import { formatDay, headlines, ruleChanges, texts } from '../news'

const props = defineProps({ lang: { type: String, required: true }, max: { type: Number, default: 40 } })
const t = computed(() => texts[props.lang])
const changes = computed(() => ruleChanges(props.lang).slice(0, props.max))
const items = computed(() => headlines(props.lang).slice(0, props.max))
</script>

<template>
  <div class="grid md:grid-cols-2 gap-10">
    <div>
      <h3 class="text-sm font-bold text-indigo-600 mb-4">{{ t.changes }}</h3>
      <ul class="space-y-4">
        <li v-for="item in changes" :key="item.url">
          <a :href="item.url" target="_blank" rel="noopener" class="font-semibold text-slate-800 hover:text-indigo-600">{{ item.title }}</a>
          <p class="text-sm text-slate-500 mt-1">{{ t.from }} {{ formatDay(item.date) }} · {{ item.source }}</p>
        </li>
      </ul>
    </div>
    <div>
      <h3 class="text-sm font-bold text-indigo-600 mb-4">{{ t.headlines }}</h3>
      <p v-if="!items.length" class="text-sm text-slate-500">{{ t.none }}</p>
      <ul class="space-y-4">
        <li v-for="item in items" :key="item.url">
          <a :href="item.url" target="_blank" rel="noopener" class="font-semibold text-slate-800 hover:text-indigo-600">{{ item.title }}</a>
          <p class="text-sm text-slate-500 mt-1">{{ formatDay(item.date) }} · {{ item.source }}</p>
        </li>
      </ul>
    </div>
  </div>
</template>
