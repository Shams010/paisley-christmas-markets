<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { api } from '@/lib/api'
import { market, isAdmin, isPaisley, go, run, fmtDay, loadPublic } from '@/lib/site'
import { statusInfo } from '@/lib/status'
import { onPlan, stallNumber, byStall } from '@/lib/stalls'
import StallPlan from '@/components/StallPlan.vue'

// ----[ Tabs ]-------------------------------------------------------------

const adminTab = ref('applications')
const adminTabs = [
  ['applications', 'Applications'],
  ['map', 'Stall map'],
  ['stats', 'Statistics'],
  ['enquiries', 'Enquiries'],
  ['news', 'Announcements'],
  ['settings', 'Market settings'],
  ['audit', 'Audit log'],
]

// ----[ Stats and stuff ]-------------------------------------------------

const stats = ref(null)

// Stats object => pairs like [name, number]
const statCards = computed(() =>
  Object.entries(stats.value ?? {}).filter(([, value]) => typeof value === 'number'),
)

const refine = (key) => key.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase())

const pct = (n, max) => (max ? Math.round((n / max) * 100) : 0) + '%'
const maxStatus = computed(() => Math.max(1, ...Object.values(stats.value?.by_status ?? {})))
const maxCategory = computed(() => Math.max(1, ...(stats.value?.by_category ?? []).map((c) => c.total)))
const stallsPerDay = (d) => (isPaisley.value ? 25 : d.stalls_total)

async function loadStats() {
  stats.value = (await run('GET /admin/stats', () => api.admin.getStats())) ?? null
}

// ----[ Applications ]----------------------------------------------------

const statusFilter = ref('')     // '' = all statuses
const queue = ref([])            // the list on the left
const detail = ref(null)         // the application open in the side panel
const note = ref('')             // note to the trader
const noteError = ref('')

// Load the queue
async function loadQueue() {
  
  // Only filter if one is chosen
  const filters = statusFilter.value ? { status: statusFilter.value } : {}
  queue.value = (await run('GET /admin/applications', () => api.admin.getApplications(filters))) ?? []
}

// Opens application in side panel
async function openApplication(id) {

  detail.value = (await run(`GET /admin/applications/${id}`, () => api.admin.getApplication(id))) ?? null
  note.value = ''
  noteError.value = ''

  // Prepare the stall allocation controls
  allocDay.value = unallocatedDays.value[0] ?? ''
  freeStalls.value = []
  if (allocDay.value) await loadFreeStalls()
}

// Change an application's status
async function setStatus(id, status) {
  // Rejecting or asking for changes needs a note for the trader
  if (['rejected', 'changes_requested'].includes(status) && !note.value.trim()) {
    noteError.value = 'Add a note for the trader first. They will see it.'
    return
  }
  noteError.value = ''
  const done = await run(`PATCH /admin/applications/${id}/status`, () =>
    api.admin.setStatus(id, status, note.value.trim() || undefined),
  )
  if (!done) return
  note.value = ''
  // Refresh the panel, the list and the totals so everything matches
  await openApplication(id)
  await loadQueue()
  await loadStats()
}

// ----[ Stall allocation ]------------------------------------------------------------

const allocDay = ref('')
const freeStalls = ref([])
const allocStall = ref('')

// Traders hold one stall per day, so only days without one are offered
const unallocatedDays = computed(() =>
  (detail.value?.market_days ?? []).filter((d) => !detail.value.allocations.some((al) => al.date === d)),
)

// Gets free stalls on the chosen day
async function loadFreeStalls() {
  const map = await api.getStallMap(allocDay.value)
  freeStalls.value = map.stalls.filter((s) => !s.trader && onPlan(s.code)).sort(byStall)
  allocStall.value = freeStalls.value[0]?.stall_id ?? ''
}

// Allocates stall
async function allocate() {
  const map = await api.getStallMap(allocDay.value)
  const dayId = map.stalls[0]?.market_day_id
  const ok = await run('POST /admin/allocations', () =>
    api.admin.allocateStall(detail.value.id, Number(allocStall.value), dayId),
  )
  if (ok) await openApplication(detail.value.id)
}

// Unallocates stall
async function unallocate(allocationId) {
  if (await run(`DELETE /admin/allocations/${allocationId}`, () => api.admin.removeAllocation(allocationId))) {
    await openApplication(detail.value.id)
  }
}

