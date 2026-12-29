<script setup>
// Two separate choices: the country the numbers are about, and the language of the text.
// Both are plain links, so they work without JavaScript and search engines can follow them.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ChevronDown } from 'lucide-vue-next'
import { countries } from '../countries'
import { LANGUAGE_NAMES } from '../languages'
import { inCountry, pageFor, translations } from '../pages'
import { siteTexts } from '../site-texts'

const props = defineProps({ page: { type: Object, required: true } })
const lang = props.page.lang
const t = siteTexts[lang]
const current = countries.find((c) => c.id === props.page.country)
const options = computed(() => countries.map((c) => ({ ...c, path: inCountry(props.page, c.id)?.path })))

const menu = ref(null)
const close = (event) => {
  if (event.type === 'keydown' ? event.key === 'Escape' : !menu.value?.contains(event.target)) menu.value?.removeAttribute('open')
}
onMounted(() => { for (const type of ['click', 'keydown']) document.addEventListener(type, close) })
onBeforeUnmount(() => { for (const type of ['click', 'keydown']) document.removeEventListener(type, close) })
</script>

<template>
  <div class="relative flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm font-semibold text-slate-600">
    <nav class="flex gap-4">
      <a v-if="page.id !== 'calculator'" :href="pageFor(page, 'calculator').path" class="hover:text-indigo-600">{{ t.calculator }}</a>
      <a :href="pageFor(page, 'contact').path" class="hover:text-indigo-600">{{ t.contact }}</a>
    </nav>
    <nav :aria-label="t.country">
      <details ref="menu" class="sm:relative">
        <summary class="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:border-indigo-300">
          <span class="flag" :style="{ background: current.flag }"></span>
          <span class="sr-only">{{ t.country }}:</span> {{ current.names[lang] }} <ChevronDown :size="14" aria-hidden="true" />
        </summary>
        <ul class="absolute z-50 mt-2 inset-x-0 mx-auto w-60 p-2 sm:mx-0 bg-white rounded-2xl shadow-xl border border-slate-100">
          <li v-for="c in options" :key="c.id">
            <a v-if="c.path" :href="c.path" :aria-current="c.id === page.country ? 'true' : undefined"
              class="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-indigo-50" :class="{ 'text-indigo-600': c.id === page.country }">
              <span class="flag" :style="{ background: c.flag }"></span> {{ c.names[lang] }}
            </a>
            <span v-else class="flex items-center gap-3 px-3 py-2 font-medium text-slate-500">
              <span class="flag opacity-60" :style="{ background: c.flag }"></span> {{ c.names[lang] }} <span class="ml-auto text-xs">{{ t.soon }}</span>
            </span>
          </li>
        </ul>
      </details>
    </nav>
    <nav :aria-label="t.language" class="flex rounded-xl bg-white border border-slate-200 p-1">
      <a v-for="p in translations(page)" :key="p.lang" :href="p.path" :lang="p.lang" :hreflang="p.lang"
        :title="LANGUAGE_NAMES[p.lang]" :aria-label="LANGUAGE_NAMES[p.lang]" :aria-current="p.lang === lang ? 'true' : undefined"
        class="px-2.5 py-1 rounded-lg" :class="p.lang === lang ? 'bg-indigo-600 text-white' : 'hover:text-indigo-600'">{{ p.lang.toUpperCase() }}</a>
    </nav>
  </div>
</template>
