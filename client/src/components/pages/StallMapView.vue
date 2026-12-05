<script setup>
import { ref, computed, watch } from 'vue'
import { api } from '@/lib/api'
import { market, run, fmtDay } from '@/lib/site'

const day = ref('')
const stallMap = ref(null)   // the API's answer for a particular day
const loading = ref(false)
const selected = ref(null)

// Fetches the map for the chosen day
async function loadStallMap() {
  if (!day.value) return
  loading.value = true
  selected.value = null
  stallMap.value = (await run('GET /stall-map', () => api.getStallMap(day.value))) ?? null
  loading.value = false
}

watch(day, loadStallMap)

// Start on today if it's a market day, otherwise the first market day.
watch(
  market,
  (m) => {
    if (!m || day.value) return
    const today = new Date().toISOString().slice(0, 10)
    day.value = m.market_days.some((d) => d.date === today) ? today : (m.market_days[0]?.date ?? '')
  },
  { immediate: true },
)

// The stalls, sorted by code (A1, A2, B1…) for the list below the map.
const sortedStalls = computed(() =>
  [...(stallMap.value?.stalls ?? [])].sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true })),
)

// Totals for the line above the map
const takenCount = computed(() => sortedStalls.value.filter((s) => s.trader).length)

const selectedCategory = computed(
  () => market.value?.categories.find((c) => c.code === selected.value?.trader?.category)?.label ?? '',
)
</script>

<template>
  <section class="mx-auto max-w-6xl px-4 py-10">
    <h1 class="text-4xl">Stall Map</h1>
    <p class="mt-2 text-muted">Pick a day to see who's trading where.</p>

    <!-- DAY PICKER -->
    <div class="mt-6 flex gap-2 overflow-x-auto border-b-2 border-line" role="group" aria-label="Market day">
      <button
        v-for="d in market?.market_days"
        :key="d.id"
        class="tag px-3 py-1 text-sm border-b-2 shrink-0"
        :class="day === d.date ? 'border-wine text-wine' : 'border-transparent text-muted hover:text-ink'"
        :aria-pressed="day === d.date"
        @click="day = d.date"
      >
        {{ fmtDay(d.date) }}
      </button>
    </div>

    <!-- SUMMARY AND LEGEND -->
    <div class="mt-4 flex flex-wrap items-center justify-between gap-4 text-sm">
      <p v-if="stallMap" class="text-muted">{{ takenCount }} of {{ sortedStalls.length }} stalls taken on {{ fmtDay(day) }}</p>
      <div class="flex gap-4">
        <span class="flex items-center gap-2"><span class="h-3 w-3 rounded-sm bg-gold"></span> Taken</span>
        <span class="flex items-center gap-2"><span class="h-3 w-3 rounded-sm border border-line bg-cream"></span> Free</span>
      </div>
    </div>

    <!-- STALL MAP -->
    <p v-if="loading" class="mt-6 text-muted">Loading the map…</p>
    <template v-else-if="stallMap">
      <div class="mt-4 overflow-x-auto">
        <div class="relative aspect-[16/9] min-w-[640px] rounded border border-[#9a9283] bg-line" aria-hidden="true">
          <!-- Each stall is placed by percentage. -translate-x/y-1/2 centres
               the box on its point rather than hanging off it. -->
          <component
            :is="s.trader ? 'button' : 'span'"
            v-for="s in stallMap.stalls"
            :key="s.stall_id"
            tabindex="-1"
            class="absolute -translate-x-1/2 -translate-y-1/2 rounded-sm px-3 py-5 md:px-5 md:py-8 text-xs"
            :class="[
              s.trader ? 'cursor-pointer bg-gold font-medium hover:bg-gold-light hover:text-amber-800 transition-all' : 'border border-[#9a9283] bg-cream',
              selected?.stall_id === s.stall_id && 'bg-wine text-white hover:text-white ring-2 ring-wine hover:bg-wine',
            ]"
            :style="{ left: s.map_x + '%', top: s.map_y + '%' }"
            :title="s.trader ? s.trader.business_name : 'Free'"
            @click="s.trader && (selected = s)"
          >
            {{ s.code }}
          </component>
        </div>
      </div>
      <p class="mt-2 text-xs text-muted">Plan not to scale. Click a taken stall to see who's there.</p>

      <!-- SELECTED STALL: details of the stall clicked on the plan -->
      <div v-if="selected" class="card bg-cream mt-4 p-2 rounded-lg border border-line flex items-start justify-between gap-4">
        <div>
          
          <p class="mt-1 font-serif text-xl">{{ selected.trader.business_name }}</p>
          <div class="flex flex-row justify-between gap-6">
            <p class="text-xs font-medium uppercase tracking-widest text-pine">Stall {{ selected.code }}</p>
            <p class="text-xs text-muted"> {{ selected.stall_type_label }}<span v-if="selected.has_power"> · Electricity</span></p>
          </div>
          <p v-if="selectedCategory" class="tag mt-1">{{ selectedCategory }}</p>
        </div>
        <button class="btn-text" aria-label="Close" @click="selected = null">✕</button>
      </div>

      <!-- STALL LIST -->
      <details class="mt-8">
        <summary class="cursor-pointer font-medium underline text-ink hover:text-pine-pale max-w-3xs">List of stalls on {{ fmtDay(day) }}</summary>
        <ul class="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <li v-for="s in sortedStalls" :key="s.stall_id" class="flex justify-between border-b border-line py-1">
            <span>Stall {{ s.code }}</span>
            <span :class="s.trader ? '' : 'text-muted'">{{ s.trader ? s.trader.business_name : 'Free' }}</span>
          </li>
        </ul>
      </details>
    </template>
  </section>
</template>