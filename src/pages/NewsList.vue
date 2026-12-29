<script setup>
import { computed } from 'vue'
import { useCountry } from '../country'
import { formatDay, headlines, ruleChanges } from '../news'
import { siteTexts } from '../site-texts'

const props = defineProps({ lang: { type: String, required: true }, max: { type: Number, default: 40 } })
const { news } = useCountry()
const t = computed(() => siteTexts[props.lang])
const changes = computed(() => ruleChanges(news, props.lang).slice(0, props.max))
const items = computed(() => headlines(news, props.lang, props.max))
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
          <a :href="item.url" :lang="item.lang" :hreflang="item.lang" target="_blank" rel="noopener" class="font-semibold text-slate-800 hover:text-indigo-600">{{ item.title }}</a>
          <p class="text-sm text-slate-500 mt-1">{{ formatDay(item.date) }} · {{ item.source }}<template v-if="item.lang"> · {{ item.lang.toUpperCase() }}</template></p>
        </li>
      </ul>
    </div>
  </div>
</template>
