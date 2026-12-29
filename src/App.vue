<script setup>
import { ref, computed, watch, reactive } from 'vue'
import { repaymentTable, breakEven } from './mortgage'
import { useCountry } from './country'
import { messages } from './i18n'
import { euro, euroCents, percent } from './format'
import { pageFor } from './pages'
import PagePickers from './pages/PagePickers.vue'
import gsap from 'gsap'
// Served from this site, so no visitor data goes to a font provider.
import '@fontsource/inter/400.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/800.css'
import '@fontsource/playfair-display/700.css'
import '@fontsource/playfair-display/900.css'
import { 
  Wallet, Calendar, Info, Scale, Landmark,
  BarChart3, Target, TrendingUp, Heart
} from 'lucide-vue-next'

const SUPPORT_URL = 'https://buy.stripe.com/14A5kwf7894wdmu8uFfYY00'
const PAYPAL_URL = 'https://paypal.me/ajahansh'

const props = defineProps({ page: { type: Object, required: true } })
const lang = props.page.lang // Each language and each country is its own page, so these never change.
const country = useCountry()
const t = { ...messages[lang], ...country.texts[lang] }
const contactPath = pageFor(props.page, 'contact').path
const format = (v) => euro(v, lang)
const formatDec = (v) => euroCents(v, lang)

// --- INPUT ---
const { start } = country
const propertyPrice = ref(start.price)
const loanAmount = ref(start.loan)
const annualRate = ref(start.rate)
const rounding = ref('exact')
const linear = ref(false) // Only some countries offer this choice (askRepayment).
const adminFees = ref(start.adminFee)
const sellingCosts = ref(start.sellingCosts)
const saleYear = ref(5)
const rentSaved = ref(0)

const num = (v) => Number(v) || 0
const maxLoanShare = country.maxLoanShare ?? 1
const maxYears = country.maxYears ?? 30
// In some countries the rate is only fixed for a part of the loan. The country then brings its own loan inputs and its own table.
const plan = country.useLoan?.(computed(() => num(loanAmount.value)), computed(() => num(annualRate.value)))
const durationYears = plan ? computed(() => plan.years) : ref(start.years)
// In some countries the choice only changes the monthly rate, not how the payment is rounded.
const paymentRounding = computed(() => country.roundsPayment === false ? 'exact' : rounding.value)

// Taxes and deeds differ in every country, so the country brings its own inputs and its own sums.
const costs = country.useCosts(computed(() => num(propertyPrice.value)), computed(() => num(loanAmount.value)), {
  rate: computed(() => num(annualRate.value)),
  years: durationYears,
  adminFee: computed(() => num(adminFees.value)),
  plan,
})

// The loan keeps its share of the price when the price changes.
const loanShare = ref(loanAmount.value / propertyPrice.value)
watch(loanAmount, (loan) => {
  if (num(loan) > 0 && num(propertyPrice.value) > 0) loanShare.value = loan / propertyPrice.value
})
watch(propertyPrice, (price) => {
  if (num(price) > 0) loanAmount.value = Math.round(price * loanShare.value)
}, { flush: 'sync' })
watch(durationYears, (years) => { if (saleYear.value > years) saleYear.value = years })

// --- MATH & FINANCIALS ---
const totalMonths = computed(() => durationYears.value * 12)
const monthlyRate = computed(() => country.monthlyRate(num(annualRate.value), rounding.value))
const table = computed(() => plan ? plan.table : repaymentTable(num(loanAmount.value), monthlyRate.value, totalMonths.value, paymentRounding.value, { linear: linear.value }))
const monthlyPayment = computed(() => table.value[0]?.payment ?? 0) // The first one. It only changes over time for a linear loan.
const totalInterestPaid = computed(() => table.value.at(-1)?.interestSoFar ?? 0)
const firstInterest = computed(() => table.value[0]?.interest ?? 0)
const firstCapital = computed(() => table.value[0]?.capital ?? 0)
const share = (part) => monthlyPayment.value > 0 ? (part / monthlyPayment.value) * 100 : 0

const averageInterest = computed(() => totalInterestPaid.value > 0 ? totalInterestPaid.value / (num(loanAmount.value) + totalInterestPaid.value) : 0)