// ----[ Stall map ]-------------------------------------------------------------------

const mapDay = ref('')
const mapData = ref(null)
const approved = ref([])
const mapPick = ref(null)
const mapApp = ref('')

async function loadAdminMap() {
  mapData.value = (await run('GET /stall-map', () => api.getStallMap(mapDay.value || undefined))) ?? null
  if (mapData.value && !mapDay.value) mapDay.value = mapData.value.date
  approved.value = (await run('GET /admin/applications', () => api.admin.getApplications({ status: 'approved' }))) ?? []
}

watch(mapDay, (d, old) => {
  mapPick.value = null
  if (old) loadAdminMap()
})

const mapStalls = computed(() =>
  (mapData.value?.stalls ?? []).map((s) => {
    const app = approved.value.find((a) => a.allocations.some((al) => al.stall_id === s.stall_id && al.date === mapDay.value))
    const allocation = app?.allocations.find((al) => al.stall_id === s.stall_id && al.date === mapDay.value)
    return { ...s, trader: app ? { business_name: app.business_name } : null, app, allocation }
  }),
)

const picked = computed(() => mapStalls.value.find((s) => s.stall_id === mapPick.value) ?? null)

const takenCount = computed(() => mapStalls.value.filter((s) => onPlan(s.code) && s.trader).length)

const waiting = computed(() =>
  approved.value.filter(
    (a) =>
      a.market_days.includes(mapDay.value) &&
      !a.allocations.some((al) => al.date === mapDay.value) &&
      a.stall_type === picked.value?.stall_type,
  ),
)

function pickStall(s) {
  mapPick.value = mapPick.value === s.stall_id ? null : s.stall_id
  mapApp.value = waiting.value[0]?.id ?? ''
}

async function allocateFromMap() {
  const s = picked.value
  if (!s || !mapApp.value) return
  if (await run('POST /admin/allocations', () => api.admin.allocateStall(Number(mapApp.value), s.stall_id, s.market_day_id))) {
    await loadAdminMap()
    await loadStats()
  }
}

async function removeFromMap() {
  const al = picked.value?.allocation
  if (!al) return
  if (await run(`DELETE /admin/allocations/${al.id}`, () => api.admin.removeAllocation(al.id))) {
    await loadAdminMap()
    await loadStats()
  }
}

async function openFromMap(id) {
  adminTab.value = 'applications'
  await openApplication(id)
}

// ----[ Enquiries ]-------------------------------------------------------------------

const enquiries = ref([])
const enquiryType = ref('')   // '' = all types

async function loadEnquiries() {
  const filters = enquiryType.value ? { type: enquiryType.value } : {}
  enquiries.value = (await run('GET /admin/enquiries', () => api.admin.getEnquiries(filters))) ?? []
}
async function setEnquiryStatus(id, status) {
  if (await run(`PATCH /admin/enquiries/${id}`, () => api.admin.setEnquiryStatus(id, status))) await loadEnquiries()
}

// ----[ Announcements ]------------------------------------------------------------------------

const adminNews = ref([])
const newsForm = ref({ title: '', body: '', published: true })
const newsErrors = ref({})

async function loadAdminNews() {
  adminNews.value = (await run('GET /admin/announcements', () => api.admin.getAnnouncements())) ?? []
}
async function addNews() {
  if (await run('POST /admin/announcements', () => api.admin.addAnnouncement(newsForm.value), newsErrors)) {
    newsForm.value = { title: '', body: '', published: true }   // empty the form
    await loadAdminNews()
    await loadPublic()   // so the Home page shows the change straight away
  }
}
async function togglePublished(a) {
  if (await run(`PATCH /admin/announcements/${a.id}`, () => api.admin.updateAnnouncement(a.id, { published: !a.published }))) {
    await loadAdminNews()
    await loadPublic()
  }
}
async function deleteNews(id) {
  if (!confirm('Delete this announcement?')) return
  if (await run(`DELETE /admin/announcements/${id}`, () => api.admin.deleteAnnouncement(id))) {
    await loadAdminNews()
    await loadPublic()
  }
}

// ----[ Market settings ]---------------------------------------------------------------------------

