<script setup>
import { tab, market, announcements, user, isAdmin, log, go, run, loadPublic, initSite } from '@/lib/site'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api, ApiError, MARKET } from '@/lib/api'
import { analytics } from '@/lib/analytics'

import SiteHeader from '@/components/SiteHeader.vue'



const traders = ref([])
const category = ref('')
const stallMap = ref(null)
const day = ref('')

const route = useRoute()
const bare = computed(() => route.meta.bare === true)


// ---- Public -----------------------------------------------------------------

watch(market, (m) => {
  if (!m) return
  day.value = m.market_days[0]?.date ?? ''   // stall map: start on the first day
})

async function loadTraders() {
  traders.value = (await run('GET /traders', () => api.getTraders(category.value || undefined))) ?? []
}

const trader = ref(null)
async function openTrader(id) {
  trader.value = (await run(`GET /traders/${id}`, () => api.getTrader(id))) ?? null
}

async function loadStallMap() {
  stallMap.value = (await run('GET /stall-map', () => api.getStallMap(day.value))) ?? null
}

const mapSrc = computed(() => {
  const m = market.value
  if (!m?.latitude) return ''
  if (MAPS_KEY) {
    return `https://www.google.com/maps/embed/v1/place?key=${MAPS_KEY}&q=${m.latitude},${m.longitude}&zoom=16`
  }
  const d = 0.004
  const bbox = [m.longitude - d, m.latitude - d / 2, m.longitude + d, m.latitude + d / 2].join(',')
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${m.latitude},${m.longitude}`
})

// ---- Contact ----------------------------------------------------------------
const enquiry = ref({ type: 'general', name: '', email: '', message: '' })
const enquiryErrors = ref({})
async function sendEnquiry() {
  if (await run('POST /enquiries', () => api.sendEnquiry(enquiry.value), enquiryErrors)) enquiry.value.message = ''
}

// ---- Login ------------------------------------------------------------------
const email = ref('trader1@demo.example')
const password = ref('')

async function signIn() {
  await run('Sign in', () => api.signIn(email.value, password.value))
}
async function signUp() {
  await run('Sign up (check your email to confirm)', () => api.signUp(email.value, password.value))
}

// ---- Apply ------------------------------------------------------------------
function editApplication(a) {
  resetForm()
  for (const key of Object.keys(form.value)) {
    if (a[key] !== undefined && a[key] !== null) form.value[key] = a[key]
  }
  form.value.food_registration = a.food_registration_path ?? ''
  form.value.gas_safety_certificate = a.gas_safety_certificate_path ?? ''
  form.value.logo = a.logo_path ?? ''
  form.value.is_over_18 = true
  form.value.accept_privacy_policy = true
  editingId.value = a.id
  tab.value = 'apply'
}

// ---- Admin ------------------------------------------------------------------


// ---- Statistics ------------------------------------------------

const statsOff = ref(analytics.isOptedOut())
function toggleStats() {
  statsOff.value = !statsOff.value
  analytics.setOptOut(statsOff.value)
}
// The same deployment can serve other clients
const demoMarkets = [
  ['', 'Paisley Christmas Markets (default)'],
  ['clyde-coast-food-festival', 'Clyde Coast Food Festival'],
]

//----------------------------------

onMounted(initSite);
</script>

<template>
  <div class="min-h-screen">
    <SiteHeader v-if="!bare" />
    <main class="flex-1">
      <RouterView />
    </main>
  </div>
</template>