// Income tax saved because interest is deductible, in countries that have this: { perYear: [], once }.
const taxRelief = computed(() => costs.taxRelief?.({ table: table.value, adminFee: num(adminFees.value) }) ?? null)
const reliefUntil = (years) => taxRelief.value ? taxRelief.value.once + taxRelief.value.perYear.slice(0, years).reduce((sum, v) => sum + v, 0) : 0
const netFirstYear = computed(() => {
  const paid = table.value.slice(0, 12).reduce((sum, row) => sum + row.payment, 0)
  return (paid - (taxRelief.value?.perYear[0] ?? 0)) / 12
})

const buyingCosts = computed(() => num(costs.tax) + num(costs.fees) + num(adminFees.value))
const upfrontDeposit = computed(() => num(propertyPrice.value) - num(loanAmount.value))
const loanTooHigh = computed(() => upfrontDeposit.value < 0)
const totalUpfront = computed(() => upfrontDeposit.value + buyingCosts.value)

const breakEvenAt = (years) => breakEven({
  price: num(propertyPrice.value),
  buyingCosts: buyingCosts.value,
  sellingCosts: num(sellingCosts.value) + (costs.dueOnSale?.(years) ?? 0),
  table: table.value,
  penaltyOn: (balance) => country.earlyRepaymentFee({ balance, monthlyRate: monthlyRate.value, annualRate: num(annualRate.value), years, plan }),
  years,
  rentSaved: num(rentSaved.value),
  taxRelief: reliefUntil(years),
  insurance: num(costs.insurance),
  beforeTax: costs.priceBeforeTax && ((needed) => costs.priceBeforeTax(needed, years, num(sellingCosts.value))),
})
const sale = computed(() => breakEvenAt(saleYear.value))
const saleRows = computed(() => [1, 2, 3, 5, 10, 15, 20, 25, 30].filter(y => y <= durationYears.value).map(breakEvenAt))

// --- ANIMATION STATE ---
// This object holds the numbers currently visible to the user
const display = reactive({
  upfront: totalUpfront.value,
  monthly: monthlyPayment.value,
  resale: sale.value.withInterest
})

// --- GSAP TWEENING LOGIC ---
watch(
  [totalUpfront, monthlyPayment, () => sale.value.withInterest],
  ([upfront, monthly, resale]) => {
    // Kill any active animations on 'display' to prevent "glitching"
    gsap.killTweensOf(display);
    gsap.to(display, { duration: 0.5, ease: "power2.out", upfront, monthly, resale });
  }
);
</script>