const settings = ref({ applications_open: true, primary_colour: '#7a1f2b' })
const settingsSaved = ref(false)

// Fill the settings form from the market data whenever it loads
watch(
  market,
  (m) => {
    if (m) settings.value = { applications_open: m.applications_open, primary_colour: m.primary_colour }
  },
  { immediate: true },   // also run once straight away, not just on changes
)

// Saves market settings
async function saveSettings() {
  if (await run('PATCH /admin/market', () => api.admin.updateMarket(settings.value))) {
    await loadPublic()   // reload the market so the header colour updates
    settingsSaved.value = true
    setTimeout(() => (settingsSaved.value = false), 3000)
  }
}

// ----[ Audit Log ]-------------------------------------------------------------------------------------

const auditLog = ref([])
async function loadAudit() {
  auditLog.value = (await run('GET /admin/audit-log', () => api.admin.getAuditLog(50))) ?? []
}

// ----[ Loading ]--------------------------------------------------------------------------------------

// Load each tab's data when it's opened
watch(adminTab, (key) => {
  if (key === 'applications') loadQueue()
  if (key === 'map') loadAdminMap()
  if (key === 'stats') loadStats()
  if (key === 'enquiries') loadEnquiries()
  if (key === 'news') loadAdminNews()
  if (key === 'audit') loadAudit()
})

// Reload the list when the status filter changes
watch(statusFilter, loadQueue)
watch(enquiryType, loadEnquiries)

// If admin rights disappear (like w/ logging out), leave
watch(isAdmin, (admin) => {
  if (!admin) go('home')
})

onMounted(() => {
  loadStats()
  loadQueue()
})

