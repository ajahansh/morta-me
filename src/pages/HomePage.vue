<script setup>
// The start page, used once more than one country is live. It asks for the country and the language, and assumes neither.
import { openCountries } from '../countries'
import { LANGS, LANGUAGE_NAMES } from '../languages'
import { pages } from '../pages'
import { siteTexts } from '../site-texts'

const path = (country, lang) => pages.find((p) => p.id === 'calculator' && p.country === country && p.lang === lang).path
</script>

<template>
  <main class="min-h-screen bg-[#F8FAFC] font-sans p-4 md:p-12 text-slate-900">
    <div class="max-w-4xl mx-auto space-y-10">
      <p class="flex items-center gap-3 text-2xl font-black"><img src="/logo.svg" alt="" class="w-10 h-10"> MortaMe.</p>
      <div>
        <h1 class="text-3xl font-bold mb-4">{{ siteTexts.en.choose }}</h1>
        <p v-for="lang in LANGS.filter((l) => l !== 'en')" :key="lang" :lang="lang" class="text-slate-600">{{ siteTexts[lang].choose }}</p>
      </div>
      <ul class="grid sm:grid-cols-2 gap-6">
        <li v-for="c in openCountries" :key="c.id" class="bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
          <h2 class="flex items-center gap-3 text-xl font-bold mb-4"><span class="flag" :style="{ background: c.flag }"></span> {{ c.names.en }}</h2>
          <ul class="grid grid-cols-2 gap-2">
            <li v-for="lang in LANGS" :key="lang">
              <a :href="path(c.id, lang)" :lang="lang" :hreflang="lang" class="block px-4 py-3 rounded-2xl bg-slate-50 font-semibold text-indigo-600 hover:bg-indigo-50">{{ LANGUAGE_NAMES[lang] }}<span class="sr-only">: {{ c.names[lang] }}</span></a>
            </li>
          </ul>
        </li>
      </ul>
    </div>
  </main>
</template>
