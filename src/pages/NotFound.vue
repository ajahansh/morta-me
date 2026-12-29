<script setup>
import { openCountries } from '../countries'
import { LANGS } from '../languages'
import { pages } from '../pages'

const calculators = (country) => LANGS.map((lang) => pages.find((p) => p.id === 'calculator' && p.country === country && p.lang === lang))
</script>

<template>
  <main class="min-h-screen bg-[#F8FAFC] font-sans p-8 md:p-24 text-slate-900">
    <h1 class="text-3xl font-bold mb-4">Page not found</h1>
    <p class="text-slate-600 mb-8"><span lang="nl">Pagina niet gevonden</span> · <span lang="fr">Page introuvable</span> · <span lang="de">Seite nicht gefunden</span></p>
    <ul v-for="c in openCountries" :key="c.id" class="mb-6 space-y-2">
      <li v-for="p in calculators(c.id)" :key="p.path"><a :href="p.path" :lang="p.lang" class="font-semibold text-indigo-600 underline">{{ p.title.split(' | ')[0] }}</a></li>
    </ul>
  </main>
</template>
