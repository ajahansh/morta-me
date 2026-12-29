<script setup>
import { computed } from 'vue'
import NewsList from './NewsList.vue'
import SiteHeader from './SiteHeader.vue'
import { useCountry } from '../country'
import { formatDay, rules } from '../news'
import { pageFor } from '../pages'
import { siteTexts } from '../site-texts'

const props = defineProps({ page: { type: Object, required: true } })
const lang = computed(() => props.page.lang)
const t = computed(() => siteTexts[lang.value])
const { news, texts } = useCountry()
</script>

<template>
  <div class="min-h-screen bg-[#F8FAFC] font-sans p-4 md:p-12 text-slate-900">
    <div class="max-w-5xl mx-auto space-y-10">
      <SiteHeader :page="page" />

      <main class="space-y-10">
        <section class="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 md:p-10">
          <h1 class="text-2xl sm:text-3xl font-bold break-words hyphens-auto mb-8">{{ texts[lang].newsHeading }}</h1>
          <NewsList :lang="lang" />
        </section>

        <section class="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 md:p-10">
          <h2 class="text-2xl font-bold mb-3">{{ t.rules }}</h2>
          <p class="text-slate-600 mb-6 max-w-3xl">{{ t.rulesIntro }}</p>
          <ul class="divide-y divide-slate-100">
            <li v-for="rule in rules(news, lang)" :key="rule.id" class="py-4 md:flex justify-between gap-6">
              <div>
                <p class="font-semibold">{{ rule.label }}</p>
                <p class="text-sm text-slate-500">
                  <a :href="rule.url" target="_blank" rel="noopener" class="underline hover:text-indigo-600">{{ rule.source }}</a>
                  <template v-if="!rule.official"> · {{ t.unofficial }}</template>
                </p>
                <p v-if="rule.review" class="text-sm font-semibold text-amber-700 mt-1">{{ t.review }}</p>
              </div>
              <p v-if="rule.checked" class="text-sm text-slate-500 md:text-right shrink-0">{{ t.checked }}: {{ formatDay(rule.checked) }}</p>
            </li>
          </ul>
          <p class="mt-6 text-sm text-slate-600">{{ t.wrong }}
            <a :href="pageFor(page, 'contact').path" class="underline hover:text-indigo-600">{{ t.tell }}</a>
          </p>
        </section>
      </main>
    </div>
  </div>
</template>
