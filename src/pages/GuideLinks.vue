<script setup>
import { computed } from 'vue'
import { useCountry } from '../country'
import { pageFor } from '../pages'
import { guideTexts } from '../site-texts'

const props = defineProps({ page: { type: Object, required: true } })
const { guides } = useCountry()
const links = computed(() => Object.keys(guides).filter((id) => id !== props.page.id)
  .map((id) => ({ path: pageFor(props.page, id).path, text: guides[id][props.page.lang]().heading })))
</script>

<template>
  <h2 class="text-2xl font-bold mb-6">{{ guideTexts[page.lang].more }}</h2>
  <ul class="space-y-3">
    <li v-for="link in links" :key="link.path"><a :href="link.path" class="font-semibold text-indigo-600 hover:underline">{{ link.text }}</a></li>
  </ul>
</template>
