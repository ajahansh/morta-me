<script setup>
import { ref, computed, watch, reactive, onMounted } from 'vue'
import { Engines } from './logic/engines'
import { BE_RULES, registrationDuty, ruleOn, purchaseDeedCosts, mortgageDeedCosts } from './logic/belgium'
import { instalment, repaymentTable, breakEven } from './logic/mortgage'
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
const REPORT_URL = 'https://github.com/ajahansh/morta-me/issues/new'

// --- LOGIC & STATE ---
const selectedCountry = ref('BE')
const propertyPrice = ref(300000)
const loanAmount = ref(270000)
const durationYears = ref(20)
const annualRate = ref(2.570)

const rounding = ref('exact')

const selectedTaxId = ref('be_fl_own')
// Fixed date for the pre-rendered page; replaced by today's date in the browser.
const agreementDate = ref('2027-01-01')
const coreCity = ref(false)
const customTaxRate = ref(2.000)
const regTax = ref(0)
const purchaseDeed = ref(0)
const mortgageDeed = ref(0)

const adminFees = ref(350)
const sellingCosts = ref(1000)
const saleYear = ref(5)
const rentSaved = ref(0)

onMounted(() => {
  const now = new Date()
  const two = (v) => String(v).padStart(2, '0')
  agreementDate.value = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
})

const num = (v) => Number(v) || 0

const countries = Object.values(Engines).filter(c => c.enabled)
const currentEngine = computed(() => Engines[selectedCountry.value])
const taxOption = computed(() => currentEngine.value.defaultTaxes.find(t => t.id === selectedTaxId.value))
const isCustomTax = computed(() => taxOption.value.regime === null)
const isFlandersOwnHome = computed(() => taxOption.value.regime === 'flandersOwnHome')

const flanders = BE_RULES.registration.flandersOwnHome
const showCoreCity = computed(() => isFlandersOwnHome.value
  && num(propertyPrice.value) > flanders.modest.maxPrice
  && num(propertyPrice.value) <= flanders.modest.maxPriceCoreCity)
const taxSource = computed(() => isCustomTax.value ? null : BE_RULES.registration[taxOption.value.regime].source)
const taxNote = computed(() => {
  if (isCustomTax.value) return ''
  const { rate, exempt, exemptMaxPrice } = ruleOn(BE_RULES.registration[taxOption.value.regime].versions, agreementDate.value)
  const percent = `${(rate * 100).toLocaleString(currentEngine.value.locale)}%`
  if (!exempt) return percent
  return num(propertyPrice.value) <= exemptMaxPrice
    ? `${percent} above the first €${format(exempt)}`
    : `${percent}, no exemption above €${format(exemptMaxPrice)}`
})

// --- WATCHERS ---
// The loan keeps its share of the price when the price changes.
const loanShare = ref(loanAmount.value / propertyPrice.value)
watch(loanAmount, (loan) => {
  if (num(loan) > 0 && num(propertyPrice.value) > 0) loanShare.value = loan / propertyPrice.value
})
watch(propertyPrice, (price) => {
  if (num(price) > 0) loanAmount.value = Math.round(price * loanShare.value)
}, { flush: 'sync' })

watch([taxOption, propertyPrice, agreementDate, coreCity, customTaxRate], () => {
  const price = num(propertyPrice.value)
  regTax.value = isCustomTax.value
    ? Math.round(price * num(customTaxRate.value)) / 100
    : registrationDuty(taxOption.value.regime, price, agreementDate.value, { coreCity: coreCity.value })
}, { immediate: true })
watch([taxOption, propertyPrice], () => {
  purchaseDeed.value = purchaseDeedCosts(num(propertyPrice.value), taxOption.value.ownHome)
}, { immediate: true })
watch([taxOption, loanAmount], () => {
  mortgageDeed.value = mortgageDeedCosts(num(loanAmount.value), taxOption.value.ownHome)
}, { immediate: true })
watch(durationYears, (years) => { if (saleYear.value > years) saleYear.value = years })