<template>
  <div class="min-h-screen bg-[#F8FAFC] font-sans p-4 md:p-12 text-slate-900">
    <div class="max-w-7xl mx-auto space-y-10">
      
      <header class="flex flex-col md:flex-row justify-between items-center gap-8">
        <div class="flex items-center gap-5 group cursor-default">
          <img src="./assets/logo.svg" alt="" class="logo-animate w-14 h-14 md:w-16 md:h-16 object-contain flex-shrink-0" />
          
          <div class="flex flex-col justify-center">
            <p class="brand-header leading-none">MortaMe.</p>
            <h1 class="brand-sub">{{ t.heading }}</h1>
          </div>
        </div>

        <PagePickers :page="page" />
      </header>

      <div class="grid lg:grid-cols-12 gap-8 lg:gap-12">
        <section class="min-w-0 lg:col-span-5 space-y-8">
          <div class="glass-panel p-8 md:p-10">
            <div class="panel-tag">{{ t.configurator }}</div>
            
            <div class="space-y-10 mt-6">
              <div class="value-hero">
                <label for="price">{{ t.price }}</label>
                <div class="flex items-center">
                  <span class="currency">€</span>
                  <input id="price" type="number" v-model="propertyPrice" class="hero-input">
                </div>
              </div>

              <div class="space-y-6">
                <h2 class="fancy-title"><Landmark :size="20"/> {{ t.loanTerms }}</h2>
                <div class="control-card">
                  <div class="flex justify-between items-end mb-4">
                    <label class="tiny-label flex items-center gap-1 group relative cursor-help">
                      {{ t.loanAmount }}
                      <Info :size="12" class="text-slate-300 group-hover:text-indigo-500 transition-colors" />
                      <div class="custom-tooltip">
                        <p class="font-black mb-1 uppercase text-[9px] text-indigo-400">{{ t.borrowingRules }}</p>
                        {{ t.borrowingText }}
                      </div>
                    </label>
                    <div class="flex items-center font-serif text-2xl font-bold text-indigo-600">
                      €<input type="number" v-model="loanAmount" :aria-label="t.loanAmount" class="inline-input w-28 sm:w-36">
                    </div>
                  </div>
                  <input type="range" :value="(loanAmount/propertyPrice)*100" @input="loanAmount = Math.round(propertyPrice * ($event.target.value / 100))" min="10" :max="maxLoanShare * 100" :aria-label="t.ltv" class="range-slider">
                  <div class="flex justify-between mt-2 text-[10px] font-bold text-slate-400"><span>10%</span><span>{{ t.ltv }}: {{ propertyPrice > 0 ? Math.round((loanAmount/propertyPrice)*100) : 0 }}%</span></div>
                  
                  <div class="grid grid-cols-2 gap-4 mt-6">
                    <div class="input-cell">
                      <label for="rate">{{ t.rate }}</label>
                      <input id="rate" type="number" step="0.001" v-model="annualRate">
                    </div>
                    
                    <component v-if="plan" :is="country.LoanInputs" :plan="plan" :t="t" :lang="lang" />
                    <div v-else class="input-cell col-span-2 sm:col-span-1">
                      <div class="flex justify-between items-center mb-1">
                        <label for="duration">{{ t.duration }}</label>
                        <span class="text-sm font-black text-indigo-600">{{ t.years(durationYears) }}</span>
                      </div>
                      <input id="duration" type="range" v-model.number="durationYears" min="5" :max="maxYears" step="1" class="range-slider mt-2">
                      <div class="flex justify-between mt-1 text-[8px] font-black text-slate-400 uppercase tracking-tighter">
                        <span>{{ t.yearsShort(5) }}</span>
                        <span>{{ t.yearsShort(maxYears) }}</span>
                      </div>
                    </div>

                    <div class="input-cell"><label for="admin-fee">{{ t.adminFee }}</label><input id="admin-fee" type="number" v-model="adminFees"></div>
                    <div v-if="country.askRepayment" class="input-cell">
                      <label for="repayment">{{ t.repayment }}</label>
                      <select id="repayment" v-model="linear" class="bg-transparent font-bold text-sm outline-none text-slate-900 p-0 -mx-1.5 w-[calc(100%+0.75rem)]">
                        <option :value="false">{{ t.annuity }}</option>
                        <option :value="true">{{ t.linear }}</option>
                      </select>
                    </div>
                    <div v-if="country.askRounding" class="input-cell">
                      <label for="rounding">{{ t.rounding }}</label>
                      <select id="rounding" v-model="rounding" class="bg-transparent font-bold text-sm outline-none text-slate-900 w-full">
                        <option value="exact">{{ t.exact }}</option>
                        <option value="rounded">{{ t.rounded }}</option>
                      </select>
                    </div>
                  </div>
                  <p v-if="country.askRepayment" class="hint mt-4">{{ linear ? t.linearHint : t.annuityHint }}</p>
                  <p v-if="country.askRounding" class="hint mt-4">{{ t.roundingHint }}</p>
                  <p v-if="loanTooHigh" class="mt-4 text-xs font-bold text-rose-600" role="alert">{{ t.loanTooHigh }}</p>
                </div>
              </div>

              <div class="space-y-6">
                <h2 class="fancy-title group relative cursor-help">
                  <Scale :size="20"/> {{ t.notaryTaxes }}
                  <Info :size="14" class="text-slate-300 group-hover:text-indigo-500" />
                  <div class="custom-tooltip !left-0 !translate-x-0 w-64">
                    <p class="font-black mb-1 uppercase text-[9px] text-indigo-400">{{ t.regionalRules }}</p>
                    {{ t.regionalText }}
                  </div>
                </h2>
                <component :is="country.CostInputs" :costs="costs" v-bind="plan ? { plan } : {}" :t="t" :lang="lang">
                  <div class="edit-cell"><label for="selling-costs">{{ t.sellingCosts }}</label><input id="selling-costs" type="number" v-model="sellingCosts"></div>
                </component>
              </div>
            </div>
          </div>
        </section>

        <main class="min-w-0 lg:col-span-7 space-y-6">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div class="summary-card-dark group relative cursor-help">
              <span class="summary-label flex items-center gap-2">
                <Wallet :size="16"/> 
                {{ t.upfront }}
                <Info :size="14" class="text-white/40 group-hover:text-indigo-300 transition-all" />
              </span>
              <p class="summary-value">{{ format(display.upfront) }}</p>
              <p class="summary-footer">{{ t.upfrontParts }}</p>
              <div class="custom-tooltip w-full !bottom-4">
                <p class="font-black mb-1 uppercase text-[9px] text-indigo-400">{{ t.cashBreakdown }}</p>
                {{ t.cashText(format(upfrontDeposit), format(num(costs.tax)), format(buyingCosts - num(costs.tax))) }}
              </div>
            </div>
            
            <div class="summary-card-light">
              <span class="summary-label-indigo"><Calendar :size="16"/> {{ t.monthly }}</span>
              <p class="summary-value-dark">{{ formatDec(display.monthly) }}</p>
              <p class="summary-footer-dark">
                {{ t.fixedRate(percent(num(annualRate) / 100, lang), plan ? plan.fixedYears * 12 : totalMonths) }}
              </p>
              <p v-if="plan" class="mt-3 text-sm font-bold text-indigo-600">{{ plan.balance > 0 ? t.afterFixed(t.years(plan.fixedYears), format(plan.balance), formatDec(plan.laterPayment)) : t.repaidInFixed(t.years(plan.years)) }}</p>
              <p v-if="costs.insurance > 0" class="mt-3 text-sm font-bold text-indigo-600">{{ t.withInsurance(formatDec(monthlyPayment + costs.insurance), formatDec(costs.insurance)) }}</p>
              <p v-if="taxRelief" class="mt-3 text-sm font-bold text-indigo-600">{{ t.netMonthly(format(netFirstYear)) }}</p>
              <p v-if="linear" class="hint mt-2">{{ t.lastPayment(formatDec(table.at(-1)?.payment ?? 0)) }}</p>
            </div>
          </div>

          <div class="glass-panel-flat p-8 md:p-12 space-y-12">
            <div class="flex justify-between items-center border-b pb-6">
              <h2 class="fancy-title-large">{{ t.analysis }}</h2>
              <BarChart3 class="text-indigo-600" :size="28"/>
            </div>

            <div class="grid md:grid-cols-2 gap-12">
              <div class="space-y-4">
                <span class="label-bold flex items-center gap-2 group relative cursor-help">
                  <Target :size="16" class="text-rose-500"/> 
                  {{ t.breakEven }}
                  <Info :size="14" class="text-slate-300 group-hover:text-indigo-500 transition-colors" />
                  
                  <div class="custom-tooltip w-64">
                    <p class="font-black mb-1 uppercase text-[9px] text-rose-400">{{ t.breakEvenTitle }}</p>
                    {{ t.breakEvenText }}
                  </div>
                </span>
                <div class="highlight-box">
                  <div class="text-4xl font-serif font-black">{{ format(display.resale) }}</div>
                  <div class="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">{{ t.soldAfter(t.years(saleYear)) }}</div>
                  <input type="range" v-model.number="saleYear" min="1" :max="durationYears" step="1" class="range-slider mt-4" :aria-label="t.saleYear">
                  <p class="mt-4 text-xs font-bold text-slate-500">{{ t.withoutInterestLine }} {{ format(sale.withoutInterest) }}</p>
                </div>
                <label class="flex items-center justify-between gap-4 text-xs font-bold text-slate-600">
                  {{ t.rent }}
                  <input type="number" min="0" v-model="rentSaved" class="w-24 p-2 bg-slate-50 rounded-xl text-right outline-none">
                </label>
              </div>

              <div class="space-y-6">
                <span class="label-bold flex items-center gap-2"><TrendingUp :size="16" class="text-indigo-600"/> {{ t.firstPayment }}</span>
                <div class="space-y-4">
                  <div class="progress-track h-8">
                    <div class="bar-equity flex items-center px-3 overflow-hidden" :style="{ width: share(firstCapital) + '%' }">
                      <span class="text-[9px] text-white font-black whitespace-nowrap">{{ Math.round(share(firstCapital)) }}%</span>
                    </div>
                    <div class="bar-interest flex items-center justify-end px-3 overflow-hidden" :style="{ width: share(firstInterest) + '%' }">
                      <span class="text-[9px] text-white font-black whitespace-nowrap">{{ Math.round(share(firstInterest)) }}%</span>
                    </div>
                  </div>
                  <div class="grid grid-cols-2 gap-2 text-[11px] font-black uppercase tracking-tight">
                    <div class="text-indigo-600"> {{ t.loanRepaid }} <span class="block text-lg font-serif">{{ formatDec(firstCapital) }}</span></div>
                    <div class="text-rose-500 text-right"> {{ t.interest }} <span class="block text-lg font-serif">{{ formatDec(firstInterest) }}</span></div>
                  </div>
                  <p class="hint">{{ t.interestHint(percent(Math.round(averageInterest * 100) / 100, lang)) }}</p>
                </div>
              </div>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full text-xs sm:text-sm text-right" style="font-variant-numeric: tabular-nums">
                <caption class="label-bold text-left mb-4">{{ t.tableTitle }}</caption>
                <thead class="text-[9px] sm:text-[10px] uppercase text-slate-500">
                  <tr><th v-for="(name, i) in t.tableHead" :key="name" scope="col" class="py-2 pl-2 sm:pl-3" :class="{ 'text-left !pl-0': i === 0 }">{{ name }}</th></tr>
                </thead>
                <tbody>
                  <tr v-for="row in saleRows" :key="row.years" class="border-t border-slate-100">
                    <th scope="row" class="text-left py-2 font-bold whitespace-nowrap">{{ t.years(row.years) }}</th>
                    <td>{{ format(row.interest) }}</td><td>{{ format(row.withoutInterest) }}</td><td class="font-bold">{{ format(row.withInterest) }}</td>
                  </tr>
                </tbody>
              </table>
              <p v-if="taxRelief" class="hint mt-3">{{ t.reliefHint }}</p>
              <p v-if="rentSaved > 0" class="hint mt-3">{{ t.rentHint }}</p>
            </div>
            <div class="pt-10 border-t grid sm:grid-cols-2 gap-10">
              <div class="cost-stat">
                <div class="icon-circle-rose"><Landmark :size="24"/></div>
                <div>
                  <label class="tiny-label">{{ t.totalInterest }}</label>
                  <span class="stat-num-rose">{{ formatDec(totalInterestPaid) }}</span>
                </div>
              </div>
              <div class="cost-stat sm:justify-end text-right">
                <div class="order-2 sm:order-1">
                  <label class="tiny-label">{{ t.totalRepaid }}</label>
                  <span class="stat-num">{{ formatDec(num(loanAmount) + totalInterestPaid) }}</span>
                </div>
                <div class="icon-circle-slate order-1 sm:order-2"><TrendingUp :size="24"/></div>
              </div>
            </div>
          </div>
          
          <section class="glass-panel-flat p-8 md:p-12 flex flex-col sm:flex-row items-center gap-8" aria-labelledby="support-title">
            <div class="flex-1 space-y-2">
              <h2 id="support-title" class="fancy-title">{{ t.supportTitle }}</h2>
              <p class="text-sm leading-relaxed text-slate-600">
                {{ t.supportText }}
              </p>
            </div>
            <div class="text-center">
              <a :href="SUPPORT_URL" target="_blank" rel="noopener" class="support-btn"><Heart :size="18"/> {{ t.supportButton }}</a>
              <p class="hint mt-2">{{ t.supportHint }}</p>
              <p class="hint">{{ t.supportOr }} <a :href="PAYPAL_URL" target="_blank" rel="noopener" class="underline">PayPal</a>.</p>
            </div>
          </section>

          <footer class="glossary-panel">
            <div class="grid lg:grid-cols-3 gap-12">
              <div class="space-y-4">
                <h2 class="glossary-header"><Info :size="16"/> {{ t.openSource }}</h2>
                <p class="glossary-text">
                  {{ t.openSourceText }}
                </p>
                <a href="https://github.com/ajahansh/morta-me" target="_blank" rel="noopener" :aria-label="t.code" class="github-link relative z-50"><svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg></a>
              </div>

              <div class="space-y-4">
                <h2 class="glossary-header"><Target :size="16"/> {{ t.tips }}</h2>
                <ul class="glossary-text space-y-3">
                  <li class="flex gap-2">
                    <span class="text-indigo-500 font-bold">•</span>
                    <span><strong>{{ t.tipTitle }}</strong> {{ t.tipText }}</span>
                  </li>
                </ul>
              </div>

              <div class="space-y-4">
                <h2 class="glossary-header"><Landmark :size="16"/> {{ t.disclaimer }}</h2>
                <p class="glossary-text italic opacity-80">
                  {{ t.disclaimerText }}
                </p>
                <p class="glossary-text">{{ t.wrong }} <a :href="contactPath" class="underline">{{ t.tell }}</a>.</p>
              </div>
            </div>

          </footer>
        </main>
      </div>
    </div>
  </div>
</template>
