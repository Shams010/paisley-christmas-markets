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
  settings.value = { applications_open: m.applications_open, primary_colour: m.primary_colour } // admin settings form
  day.value = m.market_days[0]?.date ?? ''   // stall map: start on the first day
  resetForm()                                // apply form: fresh defaults for this market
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
async function signOut() {
  await api.signOut()
  myApps.value = []
  myData.value = null
  queue.value = []
  stats.value = null
}

// ---- Apply ------------------------------------------------------------------
const form = ref({})
const formErrors = ref({})
const isFood = computed(
  () => market.value?.categories.find((c) => c.code === form.value.category)?.requires_food_registration ?? false,
)

function resetForm() {
  const m = market.value
  form.value = {
    business_name: 'Gleniffer Candle Co.',
    contact_name: 'Aisha Rahman',
    phone: '07700 900123',
    postcode: 'PA2 8AB',
    // Each market has its own categories
    category: m?.categories.find((c) => !c.requires_food_registration)?.code ?? m?.categories[0]?.code ?? '',
    description: 'Hand-poured soy candles and wax melts in winter scents, made in Paisley.',
    stall_type: m?.stall_types[0]?.code ?? '',
    needs_power: false,
    power_requirement: 'none',
    market_days: m?.market_days.slice(0, 2).map((d) => d.date) ?? [],
    insurance_expiry: m ? `${Number(m.end_date.slice(0, 4)) + 1}-03-31` : '',
    website_url: '',
    social_link: '',
    additional_requirements: '',
    food_registration: '',
    uses_lpg: false,
    gas_safety_certificate: '',
    logo: '',
    is_over_18: false,
    accept_privacy_policy: false,
    marketing_opt_in: false,
  }
}

function setNeedsPower(value) {
  form.value.needs_power = value
  form.value.power_requirement = value ? 'one_socket' : 'none'
}

async function upload(field, event) {
  const file = event.target.files?.[0]
  if (!file) return
  const fn = field === 'logo' ? api.uploadLogo : api.uploadDocument
  const path = await run(`Upload ${field}`, () => fn(file))
  if (path) {
    form.value[field] = path
    analytics.track('document-uploaded', { document: field }) 
  }
}

// The Apply form edits this application instead of creating a new one.
const editingId = ref(null)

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

async function submitApplication() {
  const id = editingId.value
  const ok = id
    ? await run(`PATCH /applications/${id}`, () => api.updateApplication(id, form.value), formErrors)
    : await run('POST /applications', () => api.submitApplication(form.value), formErrors)
  
  if (!id) analytics.track(ok ? 'application-submitted' : 'application-errors', { category: form.value.category })
  if (ok) {
    editingId.value = null
    tab.value = 'account'
    await loadMine()
  }
}

// ---- My account -------------------------------------------------------------
const myApps = ref([])
const myData = ref(null)
async function loadMine() {
  myApps.value = (await run('GET /applications/me', () => api.getMyApplications())) ?? []
}
async function withdraw(id) {
  await run('POST /applications/:id/withdrawal', () => api.withdrawApplication(id))
  await loadMine()
}
const profile = ref({ contact_name: '', phone: '' })
const profileErrors = ref({})
async function saveProfile() {
  await run('PATCH /me', () => api.updateProfile(profile.value), profileErrors)
}

async function loadMyData() {
  myData.value = (await run('GET /me/data', () => api.getMyData())) ?? null
  if (myData.value?.profile) profile.value = { contact_name: myData.value.profile.contact_name, phone: myData.value.profile.phone }
}
async function setMarketing(granted) {
  await run('PUT /me/consents/marketing', () => api.setMarketingConsent(granted))
}
async function deleteAccount() {
  if (!confirm('Permanently delete your account, applications and files? This cannot be undone.')) return
  if (await run('DELETE /me', () => api.deleteAccount())) await signOut()
}

