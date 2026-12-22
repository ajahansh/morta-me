<script setup>
import { computed } from 'vue'
import { texts } from '../news'
import { pageFor, translations } from '../pages'

const props = defineProps({ page: { type: Object, required: true } })
const calculator = computed(() => pageFor('calculator', props.page.lang))
</script>

<template>
  <header class="flex flex-wrap justify-between items-center gap-4">
    <a :href="calculator.path" class="flex items-center gap-3 text-2xl font-black">
      <img src="/logo.svg" alt="" class="w-10 h-10"> MortaMe.
    </a>
    <nav class="flex items-center gap-4 text-sm font-semibold text-slate-600">
      <a :href="calculator.path" class="hover:text-indigo-600">{{ texts[page.lang].calculator }}</a>
      <a :href="pageFor('contact', page.lang).path" class="hover:text-indigo-600">Contact</a>
      <a v-for="p in translations(page)" :key="p.path" :href="p.path" :lang="p.lang" :hreflang="p.lang"
        :aria-current="p.lang === page.lang ? 'page' : undefined"
        :class="p.lang === page.lang ? 'text-indigo-600' : 'hover:text-indigo-600'">{{ p.lang.toUpperCase() }}</a>
    </nav>
  </header>
</template>
