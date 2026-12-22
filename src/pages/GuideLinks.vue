<script setup>
import { computed } from 'vue'
import { guideIds, guideTexts, guides } from '../guides'
import { pageFor } from '../pages'

const props = defineProps({ lang: { type: String, required: true }, except: { type: String, default: '' } })
const links = computed(() => guideIds.filter((id) => id !== props.except)
  .map((id) => ({ path: pageFor(id, props.lang).path, text: guides[id][props.lang]().heading })))
</script>

<template>
  <h2 class="text-2xl font-bold mb-6">{{ guideTexts[lang].more }}</h2>
  <ul class="space-y-3">
    <li v-for="link in links" :key="link.path"><a :href="link.path" class="font-semibold text-indigo-600 hover:underline">{{ link.text }}</a></li>
  </ul>
</template>
