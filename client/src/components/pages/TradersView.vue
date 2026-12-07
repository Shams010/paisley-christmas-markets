<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { api } from '@/lib/api'
import { market, run, fmtDay } from '@/lib/site'
import { onPlan, stallNumber } from '@/lib/stalls'
import placeholder from '@/components/pages/img/trader-placeholder.jpg'

const traders = ref([])
const loading = ref(true)
const open = ref(null)

const category = ref('')
const search = ref('')

const chips = computed(() => [{ code: '', label: 'All' }, ...(market.value?.categories ?? [])])

const shown = computed(() => {
  const q = search.value.trim().toLowerCase()
  return traders.value.filter(
    (t) =>
      (!category.value || t.category === category.value) &&
      (!q || `${t.business_name} ${t.description ?? ''}`.toLowerCase().includes(q)),
  )
})

const placesFor = (t) => (t.stalls ?? []).filter((s) => onPlan(s.stall))

function onKey(e) {
  if (e.key === 'Escape') open.value = null
}

onMounted(async () => {
  window.addEventListener('keydown', onKey)
  traders.value = (await run('GET /traders', () => api.getTraders())) ?? []
  loading.value = false
})

onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <section class="mx-auto max-w-6xl px-4 py-10">
    <h1 class="text-4xl">What's on</h1>
    <p class="mt-2 text-muted">Everyone trading at this year's market.</p>

    <div class="mt-6 flex flex-col gap-4 border-b border-line md:flex-row md:items-center md:justify-between">
      <div class="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        <button
          v-for="c in chips"
          :key="c.code"
          class="border-b-2 px-3 py-1 text-sm"
          :class="category === c.code ? 'border-wine text-wine' : 'border-transparent text-muted hover:text-ink'"
          :aria-pressed="category === c.code"
          @click="category = c.code"
        >
          {{ c.label }}
        </button>
      </div>
      <input v-model="search" type="search" placeholder="Search traders" aria-label="Search traders" class="mb-2 w-full rounded-md bg-cream px-3 py-1.5 md:w-72" />
    </div>

    <p v-if="loading" class="mt-8 text-muted">Loading traders…</p>
    <p v-else-if="!shown.length" class="mt-8 text-muted">No traders match that. Try another category or search.</p>

    <div v-else class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <button
        v-for="t in shown"
        :key="t.id"
        class="group relative aspect-square overflow-hidden border border-line bg-cream text-left"
        @click="open = t"
      >
        <img :src="t.logo_url || placeholder" :alt="t.business_name" class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
        <div class="pointer-events-none absolute inset-0 flex flex-col justify-end">
          <div class="h-32 bg-gradient-to-t from-black/80 to-transparent"></div>
          <span class="shrink-0 bg-black/80 px-3 py-2 text-center text-white font-serif text-lg">{{ t.business_name }}</span>
        </div>
      </button>
    </div>

    <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" @click.self="open = null">
      <div class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-cream" role="dialog" aria-modal="true" :aria-label="open.business_name">
        <img :src="open.logo_url || placeholder" alt="" class="h-56 w-full object-cover" />
        <div class="space-y-3 p-6 text-sm">
          <div class="flex items-start justify-between gap-4">
            <h2 class="text-2xl">{{ open.business_name }}</h2>
            <button class="text-sm font-medium text-pine hover:text-wine hover:underline" aria-label="Close" @click="open = null">✕</button>
          </div>
          <span class="inline-block rounded px-2 py-0.5 text-xs text-pine bg-parchment">{{ open.category_label }}</span>
          <p class="text-muted">{{ open.description }}</p>
          <div v-if="placesFor(open).length">
            <p class="font-medium">Find them at</p>
            <ul class="mt-1 text-muted">
              <li v-for="(s, i) in placesFor(open)" :key="i">Stall {{ stallNumber(s.stall) }}, {{ fmtDay(s.date) }}</li>
            </ul>
          </div>
          <div v-if="open.website_url || open.social_link" class="flex gap-6">
            <a v-if="open.website_url" :href="open.website_url" target="_blank" rel="noopener" class="text-sm font-medium text-pine hover:text-wine hover:underline px-0 underline">Website ↗</a>
            <a v-if="open.social_link" :href="open.social_link" target="_blank" rel="noopener" class="text-sm font-medium text-pine hover:text-wine hover:underline px-0 underline">Social media ↗</a>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
