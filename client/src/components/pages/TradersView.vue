<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { api } from '@/lib/api'
import { market, run, fmtDay } from '@/lib/site'

const traders = ref([])      // the list from the API
const category = ref('')     // chosen category code; '' = all
const search = ref('')       // text typed in the search box
const loading = ref(true)
const trader = ref(null)     // the trader open in the pop-up, or null


// Gets traders, filtered by category
async function loadTraders() {
  loading.value = true
  traders.value = (await run('GET /traders', () => api.getTraders(category.value || undefined))) ?? []
  loading.value = false
}

// Filters already existing list on browser's end
const shown = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return traders.value
  return traders.value.filter(
    (t) => t.business_name.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q),
  )
})

const chips = computed(() => [{ code: '', label: 'All' }, ...(market.value?.categories ?? [])])


// Opens the pop-up with one trader's full details
async function openTrader(id) {
  trader.value = (await run(`GET /traders/${id}`, () => api.getTrader(id))) ?? null
}

// Closes the pop-up with the Escape key (expected behaviour for pop-ups)
function onKey(e) {
  if (e.key === 'Escape') trader.value = null
}

onMounted(() => {
  loadTraders()
  window.addEventListener('keydown', onKey)
})

// Remove the listener when leaving the page
onUnmounted(() => window.removeEventListener('keydown', onKey))

// Reload from the server when a different category is chosen
watch(category, loadTraders)

//------------

const expandedId = ref(null)
const details = ref({})

// Opens or closes a card. Details are kept after first open, so reopening is instant
async function toggle(id) {

  if (expandedId.value === id) {
    expandedId.value = null
    return
  }

  expandedId.value = id

  if (!details.value[id]) {
    const d = await run(`GET /traders/${id}`, () => api.getTrader(id))

    // Copy the object with the new entry added, so Vue notices the change
    if (d) details.value = { ...details.value, [id]: d }
  }
}
</script>
<template>
  <section class="mx-auto max-w-6xl px-4 py-10">
    <h1 class="text-4xl">Traders</h1>
    <p class="mt-2 text-muted">Everyone selling at this year's market. Filter by what you're looking for.</p>

    <!-- FILTER BAR -->
    <div class="mt-6 flex flex-col gap-4 lg:gap-24 md:flex-row sm:items-center sm:justify-between border-b border-line">
      <div class="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        <button
          v-for="c in chips"
          :key="c.code"
          class="tag px-3 py-1 text-sm border-b-2"
          :class="category === c.code ? 'border-wine text-wine' : 'border-transparent text-muted hover:text-ink'"
          :aria-pressed="category === c.code"
          @click="category = c.code"
        >
          {{ c.label }}
        </button>
      </div>
      <input v-model="search" type="search" placeholder="Search traders" aria-label="Search traders" class="bg-cream mb-2 py-1 px-1.5 rounded-md w-full md:w-auto grow cursor-pointer" />
    </div>

    <!-- STATES -->
    <p v-if="loading" class="mt-8 text-muted">Loading traders…</p>
    <p v-else-if="!shown.length" class="mt-8 text-muted">
      No traders match that. Try another category or search, or check back soon.
    </p>
    
    <!-- CARD GRID -->
    <div v-else class="mt-8 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
    <!-- The open card gets a wine border -->
      <article
        v-for="t in shown"
        :key="t.id"
        class="card bg-cream border border-line rounded-lg p-2 flex flex-col text-left transition hover:border-wine"
        :class="expandedId === t.id ? 'border-wine' : 'hover:border-wine'"
      >
        <!-- TOP OF THE CARD -->
        <button
          class="flex flex-col text-left"
          :aria-expanded="expandedId === t.id"
          :aria-controls="`trader-${t.id}`"
          @click="toggle(t.id)"
        >
          <div class="flex flex-row">
              <!-- Logo if there is one, otherwise the first letter of the name -->
              <img v-if="t.logo_url" :src="t.logo_url" :alt="`${t.business_name} logo`" class="mb-4 h-16 w-16 rounded object-contain" />
              <div v-else class=" flex h-16 w-16 items-center justify-center rounded bg-parchment font-serif text-2xl text-wine" aria-hidden="true">
                {{ t.business_name.charAt(0) }}
              </div>
              <div class="ml-2">
                <h2 class="text-xl">{{ t.business_name }}</h2>
                <span class="tag mt-1 self-start">{{ t.category_label }}</span>
              </div>
            </div>

          <!-- Description -->
          <p class="mt-3 text-sm text-muted" :class="expandedId !== t.id && 'line-clamp-3'">{{ t.description }}</p>
          <span class="mt-3 text-xs font-medium text-pine">
            {{ expandedId === t.id ? 'Show less ↑' : 'More details ↓' }}
          </span>
        </button>

        <!-- OPENED PART -->
        <div
          v-if="expandedId === t.id"
          :id="`trader-${t.id}`"
          class="mt-4 cursor-pointer space-y-3 border-t border-line pt-4 text-sm transition-all"
          @click="toggle(t.id)"
        >
          <p v-if="!details[t.id]" class="text-muted">Loading…</p>

          <template v-else>
            <!-- Where and when to find them -->
            <div v-if="details[t.id].stalls?.length">
              <p class="font-medium">Find them at</p>
              <ul class="mt-1 text-muted">
                <li v-for="(s, i) in details[t.id].stalls" :key="i">Stall {{ s.stall }}, {{ fmtDay(s.date) }}</li>
              </ul>
            </div>

            <!-- External links, opening in a new tab -->
            <div v-if="details[t.id].website_url || details[t.id].social_link" class="flex gap-6">
              <a v-if="details[t.id].website_url" :href="details[t.id].website_url" target="_blank" rel="noopener"
              class="btn-text p-0 underline text-ink hover:text-pine-pale transition-colors" @click.stop>
                Website ↗</a>
              <a v-if="details[t.id].social_link" :href="details[t.id].social_link" target="_blank" rel="noopener"
              class="btn-text p-0 underline text-ink hover:text-pine-pale transition-colors" @click.stop>
                Social media ↗</a>
            </div>

            <p v-if="!details[t.id].stalls?.length && !details[t.id].website_url && !details[t.id].social_link" class="text-muted">
              No further details yet.
            </p>
          </template>
        </div>
      </article>
    </div>
  </section>
</template>