// --- MATH & FINANCIALS ---
const totalMonths = computed(() => durationYears.value * 12)
const monthlyRate = computed(() => currentEngine.value.calculateMonthlyRate(num(annualRate.value), rounding.value))
const table = computed(() => repaymentTable(num(loanAmount.value), monthlyRate.value, totalMonths.value, rounding.value))
const monthlyPayment = computed(() => instalment(num(loanAmount.value), monthlyRate.value, totalMonths.value, rounding.value))
const totalInterestPaid = computed(() => table.value.at(-1)?.interestSoFar ?? 0)
const firstInterest = computed(() => table.value[0]?.interest ?? 0)
const firstCapital = computed(() => table.value[0]?.capital ?? 0)
const share = (part) => monthlyPayment.value > 0 ? (part / monthlyPayment.value) * 100 : 0

const buyingCosts = computed(() => num(regTax.value) + num(purchaseDeed.value) + num(mortgageDeed.value) + num(adminFees.value))
const upfrontDeposit = computed(() => num(propertyPrice.value) - num(loanAmount.value))
const loanTooHigh = computed(() => upfrontDeposit.value < 0)
const totalUpfront = computed(() => upfrontDeposit.value + buyingCosts.value)

const breakEvenAt = (years) => breakEven({
  price: num(propertyPrice.value),
  buyingCosts: buyingCosts.value,
  sellingCosts: num(sellingCosts.value),
  table: table.value,
  monthlyRate: monthlyRate.value,
  years,
  penaltyMonths: BE_RULES.earlyRepayment.maxMonthsOfInterest,
  rentSaved: num(rentSaved.value),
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

// --- DYNAMIC LOCALIZATION ---
const format = (v) => {
  const locale = currentEngine.value.locale || 'de-DE'
  return Math.round(v).toLocaleString(locale)
}

const formatDec = (v) => {
  const locale = currentEngine.value.locale || 'de-DE'
  return v.toLocaleString(locale, { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  })
}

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
          <img src="./assets/logo.svg" alt="MortaMe Logo" class="logo-animate w-14 h-14 md:w-16 md:h-16 object-contain flex-shrink-0" />
          
          <div class="flex flex-col justify-center">
            <h1 class="brand-header leading-none">MortaMe.</h1>
            <p class="brand-sub">The Most Transparent Mortgage Simulator</p>
          </div>
        </div>

        <div class="flex items-center gap-4">
          <nav v-if="countries.length > 1" class="country-nav">
            <button v-for="c in countries" :key="c.code" @click="selectedCountry = c.code"
              class="country-btn" :class="{ 'active': selectedCountry === c.code }">
              <img :src="c.flag" class="w-4 h-3 rounded-sm"> {{ c.name }}
            </button>
          </nav>
        </div>
      </header>

      <div class="grid lg:grid-cols-12 gap-8 lg:gap-12">
        <section class="lg:col-span-5 space-y-8">
          <div class="glass-panel p-8 md:p-10">
            <div class="panel-tag">Configurator</div>
            
            <div class="space-y-10 mt-6">
              <div class="value-hero">
                <label>Property Valuation</label>
                <div class="flex items-center">
                  <span class="currency">€</span>
                  <input type="number" v-model="propertyPrice" class="hero-input">
                </div>
              </div>

              <div class="space-y-6">
                <h3 class="fancy-title"><Landmark :size="20"/> Loan Terms</h3>
                <div class="control-card">
                  <div class="flex justify-between items-end mb-4">
                    <label class="tiny-label flex items-center gap-1 group relative cursor-help">
                      Loan Amount
                      <Info :size="12" class="text-slate-300 group-hover:text-indigo-500 transition-colors" />
                      <div class="custom-tooltip">
                        <p class="font-black mb-1 uppercase text-[9px] text-indigo-400">Borrowing Rules</p>
                        {{ currentEngine.regulations[0]?.value }}
                      </div>
                    </label>
                    <div class="flex items-center font-serif text-2xl font-bold text-indigo-600">
                      €<input type="number" v-model="loanAmount" class="inline-input w-36">
                    </div>
                  </div>
                  <input type="range" :value="(loanAmount/propertyPrice)*100" @input="loanAmount = Math.round(propertyPrice * ($event.target.value / 100))" min="10" :max="currentEngine.maxLTV * 100" class="range-slider">
                  <div class="flex justify-between mt-2 text-[10px] font-bold text-slate-400"><span>10%</span><span>LTV: {{ propertyPrice > 0 ? Math.round((loanAmount/propertyPrice)*100) : 0 }}%</span></div>
                  
                  <div class="grid grid-cols-2 gap-4 mt-6">
                    <div class="input-cell">
                      <label>Rate (%)</label>
                      <input type="number" step="0.001" v-model="annualRate">
                    </div>
                    
                    <div class="input-cell col-span-2 sm:col-span-1">
                      <div class="flex justify-between items-center mb-1">
                        <label>Duration</label>
                        <span class="text-sm font-black text-indigo-600">{{ durationYears }} Years</span>
                      </div>
                      <input type="range" v-model.number="durationYears" min="5" max="30" step="1" class="range-slider mt-2">
                      <div class="flex justify-between mt-1 text-[8px] font-black text-slate-400 uppercase tracking-tighter">
                        <span>5y</span>
                        <span>30y</span>
                      </div>
                    </div>

                    <div class="input-cell"><label>Admin Fee (€)</label><input type="number" v-model="adminFees"></div>
                    <div class="input-cell">
                      <label for="rounding">Bank Rounding</label>
                      <select id="rounding" v-model="rounding" class="bg-transparent font-bold text-sm outline-none text-slate-900 w-full">
                        <option value="exact">Exact</option>
                        <option value="rounded">Rounded</option>
                      </select>
                    </div>
                  </div>
                  <p class="hint mt-4">Banks turn the yearly rate into a monthly one. Some round it, which moves the payment by a few cents. If your offer differs slightly, try the other option.</p>
                  <p v-if="loanTooHigh" class="mt-4 text-xs font-bold text-rose-600" role="alert">The loan is higher than the price. Banks rarely accept this.</p>
                </div>
              </div>

              <div class="space-y-6">
                <h3 class="fancy-title group relative cursor-help">
                  <Scale :size="20"/> Notary & Taxes
                  <Info :size="14" class="text-slate-300 group-hover:text-indigo-500" />
                  <div class="custom-tooltip !left-0 !translate-x-0 w-64">
                    <p class="font-black mb-1 uppercase text-[9px] text-indigo-400">Regional Regulations</p>
                    {{ currentEngine.regulations[1]?.value }}
                  </div>
                </h3>
                <div class="tax-card space-y-6">
                  <div class="space-y-2">
                    <label class="tiny-label-indigo">{{ currentEngine.labels.regTitle }}</label>
                    <div class="flex gap-2">
                      <select v-model="selectedTaxId" class="select-field">
                        <option v-for="tax in currentEngine.defaultTaxes" :key="tax.id" :value="tax.id">{{ tax.label }}</option>
                      </select>
                      <input v-if="isCustomTax" type="number" step="0.001" v-model="customTaxRate" class="select-field-sm">
                    </div>
                    <p v-if="taxNote" class="hint">{{ taxNote }}. <a :href="taxSource" target="_blank" rel="noopener" class="underline">Source</a>, checked {{ BE_RULES.checkedOn }}.</p>
                  </div>
                  <div v-if="isFlandersOwnHome" class="space-y-2">
                    <label for="agreement" class="tiny-label-indigo">Sales agreement signed on</label>
                    <input id="agreement" type="date" v-model="agreementDate" class="select-field w-full">
                    <p class="hint">2% if you sign the sales agreement (compromis) before 1 January 2027, 3% from that day. With mutual purchase options, the date of the deed counts.</p>
                    <label v-if="showCoreCity" class="flex items-center gap-2 text-xs font-bold text-slate-600">
                      <input type="checkbox" v-model="coreCity"> In a core city or the Flemish periphery of Brussels
                    </label>
                  </div>
                  <div class="grid grid-cols-2 gap-4">
                    <div class="edit-cell"><label>Tax Amount</label><input type="number" v-model="regTax" :readonly="!isCustomTax"></div>
                    <div class="edit-cell"><label>Purchase Deed</label><input type="number" step="0.01" v-model="purchaseDeed"></div>
                    <div class="edit-cell"><label>Mortgage Deed</label><input type="number" step="0.01" v-model="mortgageDeed"></div>
                    <div class="edit-cell"><label>Selling Costs (Estimate)</label><input type="number" v-model="sellingCosts"></div>
                  </div>
                  <p class="hint">Deed costs include notary fees, duties and VAT, and follow the <a :href="BE_RULES.deeds.source" target="_blank" rel="noopener" class="underline">official notary calculators</a> for a full mortgage. Selling costs cover the mortgage release and any agent: change them to fit your case.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <main class="lg:col-span-7 space-y-6">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div class="summary-card-dark group relative cursor-help">
              <span class="summary-label flex items-center gap-2">
                <Wallet :size="16"/> 
                Upfront Capital
                <Info :size="14" class="text-white/40 group-hover:text-indigo-300 transition-all" />
              </span>
              <h2 class="summary-value">€{{ format(display.upfront) }}</h2>
              <p class="summary-footer">Own Deposit + Legal + Bank Fees</p>
              <div class="custom-tooltip w-full !bottom-4">
                <p class="font-black mb-1 uppercase text-[9px] text-indigo-400">Cash Breakdown</p>
                Includes €{{ format(upfrontDeposit) }} deposit, €{{ format(regTax) }} tax, and €{{ format(buyingCosts - regTax) }} in deed and bank fees.
              </div>
            </div>
            
            <div class="summary-card-light">
              <span class="summary-label-indigo"><Calendar :size="16"/> Monthly Payment</span>
              <h2 class="summary-value-dark">
                €{{ formatDec(display.monthly) }}
              </h2>
              <p class="summary-footer-dark">
                Fixed rate of {{ annualRate || 0 }}%, {{ totalMonths }} months
              </p>
            </div>
          </div>

          <div class="glass-panel-flat p-8 md:p-12 space-y-12">
            <div class="flex justify-between items-center border-b pb-6">
              <h3 class="fancy-title-large">Financial Analysis</h3>
              <BarChart3 class="text-indigo-600" :size="28"/>
            </div>

            <div class="grid md:grid-cols-2 gap-12">
              <div class="space-y-4">
                <span class="label-bold flex items-center gap-2 group relative cursor-help">
                  <Target :size="16" class="text-rose-500"/> 
                  Break-Even Price
                  <Info :size="14" class="text-slate-300 group-hover:text-indigo-500 transition-colors" />
                  
                  <div class="custom-tooltip w-64">
                    <p class="font-black mb-1 uppercase text-[9px] text-rose-400">Investment Target</p>
                    Selling for this amount pays back the bank and returns everything you paid: price, buying costs, interest, the early repayment fee and selling costs. Upkeep and insurance are not included.
                  </div>
                </span>
                <div class="highlight-box">
                  <div class="text-4xl font-serif font-black">€{{ format(display.resale) }}</div>
                  <div class="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">If sold after {{ saleYear }} {{ saleYear === 1 ? 'year' : 'years' }}</div>
                  <input type="range" v-model.number="saleYear" min="1" :max="durationYears" step="1" class="range-slider mt-4" aria-label="Years until you sell">
                  <p class="mt-4 text-xs font-bold text-slate-500">Without interest: €{{ format(sale.withoutInterest) }}</p>
                </div>
                <label class="flex items-center justify-between gap-4 text-xs font-bold text-slate-600">
                  Rent you no longer pay (€/month)
                  <input type="number" min="0" v-model="rentSaved" class="w-24 p-2 bg-slate-50 rounded-xl text-right outline-none">
                </label>
              </div>

              <div class="space-y-6">
                <span class="label-bold flex items-center gap-2"><TrendingUp :size="16" class="text-indigo-600"/> Your First Payment</span>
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
                    <div class="text-indigo-600"> Loan repaid: <span class="block text-lg font-serif">€{{ formatDec(firstCapital) }}</span></div>
                    <div class="text-rose-500 text-right"> Interest: <span class="block text-lg font-serif">€{{ formatDec(firstInterest) }}</span></div>
                  </div>
                  <p class="hint">You pay the most interest at the start. Over the full loan, interest averages {{ Math.round(share(totalInterestPaid / totalMonths)) }}% of each payment.</p>
                </div>
              </div>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full text-sm text-right" style="font-variant-numeric: tabular-nums">
                <caption class="label-bold text-left mb-4">What must your home sell for?</caption>
                <thead class="text-[10px] uppercase text-slate-500">
                  <tr><th scope="col" class="text-left py-2">Sold after</th><th scope="col">Interest paid</th><th scope="col">Without interest</th><th scope="col">With interest</th></tr>
                </thead>
                <tbody>
                  <tr v-for="row in saleRows" :key="row.years" class="border-t border-slate-100">
                    <th scope="row" class="text-left py-2 font-bold whitespace-nowrap">{{ row.years }} {{ row.years === 1 ? 'year' : 'years' }}</th>
                    <td>€{{ format(row.interest) }}</td><td>€{{ format(row.withoutInterest) }}</td><td class="font-bold">€{{ format(row.withInterest) }}</td>
                  </tr>
                </tbody>
              </table>
              <p v-if="rentSaved > 0" class="hint mt-3">The last column already subtracts the rent you no longer pay.</p>
            </div>
            <div class="pt-10 border-t grid sm:grid-cols-2 gap-10">
              <div class="cost-stat">
                <div class="icon-circle-rose"><Landmark :size="24"/></div>
                <div>
                  <label class="tiny-label">Total Interest Cost</label>
                  <span class="stat-num-rose">€{{ formatDec(totalInterestPaid) }}</span>
                </div>
              </div>
              <div class="cost-stat sm:justify-end text-right">
                <div class="order-2 sm:order-1">
                  <label class="tiny-label">Total Repaid to the Bank</label>
                  <span class="stat-num">€{{ formatDec(num(loanAmount) + totalInterestPaid) }}</span>
                </div>
                <div class="icon-circle-slate order-1 sm:order-2"><TrendingUp :size="24"/></div>
              </div>
            </div>
          </div>
          
          <section class="glass-panel-flat p-8 md:p-12 flex flex-col sm:flex-row items-center gap-8" aria-labelledby="support-title">
            <div class="flex-1 space-y-2">
              <h3 id="support-title" class="fancy-title">Did this help you?</h3>
              <p class="text-sm leading-relaxed text-slate-600">
                Amir runs this site as a personal project. No bank or broker pays for it. Your support pays for hosting and for keeping the rates up to date.
              </p>
            </div>
            <div class="text-center">
              <a :href="SUPPORT_URL" target="_blank" rel="noopener" class="support-btn"><Heart :size="18"/> Support morta.me</a>
              <p class="hint mt-2">One-time, any amount. Card or Bancontact, via Stripe.</p>
              <p class="hint">Or use <a :href="PAYPAL_URL" target="_blank" rel="noopener" class="underline">PayPal</a>.</p>
            </div>
          </section>

          <footer class="glossary-panel">
            <div class="grid lg:grid-cols-3 gap-12">
              <div class="space-y-4">
                <h4 class="glossary-header"><Info :size="16"/> Open Source</h4>
                <p class="glossary-text">
                  MortaMe is an open-source project designed to bring 100% transparency to the mortgage process. No hidden trackers, no lead-generation—just math for your benefit!
                </p>
                <a href="https://github.com/ajahansh/morta-me" target="_blank" class="github-link relative z-50"><svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg></a>
              </div>

              <div class="space-y-4">
                <h4 class="glossary-header"><Target :size="16"/> Helpful Tips</h4>
                <ul class="glossary-text space-y-3">
                  <li class="flex gap-2">
                    <span class="text-indigo-500 font-bold">•</span>
                    <span><strong>LTV Impact:</strong> Borrowing less than 80% of the price often gets you a lower rate.</span>
                  </li>
                </ul>
              </div>

              <div class="space-y-4">
                <h4 class="glossary-header"><Landmark :size="16"/> Legal Disclaimer</h4>
                <p class="glossary-text italic opacity-80">
                  This simulator is for educational purposes only. Always consult a financial advisor before making any decisions.
                </p>
                <p class="glossary-text">Does a number look wrong? <a :href="REPORT_URL" target="_blank" rel="noopener" class="underline">Tell us on GitHub</a>. Please leave out personal details.</p>
              </div>
            </div>

          </footer>
        </main>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* --- SMART TOOLTIP SYSTEM --- */
.custom-tooltip { @apply invisible opacity-0 absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-56 p-4 bg-slate-900/95 backdrop-blur-md text-white text-[11px] leading-relaxed rounded-2xl shadow-2xl transition-all duration-200 z-50 pointer-events-none border border-white/10 font-sans font-medium text-left normal-case tracking-normal; transform: translate(-50%, 10px); }
.custom-tooltip::after { content: ''; @apply absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-slate-900/95; }
.group:hover .custom-tooltip { @apply visible opacity-100; transform: translate(-50%, 0); }
.glass-panel, .control-card, .tax-card, .summary-card-dark { overflow: visible !important;}

/* --- LOGO & TYPOGRAPHY --- */
.logo-animate { transition: transform 0.3s ease; }
.group:hover .logo-animate { transform: translateY(-2px); }
.brand-header { font-family: 'Playfair Display', serif; @apply text-5xl font-black text-slate-900 transition-colors; }
.brand-sub { @apply text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] mt-2; }
.fancy-title { font-family: 'Playfair Display', serif; @apply text-2xl font-bold text-slate-800 flex items-center gap-3; }
.fancy-title-large { font-family: 'Playfair Display', serif; @apply text-3xl font-bold text-slate-800; }

/* --- NAVIGATION --- */
.country-nav { @apply flex p-1 bg-white rounded-xl shadow-lg border border-slate-100; }
.country-btn { @apply flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest text-slate-500 transition-all; }
.country-btn.active { @apply bg-indigo-600 text-white shadow-md shadow-indigo-200; }

/* --- CARDS & PANELS --- */
.glass-panel { @apply bg-white backdrop-blur-3xl rounded-[3rem] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.08)] border border-white relative; }
.glass-panel-flat { @apply bg-white rounded-[3.5rem] shadow-2xl border border-slate-50; }
.panel-tag { @apply absolute -top-3 left-10 px-4 py-1 bg-indigo-600 text-white text-[9px] font-black uppercase tracking-widest rounded-full; }

