<script setup>
import { pageFor, pages } from '../pages'
</script>

<template>
  <main class="min-h-screen bg-[#F8FAFC] font-sans p-8 md:p-24 text-slate-900">
    <h1 class="text-3xl font-bold mb-4">Page not found</h1>
    <p class="text-slate-600 mb-8">Pagina niet gevonden · Page introuvable</p>
    <a :href="pageFor('calculator', 'en').path" class="font-semibold text-indigo-600 underline">Go to the calculator</a>
    <ul class="mt-4 space-y-2">
      <li v-for="p in pages.filter((p) => p.view === 'news')" :key="p.path">
        <a :href="p.path" :lang="p.lang" class="text-indigo-600 underline">{{ p.title.split(' | ')[0] }}</a>
      </li>
    </ul>
  </main>
</template>
