import { ref, computed, watch } from 'vue'
import { api, ApiError } from '@/lib/api'
import { analytics } from '@/lib/analytics'
import router from '@/router'

// ------------------------------------------------------------------------

export const tab = computed(() => router.currentRoute.value.name ?? '')
export const previousTab = ref('home')
export const market = ref(null)         // Market details via API
export const announcements = ref([])    // News items
export const user = ref(null)           // User or null
export const isAdmin = ref(false)
export const log = ref('Ready.')        // Default log
export const isPaisley = computed(() => market.value?.slug === 'paisley')


// Tab list; id, Name
export const tabs = [
  ['home', 'Home'],
  ['traders', "What's on"],
  ['food', 'Food & drink'],
  ['events', 'Events'],
  ['map', 'Stall map'],
  ['faq', 'FAQ'],
  ['accessibility', 'Accessibility guide'],
  ['apply', 'Apply for a stall'],
  ['contact', 'Contact'],
  ['account', 'My account'],
  ['admin', 'Admin'],
  ['privacy', 'Privacy'],
]

export function go(key) {
  // DEBUG: what are we trying to do, and does that page exist?
  console.log('go():', key, '| route exists:', router.hasRoute(key))
  // DEBUG: list the names of every route the router knows about
  console.log('known routes:', router.getRoutes().map((r) => r.name))

  if (router.hasRoute(key)) {
    // router.push returns a promise. If navigation was blocked or
    // cancelled, it resolves with a "failure" object explaining why.
    router.push({ name: key }).then((failure) => {
      if (failure) console.warn('Navigation failed:', failure)
    })
  } else {
    console.warn(`No page called "${key}" yet`)
  }
}

export function goToSection(key, id) {
  router.push({ name: key, hash: '#' + id })
}

export const returnTo = ref('home')

// ---- [ API stuff ] -----------------------------------------------------

function show(label, value) {

  log.value = `${label}\n${JSON.stringify(value, null, 2)}`
  if (import.meta.env.DEV) console.log(label, value)
}

// Calls the API, shows the result in the log and returns it. 
export async function run(label, fn, errorsRef) {

  if (errorsRef) errorsRef.value = {}
  
  try {
    const result = await fn()
    show(`${label} -> OK`, result ?? null)
    return result ?? true
  } catch (e) {
    if (e instanceof ApiError) {
      show(`${label} -> ${e.status} ${e.code}`, { message: e.message, fields: e.fields })
      if (errorsRef) errorsRef.value = e.fields
    } else {
      show(`${label} -> failed`, { message: String(e?.message ?? e) })
    }
    return undefined
  }
}

// ---- [ Loading ] ---------------------------------------------------------

// Loads public data (market data & announcements)
export async function loadPublic() {
  market.value = await run('GET /market', () => api.getMarket())
  if (!market.value) return                    // stop if the market didn't load
  announcements.value = (await run('GET /announcements', () => api.getAnnouncements())) ?? []
}

// Refreshes/updates user state; at startup and when logging in/out
function refreshUser(u) {
  user.value = u
  isAdmin.value = u?.app_metadata?.role === 'admin'
}

let started = false

// Initialises site (only called once in App.vue)
export async function initSite() {
  
  if (started) return
  started = true

  // Refresh user whenever authentifying
  api.onAuthChange(refreshUser)         
  
  // Load whoever is currently logged in
  refreshUser(await api.currentUser())

  // Load the rest
  await loadPublic()
}

// Logs out user
export async function signOut() {
  await api.signOut()
  go('home')
}

// ---- [ Formatting stuff ] ---------------------------------------------------

export const dateRange = computed(() => {
  const m = market.value
  if (!m?.start_date) return ''
  const fmt = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  return `${fmt(m.start_date)} – ${fmt(m.end_date)} ${m.end_date.slice(0, 4)}`
})

// Format as "Fri 27 Nov"
export const fmtDay = (d) =>
  new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

// Format as "HH:MM"
export const fmtTime = (t) => (t ?? '').slice(0, 5)

// ---- [ Privacy stuff ] ------------------------------------------------------------------------

export const statsOff = ref(analytics.isOptedOut())

export function toggleStats() {
  statsOff.value = !statsOff.value
  analytics.setOptOut(statsOff.value)
}