/* --- INPUTS --- */
.value-hero { @apply p-8 bg-slate-50 rounded-[2.5rem] border border-transparent focus-within:border-indigo-100 transition-all; }
.value-hero label { @apply text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2; }
.currency { font-family: 'Playfair Display', serif; @apply text-4xl font-bold text-indigo-600 mr-3; }
.hero-input { font-family: 'Playfair Display', serif; @apply w-full min-w-0 bg-transparent text-4xl sm:text-5xl font-black outline-none text-slate-900; }
.control-card { @apply p-6 bg-white rounded-3xl border border-slate-100; }
.inline-input { @apply bg-transparent outline-none ml-1 text-right; }
.input-cell { @apply flex flex-col p-4 bg-slate-50 rounded-2xl border border-transparent transition-all hover:bg-white hover:border-slate-100; }
.input-cell label { @apply text-[9px] font-black text-slate-500 uppercase mb-1; }
.input-cell input { @apply bg-transparent font-bold text-lg outline-none text-slate-900; }
.tax-card { @apply p-8 bg-indigo-50/30 rounded-[2.5rem] border border-indigo-100; }
.select-field { @apply flex-grow p-3 bg-white rounded-xl text-xs font-bold shadow-sm outline-none text-slate-900; }
.select-field-sm { @apply w-20 p-3 bg-white rounded-xl text-xs font-black shadow-sm outline-none text-center text-slate-900; }
.edit-cell { @apply flex flex-col gap-1; }
.edit-cell label { @apply text-[9px] font-black text-indigo-400 uppercase; }
.edit-cell input { @apply w-full bg-white p-3 rounded-xl text-xs font-black outline-none shadow-sm text-slate-900; }

