<script setup>
import { nextTick, onMounted, ref } from 'vue'
import SiteHeader from './SiteHeader.vue'
import { FIELDS, contactTexts } from '../contact'

const props = defineProps({ page: { type: Object, required: true } })
const t = contactTexts[props.page.lang]
const state = ref('loading') // loading, ready, sending or sent
const error = ref('')
const cameFrom = ref('')
const status = ref(null)

onMounted(() => {
  state.value = 'ready' // Before this, the browser would send the form by itself and show the raw answer.
  // Only the address of a page on this site, never of another site.
  if (document.referrer.startsWith(`${location.origin}/`)) cameFrom.value = new URL(document.referrer).pathname
})

async function send(event) {
  if (state.value !== 'ready') return
  const body = new FormData(event.target)
  state.value = 'sending'
  error.value = ''
  try {
    const response = await fetch('/api/contact', { method: 'POST', body })
    const result = await response.json()
    if (!result.ok) throw new Error(result.error)
    state.value = 'sent'
    await nextTick()
    status.value?.focus()
  } catch (e) {
    error.value = t.errors[e.message] ?? t.errors.other
    state.value = 'ready'
  }
}
</script>

<template>
  <div class="min-h-screen bg-[#F8FAFC] font-sans p-4 md:p-12 text-slate-900">
    <div class="max-w-2xl mx-auto space-y-10">
      <SiteHeader :page="page" />

      <main class="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 md:p-10">
        <h1 class="text-2xl sm:text-3xl font-bold break-words hyphens-auto mb-3">{{ t.heading }}</h1>

        <div v-if="state === 'sent'">
          <p ref="status" tabindex="-1" role="status" class="text-lg leading-relaxed text-slate-700 outline-none">{{ t.sent }}</p>
          <button type="button" class="mt-6 font-semibold text-indigo-600 hover:underline" @click="state = 'ready'">{{ t.another }}</button>
        </div>

        <template v-else>
          <p class="leading-relaxed text-slate-700 mb-8">{{ t.intro }}</p>
          <form method="post" action="/api/contact" class="space-y-6" @submit.prevent="send">
            <div>
              <label for="message" class="label">{{ t.message }}</label>
              <textarea id="message" name="message" required rows="6" :maxlength="FIELDS.message" aria-describedby="message-hint" class="field resize-y"></textarea>
              <p id="message-hint" class="note">{{ t.hint }}</p>
            </div>
            <div class="grid sm:grid-cols-2 gap-6">
              <div>
                <label for="name" class="label">{{ t.name }}</label>
                <input id="name" name="name" type="text" autocomplete="name" :maxlength="FIELDS.name" class="field">
              </div>
              <div>
                <label for="email" class="label">{{ t.email }}</label>
                <input id="email" name="email" type="email" autocomplete="email" :maxlength="FIELDS.email" aria-describedby="email-hint" class="field">
                <p id="email-hint" class="note">{{ t.emailHint }}</p>
              </div>
            </div>
            <!-- A trap for spam programs. People and screen readers do not get this field. -->
            <div class="hidden" aria-hidden="true">
              <label for="website">Website</label>
              <input id="website" name="website" type="text" tabindex="-1" autocomplete="off">
            </div>
            <input type="hidden" name="page" :value="cameFrom">
            <p v-if="error" role="alert" class="font-semibold text-rose-600">{{ error }}</p>
            <div class="flex flex-col sm:flex-row sm:items-center gap-5">
              <button type="submit" :disabled="state !== 'ready'" class="shrink-0 px-8 py-4 rounded-2xl bg-indigo-600 text-white font-bold shadow-lg transition-colors hover:bg-indigo-700 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600">{{ state === 'sending' ? t.sending : t.send }}</button>
              <p class="text-sm text-slate-500">{{ t.privacy }}</p>
            </div>
          </form>
        </template>
      </main>
    </div>
  </div>
</template>

<style scoped>
.label { @apply block font-semibold mb-2; }
.field { @apply w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-base text-slate-900 transition-colors focus:bg-white focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-200; }
.note { @apply mt-2 text-sm text-slate-500; }
</style>
