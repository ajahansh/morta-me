<script setup>
import PagePickers from './PagePickers.vue'
import { pageFor } from '../pages'

defineProps({ page: { type: Object, required: true } })
</script>

<template>
  <header class="flex flex-wrap justify-center sm:justify-between items-center gap-4">
    <a :href="pageFor(page, 'calculator').path" class="flex items-center gap-3 text-2xl font-black">
      <img src="/logo.svg" alt="" class="w-10 h-10"> MortaMe.
    </a>
    <PagePickers :page="page" />
  </header>
</template>
