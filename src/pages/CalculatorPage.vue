<script setup>
import App from '../App.vue'
import GuideLinks from './GuideLinks.vue'
import NewsList from './NewsList.vue'
import { useCountry } from '../country'
import { pageFor } from '../pages'
import { siteTexts } from '../site-texts'

const props = defineProps({ page: { type: Object, required: true } })
const heading = useCountry().texts[props.page.lang].newsHeading
</script>

<template>
  <App :page="page" />
  <section class="bg-[#F8FAFC] font-sans px-4 pb-12 md:px-12 text-slate-900">
    <div class="max-w-7xl mx-auto bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6 md:p-10 mb-8">
      <GuideLinks :page="page" />
    </div>
    <div class="max-w-7xl mx-auto bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6 md:p-10">
      <h2 class="text-2xl font-bold mb-8">{{ heading }}</h2>
      <NewsList :lang="page.lang" :max="3" />
      <a :href="pageFor(page, 'news').path" class="inline-block mt-8 font-semibold text-indigo-600 hover:underline">{{ siteTexts[page.lang].all }}</a>
    </div>
  </section>
</template>