/* --- RESULTS --- */
.summary-card-dark { background: linear-gradient(135deg, #334155 0%, #1e293b 100%); @apply p-10 rounded-[3rem] text-white shadow-2xl relative overflow-visible border border-slate-600/50; }
.summary-card-light { @apply bg-white p-10 rounded-[3rem] shadow-xl border border-slate-100; }
.summary-label { @apply text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] flex items-center gap-2; }
.summary-label-indigo { @apply text-[10px] font-black text-indigo-600 uppercase tracking-[0.2em] flex items-center gap-2; }
.summary-value { font-family: 'Playfair Display', serif; @apply text-5xl font-bold mt-4 tracking-tight; font-variant-numeric: tabular-nums; }
.summary-value-dark { font-family: 'Playfair Display', serif; @apply text-5xl font-bold mt-4 text-slate-900 tracking-tight; font-variant-numeric: tabular-nums; }
.summary-footer { @apply mt-6 pt-6 border-t border-white/10 text-[10px] opacity-40 uppercase font-bold; }
.summary-footer-dark { @apply mt-6 pt-6 border-t border-slate-100 text-[10px] text-slate-400 uppercase font-bold; }

/* --- ANALYTICS --- */
.highlight-box { @apply p-8 bg-slate-50 rounded-[2.5rem] border border-dashed border-slate-200; }
.progress-track { @apply w-full flex rounded-full overflow-hidden bg-slate-100 shadow-inner transition-all duration-500; }
.bar-equity { @apply bg-indigo-600 h-full shadow-[0_0_15px_rgba(79,70,229,0.4)]; }
.bar-interest { @apply bg-rose-500 h-full; }
.cost-stat { @apply flex items-center gap-5; }
.hint { @apply text-[11px] leading-relaxed text-slate-500 font-medium; }
.tiny-label { @apply text-[10px] font-black text-slate-400 uppercase block; }
.stat-num { font-family: 'Playfair Display', serif; @apply text-2xl font-bold text-slate-900; font-variant-numeric: tabular-nums; }
.stat-num-rose { font-family: 'Playfair Display', serif; @apply text-2xl font-bold text-rose-500; font-variant-numeric: tabular-nums; }
.icon-circle-rose { @apply w-14 h-14 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-500; }
.icon-circle-slate { @apply w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400; }
.range-slider { @apply appearance-none w-full h-2 bg-slate-100 rounded-full outline-none; }
.range-slider::-webkit-slider-thumb { @apply appearance-none w-7 h-7 bg-indigo-600 rounded-full border-4 border-white shadow-xl cursor-pointer hover:scale-110 transition-transform; }
.glossary-panel { @apply p-10 md:p-14 rounded-[3.5rem] bg-white border border-slate-100 mt-2 shadow-sm; }
.glossary-text { @apply text-slate-500 text-[12px] leading-relaxed font-medium; }
.glossary-header { @apply text-[10px] font-black mb-5 uppercase text-slate-400 tracking-[0.3em] flex items-center gap-2; }
.support-btn { @apply inline-flex items-center gap-3 px-8 py-4 rounded-2xl bg-indigo-600 text-white text-sm font-bold shadow-lg transition-colors hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600; }
</style>