// ---- Admin ------------------------------------------------------------------
const adminTab = ref('applications')
const queue = ref([])
const detail = ref(null)
const allocDay = ref('')
const freeStalls = ref([])
const allocStall = ref('')
const enquiries = ref([])
const enquiryType = ref('')
const adminNews = ref([])
const newsForm = ref({ title: '', body: '', published: true })
const newsErrors = ref({})
const auditLog = ref([])
const settings = ref({ applications_open: true, primary_colour: '#7a1f2b' })
const stats = ref(null)
const statusFilter = ref('')
const note = ref('')
async function loadQueue() {
  const filters = statusFilter.value ? { status: statusFilter.value } : {}
  queue.value = (await run('GET /admin/applications', () => api.admin.getApplications(filters))) ?? []
}
async function openApplication(id) {
  detail.value = (await run(`GET /admin/applications/${id}`, () => api.admin.getApplication(id))) ?? null
  allocDay.value = unallocatedDays.value[0] ?? ''
  freeStalls.value = []
  if (allocDay.value) await loadFreeStalls()
}

// A trader holds one stall per day, so only days without a stall are offered.
const unallocatedDays = computed(() =>
  (detail.value?.market_days ?? []).filter((d) => !detail.value.allocations.some((al) => al.date === d)),
)

// Free stalls on the chosen day, from the public stall map.
async function loadFreeStalls() {
  const map = await api.getStallMap(allocDay.value)
  freeStalls.value = map.stalls.filter((s) => !s.trader)
  allocStall.value = freeStalls.value[0]?.stall_id ?? ''
}

async function allocate() {
  const map = await api.getStallMap(allocDay.value)
  const dayId = map.stalls[0]?.market_day_id
  const ok = await run('POST /admin/allocations', () => api.admin.allocateStall(detail.value.id, Number(allocStall.value), dayId))
  if (ok) await openApplication(detail.value.id)
}

async function unallocate(allocationId) {
  if (await run(`DELETE /admin/allocations/${allocationId}`, () => api.admin.removeAllocation(allocationId))) {
    await openApplication(detail.value.id)
  }
}

async function loadEnquiries() {
  const filters = enquiryType.value ? { type: enquiryType.value } : {}
  enquiries.value = (await run('GET /admin/enquiries', () => api.admin.getEnquiries(filters))) ?? []
}
async function setEnquiryStatus(id, status) {
  if (await run(`PATCH /admin/enquiries/${id}`, () => api.admin.setEnquiryStatus(id, status))) await loadEnquiries()
}

async function loadAdminNews() {
  adminNews.value = (await run('GET /admin/announcements', () => api.admin.getAnnouncements())) ?? []
}
async function addNews() {
  if (await run('POST /admin/announcements', () => api.admin.addAnnouncement(newsForm.value), newsErrors)) {
    newsForm.value = { title: '', body: '', published: true }
    await loadAdminNews()
  }
}
async function togglePublished(a) {
  if (await run(`PATCH /admin/announcements/${a.id}`, () => api.admin.updateAnnouncement(a.id, { published: !a.published }))) {
    await loadAdminNews()
  }
}
async function deleteNews(id) {
  if (await run(`DELETE /admin/announcements/${id}`, () => api.admin.deleteAnnouncement(id))) await loadAdminNews()
}

async function loadAudit() {
  auditLog.value = (await run('GET /admin/audit-log', () => api.admin.getAuditLog(50))) ?? []
}

async function saveSettings() {
  if (await run('PATCH /admin/market', () => api.admin.updateMarket(settings.value))) await loadPublic()
}

async function loadStats() {
  stats.value = (await run('GET /admin/stats', () => api.admin.getStats())) ?? null
}
async function setStatus(id, status) {
  const done = await run(`PATCH /admin/applications/${id}/status`, () => api.admin.setStatus(id, status, note.value || undefined))
  if (!done) return
  note.value = ''
  if (detail.value?.id === id) await openApplication(id)
  const filters = statusFilter.value ? { status: statusFilter.value } : {}
  queue.value = (await api.admin.getApplications(filters)) ?? []
}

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