</script>
<template>
  <section class="mx-auto max-w-6xl space-y-8 px-4 py-10">
    <h1 class="text-4xl">Admin</h1>

    <!-- STATS STRIP: one small card per number from the API -->
    <div v-if="statCards.length" class="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <div v-for="[key, value] in statCards" :key="key" class="card py-4">
        <p class="text-xs font-medium uppercase tracking-widest text-pine">{{ refine(key) }}</p>
        <p class="mt-1 font-serif text-3xl">{{ value }}</p>
      </div>
    </div>

    <!-- TABS -->
    <nav class="flex flex-wrap gap-6 border-b border-line">
      <button
        v-for="[key, label] in adminTabs"
        :key="key"
        class="-mb-px border-b-2 pb-2 text-sm font-medium"
        :class="adminTab === key ? 'border-wine text-wine' : 'border-transparent text-muted hover:text-ink'"
        @click="adminTab = key"
      >
        {{ label }}
      </button>
    </nav>

    <div v-if="adminTab === 'stats' && stats" class="grid gap-6 lg:grid-cols-2">
      <div class="rounded-lg border border-line bg-cream p-6">
        <h2 class="text-xl">Applications by status</h2>
        <div v-for="(n, key) in stats.by_status" :key="key" class="mt-3 text-sm">
          <div class="flex justify-between"><span>{{ statusInfo[key]?.label ?? key }}</span><span class="text-muted">{{ n }}</span></div>
          <div class="mt-1 h-2 rounded bg-parchment"><div class="h-2 rounded bg-wine" :style="{ width: pct(n, maxStatus) }"></div></div>
        </div>
      </div>

      <div class="rounded-lg border border-line bg-cream p-6">
        <h2 class="text-xl">Applications by category</h2>
        <div v-for="c in stats.by_category" :key="c.category" class="mt-3 text-sm">
          <div class="flex justify-between"><span>{{ c.label }}</span><span class="text-muted">{{ c.approved }} approved of {{ c.total }}</span></div>
          <div class="relative mt-1 h-2 rounded bg-parchment">
            <div class="absolute h-2 rounded bg-gold-light" :style="{ width: pct(c.total, maxCategory) }"></div>
            <div class="absolute h-2 rounded bg-pine" :style="{ width: pct(c.approved, maxCategory) }"></div>
          </div>
        </div>
        <p class="mt-4 flex gap-4 text-xs text-muted">
          <span class="flex items-center gap-1"><span class="h-2 w-3 rounded bg-pine"></span> Approved</span>
          <span class="flex items-center gap-1"><span class="h-2 w-3 rounded bg-gold-light"></span> All applications</span>
        </p>
      </div>

      <div class="rounded-lg border border-line bg-cream p-6">
        <h2 class="text-xl">Stalls allocated per day</h2>
        <div v-for="d in stats.by_day" :key="d.date" class="mt-3 text-sm">
          <div class="flex justify-between">
            <span>{{ fmtDay(d.date) }}</span>
            <span class="text-muted">{{ d.stalls_allocated }} of {{ stallsPerDay(d) }} · {{ d.applications }} applied</span>
          </div>
          <div class="mt-1 h-2 rounded bg-parchment"><div class="h-2 rounded bg-gold" :style="{ width: pct(d.stalls_allocated, stallsPerDay(d)) }"></div></div>
        </div>
      </div>

      <div class="rounded-lg border border-line bg-cream p-6">
        <h2 class="text-xl">Site planning</h2>
        <div class="mt-4 grid grid-cols-2 gap-4">
          <div>
            <p class="font-serif text-4xl">{{ stats.power?.needs_power ?? 0 }}</p>
            <p class="text-sm text-muted">traders need electricity</p>
          </div>
          <div>
            <p class="font-serif text-4xl">{{ stats.power?.uses_lpg ?? 0 }}</p>
            <p class="text-sm text-muted">traders use bottled gas (LPG)</p>
          </div>
        </div>
        <p class="mt-4 text-xs text-muted">These numbers come from the applications themselves, not from visitor tracking.</p>
      </div>
    </div>

    <div v-if="adminTab === 'map'" class="grid gap-6 lg:grid-cols-3">
      <div class="lg:col-span-2">
        <div class="flex flex-wrap items-center justify-between gap-3 text-sm">
          <select v-model="mapDay" class="block w-full rounded-md border border-line bg-cream px-3 py-2 text-sm text-ink max-w-48" aria-label="Market day">
            <option v-for="d in market?.market_days" :key="d.id" :value="d.date">{{ fmtDay(d.date) }}</option>
          </select>
          <p v-if="isPaisley" class="text-muted">{{ takenCount }} of 25 stalls taken</p>
          <div class="flex gap-4">
            <span class="flex items-center gap-2"><span class="h-3 w-3 rounded-sm bg-gold"></span> Taken</span>
            <span class="flex items-center gap-2"><span class="h-3 w-3 rounded-sm bg-emerald-500/50"></span> Free</span>
          </div>
        </div>
        <div class="mt-4">
          <StallPlan v-if="mapData && isPaisley" admin :stalls="mapStalls" :selected="mapPick" @select="pickStall" />
          <p v-else-if="mapData" class="rounded-lg border border-line bg-cream p-6 text-muted">No stall plan has been added for this market yet. Allocate stalls from the Applications tab.</p>
          <p v-else class="text-muted">Loading the map…</p>
        </div>
      </div>

      <aside class="rounded-lg border border-line bg-cream p-6 space-y-4 text-sm lg:sticky lg:top-24 self-start">
        <p v-if="!picked" class="text-muted">Click a stall to see who has it, or to give it to an approved trader.</p>
        <template v-else>
          <div>
            <p class="text-xs font-medium uppercase tracking-widest text-pine">Stall {{ stallNumber(picked.code) }} · {{ fmtDay(mapDay) }}</p>
            <p class="mt-1 text-muted">{{ picked.stall_type_label }}<span v-if="picked.has_power"> · Electricity</span></p>
          </div>

          <div v-if="picked.app" class="space-y-3">
            <p class="font-serif text-2xl">{{ picked.app.business_name }}</p>
            <p class="text-muted">{{ picked.app.category_label }} · {{ picked.app.contact_name }}</p>
            <div class="flex gap-4">
              <button class="text-sm font-medium text-pine hover:text-wine hover:underline px-0 underline" @click="openFromMap(picked.app.id)">Open application</button>
              <button class="text-xs text-rose-900 underline hover:text-rose-600" @click="removeFromMap">Remove from this stall</button>
            </div>
          </div>

          <div v-else class="space-y-3">
            <p class="font-medium">Free on this day</p>
            <template v-if="waiting.length">
              <select v-model="mapApp" class="block w-full rounded-md border border-line bg-cream px-3 py-2 text-sm text-ink" aria-label="Approved trader">
                <option v-for="a in waiting" :key="a.id" :value="a.id">{{ a.business_name }}</option>
              </select>
              <button class="rounded-lg bg-pine px-3 py-1.5 font-bold text-white hover:bg-pine-pale" @click="allocateFromMap">Give this stall</button>
            </template>
            <p v-else class="text-muted">No approved trader who asked for a {{ picked.stall_type_label.toLowerCase() }} on this day is still waiting for a stall.</p>
          </div>
        </template>
      </aside>
    </div>

    <!-- ===================== APPLICATIONS ===================== -->
    <!-- Two columns on large screens: list (3/5) and review panel (2/5) -->
    <div v-if="adminTab === 'applications'" class="grid gap-6 lg:grid-cols-5">

      <!-- LIST -->
      <div class="lg:col-span-3">
        <select v-model="statusFilter" class="bg-cream mt-1 w-full py-1 px-1.5 rounded-md max-w-3xs cursor-pointer" aria-label="Filter by status">
          <option value="">All statuses</option>
          <option v-for="(info, key) in statusInfo" :key="key" :value="key">{{ info.label }}</option>
        </select>

        <p v-if="!queue.length" class="mt-6 text-muted">No applications with this status.</p>

        <div class="mt-4 divide-y divide-line rounded border border-line bg-cream">
          <button
            v-for="a in queue"
            :key="a.id"
            class="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-white"
            :class="detail?.id === a.id && 'bg-white'"
            @click="openApplication(a.id)"
          >
            <span>
              <span class="block font-medium">{{ a.business_name }}</span>
              <span class="block text-xs text-muted">{{ a.category_label }}</span>
            </span>
            <span class="my-auto tag px-2 text-sm rounded-4xl uppercase shrink-0" :class="statusInfo[a.status]?.cls">{{ statusInfo[a.status]?.label ?? a.status }}</span>
          </button>
        </div>
      </div>

      <!-- REVIEW PANEL -->
      <aside class="lg:col-span-2 p-4 bg-cream rounded-lg">
        <div v-if="!detail" class="card text-sm text-muted">Choose an application to review it.</div>

        <div v-else class="card space-y-5 text-sm lg:sticky lg:top-24">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h2 class="text-2xl">{{ detail.business_name }}</h2>
              <span class="my-auto tag px-2 py-0.5 text-sm rounded-4xl uppercase font-serif" :class="statusInfo[detail.status]?.cls">{{ statusInfo[detail.status]?.label ?? detail.status }}</span>
            </div>
            <button class="btn-text" aria-label="Close" @click="detail = null">✕</button>
          </div>

          <!-- Details as label/value pairs -->
          <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt class="text-muted">Contact</dt><dd>{{ detail.contact_name }}</dd>
            <dt class="text-muted">Email</dt><dd class="break-all">{{ detail.email }}</dd>
            <dt class="text-muted">Phone</dt><dd>{{ detail.phone }}</dd>
            <dt class="text-muted">Postcode</dt><dd>{{ detail.postcode }}</dd>
            <dt class="text-muted">Stall</dt><dd>{{ detail.stall_type }}</dd>
            <dt class="text-muted">Power</dt><dd>{{ detail.power_requirement }}</dd>
            <dt class="text-muted">LPG</dt><dd>{{ detail.uses_lpg ? 'Yes' : 'No' }}</dd>
            <dt class="text-muted">Insurance</dt><dd>until {{ fmtDay(detail.insurance_expiry) }}</dd>
            <dt class="text-muted">Days</dt><dd>{{ detail.market_days.map(fmtDay).join(', ') }}</dd>
          </dl>

          <p v-if="detail.additional_requirements"><span class="text-muted">Requirements:</span> {{ detail.additional_requirements }}</p>
          <p v-if="detail.description" class="text-muted">{{ detail.description }}</p>

          <!-- Documents -->
          <div>
            <p class="font-medium">Documents</p>
            <div class="mt-1 flex flex-wrap gap-4">
              <a v-if="detail.documents.food_registration" :href="detail.documents.food_registration" target="_blank" rel="noopener" class="btn-text underline">Food registration ↗</a>
              <a v-if="detail.documents.gas_safety_certificate" :href="detail.documents.gas_safety_certificate" target="_blank" rel="noopener" class="btn-text">Gas safety ↗</a>
              <span v-if="!detail.documents.food_registration && !detail.documents.gas_safety_certificate" class="text-muted">None uploaded</span>
            </div>
            <p class="mt-1 text-xs text-muted">Links expire after {{ detail.documents_expire_in_seconds / 60 }} minutes.</p>
          </div>

          <!-- Decisions -->
          <div v-if="['submitted', 'under_review'].includes(detail.status)" class="space-y-3 border-t border-line pt-4">
            <button v-if="detail.status === 'submitted'" class="btn-main" @click="setStatus(detail.id, 'under_review')">Start review</button>

            <template v-if="detail.status === 'under_review'">
              <div>
                <label for="admin-note" class="block font-medium">Note to the trader</label>
                <p class="text-xs text-muted">Required to reject or request changes. The trader will see this.</p>
                <textarea id="admin-note" v-model="note" rows="3" class="field mt-1 bg-parchment w-full border-line max-h-30" :class="noteError && 'border-red-700'" />
                <p v-if="noteError" class="mt-1 text-xs text-red-700">{{ noteError }}</p>
              </div>
              <div class="flex flex-row gap-4">
                <button class="rounded-lg bg-pine p-2 text-white font-bold hover:bg-pine-pale hover:text-emerald-300 transition-colors" @click="setStatus(detail.id, 'approved')">Approve</button>
                <button class="btn-text text-ink hover:text-pine transition-colors" @click="setStatus(detail.id, 'changes_requested')">Request changes</button>
                <button class="btn-text text-rose-900 hover:text-rose-600 ml-auto transition-colors" @click="setStatus(detail.id, 'rejected')">Reject</button>
              </div>
            </template>
          </div>

          <!-- Stalls -->
          <div v-if="detail.status === 'approved'" class="space-y-2 border-t border-line pt-4">
            <p class="font-medium">Stalls</p>
            <p v-if="!detail.allocations.length" class="text-muted">No stalls allocated yet.</p>
            <p v-for="al in detail.allocations" :key="al.id">
              <span class="font-medium">{{ fmtDay(al.date) }}:</span> stall {{ stallNumber(al.stall) }}
              <button class="ml-2 text-xs text-rose-900 hover:text-rose-600 underline transition-colors" @click="unallocate(al.id)">Remove</button>
            </p>
            <div v-if="unallocatedDays.length" class="flex flex-wrap gap-2">
              <select v-model="allocDay" class="field max-w-40 bg-parchment p-0.5 pl-1.5 rounded-md" aria-label="Day" @change="loadFreeStalls">
                <option v-for="d in unallocatedDays" :key="d" :value="d">{{ fmtDay(d) }}</option>
              </select>
              <select v-model="allocStall" class="field max-w-40 bg-parchment p-0.5 pl-1.5 rounded-md" aria-label="Stall">
                <option v-for="st in freeStalls" :key="st.stall_id" :value="st.stall_id">Stall {{ stallNumber(st.code) }} ({{ st.stall_type_label }})</option>
              </select>
              <button class="rounded-lg bg-pine px-2 py-1 ml-auto text-white font-bold hover:bg-pine-pale hover:text-emerald-300 transition-colors" @click="allocate">Allocate</button>
            </div>
          </div>

          <!-- History -->
          <details class="border-t border-line pt-4">
            <summary class="cursor-pointer font-medium">History</summary>
            <p v-for="h in detail.history" :key="h.created_at + h.action" class="mt-1 font-mono text-xs">{{ h.created_at }} {{ h.action }}</p>
          </details>
        </div>
      </aside>
    </div>

    <!-- ===================== ENQUIRIES ===================== -->
    <div v-if="adminTab === 'enquiries'" class="space-y-4">
      <select v-model="enquiryType" class="bg-cream mt-1 w-full py-1 px-1.5 rounded-md max-w-3xs cursor-pointer" aria-label="Filter by type">
        <option value="">All types</option>
        <option value="general">General</option>
        <option value="feedback">Feedback</option>
        <option value="data_protection">Data protection</option>
      </select>

      <p v-if="!enquiries.length" class="text-muted">No enquiries.</p>

      <article v-for="e in enquiries" :key="e.id" class="card border border-line bg-cream p-3 rounded-md text-sm">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p><strong>{{ e.name || 'Anonymous' }}</strong> <span class="text-muted">{{ e.email }}</span></p>
          <span class="tag bg-parchment text-muted p-1.5 rounded-4xl">{{ e.type.replaceAll('_', ' ') }} · {{ e.status }}</span>
        </div>
        <p class="mt-2">{{ e.message }}</p>
        <div class="mt-3 flex gap-4">
          <button v-if="e.status === 'new'" class="rounded-lg bg-pine px-2 py-1 text-white font-bold hover:bg-pine-pale hover:text-emerald-300 transition-colors" @click="setEnquiryStatus(e.id, 'acknowledged')">Acknowledge</button>
          <button v-if="e.status !== 'closed'" class="btn-text text-ink hover:text-rose-800 transition-colors" @click="setEnquiryStatus(e.id, 'closed')">Close</button>
        </div>
      </article>
    </div>

    <!-- ===================== ANNOUNCEMENTS ===================== -->
    <div v-if="adminTab === 'news'" class="grid gap-6 lg:grid-cols-2 accent-wine">
      <!-- New announcement form -->
      <div class="card space-y-3 flex flex-col">
        <h2 class="text-xl">New announcement</h2>
        <input v-model="newsForm.title" placeholder="Title" class="field bg-cream w-full py-1 px-1.5 rounded-md" aria-label="Title" />
        <textarea v-model="newsForm.body" rows="4" placeholder="Text" class="field bg-cream w-full rounded-md py-1 px-1.5 max-h-40" aria-label="Text" />
        <label class="flex items-center gap-2 text-sm"><input v-model="newsForm.published" type="checkbox" /> Publish now</label>
        <p v-for="(msg, key) in newsErrors" :key="key" class="text-xs text-red-700">{{ msg }}</p>
        <button class="rounded-lg mt-2 bg-wine w-full p-2 text-white font-bold hover:bg-rose-800 hover:text-rose-100 transition-colors" @click="addNews">Add announcement</button>
      </div>

      <!-- Existing announcements -->
      <div class="space-y-3">
        <p v-if="!adminNews.length" class="text-muted">No announcements yet.</p>
        <article v-for="a in adminNews" :key="a.id" class="bg-cream p-2 rounded-lg text-sm border border-line">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-lg">{{ a.title }}</h3>
            <span class="my-auto tag px-2 py-0.5 text-sm rounded-4xl uppercase bg-pine text-white" :class="a.published && 'bg-pine text-white'">{{ a.published ? 'Published' : 'Draft' }}</span>
          </div>
          <p class="mt-1 text-muted">{{ a.body }}</p>
          <div class="mt-3 flex gap-4">
            <button class="rounded-lg bg-wine px-2 py-1 text-white font-bold hover:bg-rose-800 hover:text-rose-100 transition-colors" @click="togglePublished(a)">{{ a.published ? 'Unpublish' : 'Publish' }}</button>
            <button class="btn-text text-rose-900 hover:text-rose-600" @click="deleteNews(a.id)">Delete</button>
          </div>
        </article>
      </div>
    </div>

    <!-- ===================== MARKET SETTINGS ===================== -->
    <div v-if="adminTab === 'settings'" class="card max-w-md space-y-4 text-sm accent-wine">
      <label class="flex items-center gap-2"><input v-model="settings.applications_open" type="checkbox" /> Applications open</label>
      <label class="flex gap-3 font-serif text-lg">Main colour <input v-model="settings.primary_colour" type="color" /></label>
      <div class="flex flex-col gap-4">
        <button class="rounded-lg mt-2 bg-wine w-full p-2 text-white font-bold hover:bg-rose-800 hover:text-rose-100 transition-colors" @click="saveSettings">Save settings</button>
        <span v-if="settingsSaved" role="status" class="text-pine transition-all">Saved</span>
      </div>
    </div>

    <!-- ===================== AUDIT LOG ===================== -->
    <div v-if="adminTab === 'audit'" class="card">
      <p class="mb-3 text-sm text-muted">The 50 most recent administrator actions.</p>
      <div class="border-line border-2 w-auto p-2 rounded-xl max-w-2xl">
        <p v-for="l in auditLog" :key="l.id" class=" font-mono text-xs">{{ l.created_at }} {{ l.action }} #{{ l.entity_id }}</p>
      </div>
    </div>
  </section>
</template>

