<script setup>
import GuideLinks from './GuideLinks.vue'
import SiteHeader from './SiteHeader.vue'
import { useCountry } from '../country'
import { formatDay } from '../news'
import { pageFor } from '../pages'
import { guideTexts, siteTexts } from '../site-texts'

const props = defineProps({ page: { type: Object, required: true } })
const { id, lang } = props.page
const { checkedOn, guides } = useCountry()
const guide = guides[id][lang]()
const t = guideTexts[lang]
</script>

<template>
  <div class="min-h-screen bg-[#F8FAFC] font-sans p-4 md:p-12 text-slate-900">
    <div class="max-w-4xl mx-auto space-y-10">
      <SiteHeader :page="page" />

      <main class="space-y-10">
        <article class="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 md:p-10 space-y-10">
          <div>
            <h1 class="text-2xl sm:text-3xl font-bold break-words hyphens-auto mb-4">{{ guide.heading }}</h1>
            <p class="text-lg leading-relaxed text-slate-700">{{ guide.intro }}</p>
          </div>

          <section v-for="section in guide.sections" :key="section.title" class="space-y-4">
            <h2 class="text-xl font-bold">{{ section.title }}</h2>
            <p v-for="line in section.text" :key="line" class="leading-relaxed text-slate-700">{{ line }}</p>
            <p v-if="section.conditions" class="font-semibold">{{ t.conditions }}</p>
            <ul v-if="section.list ?? section.conditions" class="list-disc pl-5 space-y-2 leading-relaxed text-slate-700">
              <li v-for="line in section.list ?? section.conditions" :key="line">{{ line }}</li>
            </ul>
            <div v-if="section.table" class="overflow-x-auto" tabindex="0" role="region" :aria-label="section.table.caption">
              <table class="w-full text-[11px] sm:text-sm text-right tabular-nums">
                <caption class="text-left text-sm text-slate-500 mb-3">{{ section.table.caption }}</caption>
                <thead class="text-slate-500 align-bottom">
                  <tr><th v-for="(name, i) in section.table.head" :key="i" scope="col" class="py-2 font-semibold" :class="i ? 'pl-2 sm:pl-4' : 'text-left'">{{ name }}</th></tr>
                </thead>
                <tbody>
                  <tr v-for="(row, r) in section.table.rows" :key="r" class="border-t border-slate-100" :class="{ 'font-bold': r >= section.table.strongFrom }">
                    <template v-for="(cell, i) in row" :key="i">
                      <th v-if="i === 0" scope="row" class="py-2 text-left font-semibold">{{ cell }}</th>
                      <td v-else class="py-2 pl-2 sm:pl-4 whitespace-nowrap">{{ cell }}</td>
                    </template>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <a :href="pageFor(page, 'calculator').path" class="inline-block px-6 py-3 rounded-2xl bg-indigo-600 text-white font-bold hover:bg-indigo-700">{{ t.open }}</a>

          <footer class="border-t border-slate-100 pt-6 text-sm text-slate-600 space-y-2">
            <p>{{ t.sources }}:
              <template v-for="([name, url], i) in guides[id].sources" :key="url"><template v-if="i">, </template><a :href="url" target="_blank" rel="noopener" class="underline hover:text-indigo-600">{{ name }}</a></template>.
              {{ t.checked }} {{ formatDay(checkedOn) }}.</p>
            <p>{{ t.notAdvice }}</p>
            <p>{{ siteTexts[lang].wrong }} <a :href="pageFor(page, 'contact').path" class="underline hover:text-indigo-600">{{ siteTexts[lang].tell }}</a></p>
          </footer>
        </article>

        <section class="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 md:p-10">
          <GuideLinks :page="page" />
          <a :href="pageFor(page, 'news').path" class="inline-block mt-6 font-semibold text-indigo-600 hover:underline">{{ siteTexts[lang].all }}</a>
        </section>
      </main>
    </div>
  </div>
</template>
