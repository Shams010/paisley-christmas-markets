<script setup>
import { ref, computed, watch } from 'vue'
import { api } from '@/lib/api'
import { market, isPaisley, run, go, goToSection, fmtDay } from '@/lib/site'
import { planStalls, stallNumber } from '@/lib/stalls'
import StallPlan from '@/components/StallPlan.vue'

const day = ref('')
const stallMap = ref(null)
const selected = ref(null)

async function loadStallMap() {
  selected.value = null
  stallMap.value = (await run('GET /stall-map', () => api.getStallMap(day.value || undefined))) ?? null
  if (stallMap.value && !day.value) day.value = stallMap.value.date
}

watch(day, (d, old) => {
  if (old) loadStallMap()
})
loadStallMap()

const traders = computed(() =>
  isPaisley.value ? planStalls(stallMap.value?.stalls).filter((s) => s.trader) : (stallMap.value?.stalls ?? []).filter((s) => s.trader),
)

const categoryLabel = (code) => market.value?.categories.find((c) => c.code === code)?.label ?? ''

const byCategory = computed(() => {
  const counts = {}
  for (const s of traders.value) counts[s.trader.category] = (counts[s.trader.category] ?? 0) + 1
  return Object.entries(counts).map(([code, n]) => [categoryLabel(code), n])
})

const details = ref({})

async function pick(s) {
  selected.value = selected.value?.stall_id === s.stall_id ? null : s
  const id = selected.value?.trader?.id
  if (id && !details.value[id]) {
    const d = await run(`GET /traders/${id}`, () => api.getTrader(id))
    if (d) details.value = { ...details.value, [id]: d }
  }
}
</script>

<template>
  <section class="mx-auto max-w-6xl px-4 py-10">
    <h1 class="text-4xl">Stall map</h1>
    <p class="mt-2 text-muted">{{ isPaisley ? "Find your way around County Square. Tap a stall to see who is trading there." : "Who is trading where at the event." }}</p>

    <div class="mt-6 flex flex-wrap items-center gap-3 text-sm">
      <label for="map-day" class="font-medium">Showing</label>
      <select id="map-day" v-model="day" class="block w-full rounded-md border border-line bg-cream px-3 py-2 text-sm text-ink max-w-48">
        <option v-for="d in market?.market_days" :key="d.id" :value="d.date">{{ fmtDay(d.date) }}</option>
      </select>
    </div>

    <p v-if="!isPaisley" class="mt-6 rounded-lg border border-line bg-cream p-6 text-muted">
      A stall plan has not been added for this event yet. It has {{ stallMap?.stalls.length ?? 0 }} pitches, and traders will be listed below once they are given one.
    </p>

    <div v-else class="mt-4 grid gap-6 lg:grid-cols-3">
      <div class="lg:col-span-2">
        <StallPlan v-if="stallMap" :stalls="stallMap.stalls" :selected="selected?.stall_id" @select="pick" />
        <p v-else class="text-muted">Loading the map…</p>
      </div>

      <aside class="space-y-4">
        <div class="rounded-lg border border-line bg-cream p-6">
          <template v-if="selected">
            <p class="text-xs font-medium uppercase tracking-widest text-pine">Stall {{ stallNumber(selected.code) }} · {{ selected.stall_type_label }}</p>
            <template v-if="selected.trader">
              <p class="mt-2 font-serif text-2xl">{{ selected.trader.business_name }}</p>
              <span class="inline-block rounded px-2 py-0.5 text-xs text-pine mt-2 bg-parchment">{{ categoryLabel(selected.trader.category) }}</span>
              <p v-if="details[selected.trader.id]" class="mt-3 text-sm text-muted">{{ details[selected.trader.id].description }}</p>
              <button class="mt-3 text-sm font-medium text-pine hover:text-wine hover:underline" @click="go('traders')">See all traders →</button>
            </template>
            <p v-else class="mt-2 text-muted">Nobody is trading here on {{ fmtDay(day) }}.</p>
          </template>
          <template v-else>
            <p class="text-xs font-medium uppercase tracking-widest text-pine">{{ fmtDay(day) }} at a glance</p>
            <p class="mt-2 font-serif text-3xl">{{ traders.length }} <span class="text-lg">traders</span></p>
            <ul class="mt-3 space-y-1 text-sm">
              <li v-for="[label, n] in byCategory" :key="label" class="flex justify-between border-b border-line py-1">
                <span>{{ label }}</span><span class="text-muted">{{ n }}</span>
              </li>
            </ul>
            <p class="mt-3 text-sm text-muted">Highlighted stalls are taken. Choose one to see who is there.</p>
          </template>
        </div>

        <div class="rounded-lg border border-line bg-cream p-6">
          <h2 class="text-xl">Good to know</h2>
          <ul class="mt-2 space-y-1 text-sm text-muted">
            <li>Toilets and first aid are beside the stage.</li>
            <li>Food vans are along County Place, at the bottom of the square.</li>
            <li>Paisley Gilmour Street station is right next to the market.</li>
          </ul>
          <button class="text-sm font-medium text-pine hover:text-wine hover:underline mt-2 px-0" @click="goToSection('home', 'getting-here')">How to get here →</button>
        </div>
      </aside>
    </div>

    <div class="mt-10">
      <h2 class="text-2xl">Trading on {{ fmtDay(day) }}</h2>
      <p v-if="!traders.length" class="mt-2 text-muted">No traders are listed for this day yet.</p>
      <ul v-else class="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="s in traders" :key="s.stall_id" class="flex justify-between border-b border-line py-1">
          <button class="text-left hover:text-wine" @click="pick(s)">{{ s.trader.business_name }}</button>
          <span class="text-muted">Stall {{ stallNumber(s.code) }}</span>
        </li>
      </ul>
      <button class="text-sm font-medium text-pine hover:text-wine hover:underline mt-4 px-0" @click="go('traders')">See everyone at the market →</button>
    </div>
  </section>
</template>
