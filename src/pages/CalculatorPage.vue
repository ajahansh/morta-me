<script setup>
import App from '../App.vue'
import GuideLinks from './GuideLinks.vue'
import NewsList from './NewsList.vue'
import { texts } from '../news'
import { pageFor } from '../pages'

defineProps({ page: { type: Object, required: true } })
</script>

<template>
  <App :page="page" />
  <section class="bg-[#F8FAFC] font-sans px-4 pb-12 md:px-12 text-slate-900">
    <div class="max-w-7xl mx-auto bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6 md:p-10 mb-8">
      <GuideLinks :lang="page.lang" />
    </div>
    <div class="max-w-7xl mx-auto bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6 md:p-10">
      <h2 class="text-2xl font-bold mb-8">{{ texts[page.lang].heading }}</h2>
      <NewsList :lang="page.lang" :max="3" />
      <a :href="pageFor('news', page.lang).path" class="inline-block mt-8 font-semibold text-indigo-600 hover:underline">{{ texts[page.lang].all }}</a>
    </div>
  </section>
</template>
