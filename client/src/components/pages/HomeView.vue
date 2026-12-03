<script setup>
import { computed } from 'vue'
import { market, announcements, go, dateRange, fmtDay, fmtTime } from '@/lib/site'
import bgImg from '@/components/pages/img/home_bg.jpg'

// Google Maps key from the .env file (may be empty)
const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY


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

function scrollToVisit() {
  document.getElementById('visit')?.scrollIntoView({ behavior: 'smooth' })
}
</script>

<template>
  <!-- Only render anything if there is data -->
  <template v-if="market">
    <div class="relative">

      <!-- BACKGROUND IMAGE -->
       <div class="absolute inset-x-0 top-0 h-[40rem]">
        <img :src="bgImg" alt="" class="absolute inset-0 h-full w-full rounded-b-4xl object-cover" />
        <div class="absolute inset-0 rounded-b-4xl bg-black/50"></div>
       </div>

      <!-- CONTENT -->
      <div class="relative z-10 p-4 sm:mx-auto min-w-100 sm:w-2/3 xl:w-3/5 flex flex-col gap-12">

        <!-- TITLE -->
        <section class="pt-32 sm:pt-48">
          <h1 class="text-white text-6xl md:text-8xl max-w-250 mx-auto text-center">{{ market.name }}</h1>
        </section>

        <!-- INTRO -->
        <section class="py-4 bg-cream px-4 rounded-md mx-auto">
          <div class="">
            <h1 class="mt-2 max-w-2xl text-4xl mx-auto text-center leading-tight sm:text-5xl text-pine">{{ market.tagline }}</h1>
            <div class="flex mt-2 flex-row md:text-xl justify-between max-w-xl mx-auto">
              <h2>{{ dateRange }}</h2>
              <span> ● </span>
              <h2>{{ market.location_name }}</h2>
            </div>
          </div>
          <p class="mt-4 text-muted">{{ market.description }}</p>

          <!-- BUTTONS -->
          <div class="md:mx-16 lg:mx-32 xl:mx-48 mt-6 items-center gap-4 flex flex-col md:flex-row md:gap-8 md:justify-between">
            <button class="p-2 w-full md:max-w-50 text-center bg-pine-pale rounded-lg font-serif hover:bg-emerald-500 hover:text-pine transition-colors" @click="scrollToVisit()">Plan your visit</button>
            <button class="bg-gold md:max-w-50 p-2 w-full text-center rounded-lg font-serif hover:bg-gold-light transition-colors hover:text-amber-800" @click="go('apply')">Apply to trade →</button>
          </div>
        </section>

        <!-- NEWS -->
        <section v-if="announcements.length" class="py-4 bg-cream px-4 rounded-md">
          <h1 class="text-3xl mb-2">News</h1>
          <div class="grid gap-4 grid-cols-1 xl:grid-cols-3">
            <article v-for="a in announcements"
              :key="a.id"
              class="border-l-4 border-gold bg-parchment rounded-lg rounded-l-none px-4 py-3"
            >
              <h3 class="text-lg">{{ a.title }}</h3>
            <p class="mt-1 text-sm text-muted">{{ a.body }}</p>
            </article>
          </div>
        </section>

        <!-- PLAN YOUR VISIT -->
        <section id="visit" class="py-4 bg-cream px-4 rounded-md flex flex-col lg:flex-row">
          <div class="w-full lg:max-w-53 mr-4">
            <h1 class="text-3xl mb-2">Plan your visit</h1>
            <div>
              <h3 class="text-xl">Opening times</h3>
              <ul class="mt-2 grid max-h-64 gap-x-6  gap-y-1 overflow-y-auto sm:grid-cols-2 lg:grid-cols-1 text-sm">
                <li v-for="d in market.market_days" :key="d.id" class="flex justify-between lg:max-w-50 border-b border-line py-1">
                  <span class="font-bold">{{ fmtDay(d.date) }}</span>
                  <span class="text-muted">{{ fmtTime(d.opens_at) }}–{{ fmtTime(d.closes_at) }}</span>
                </li>
              </ul>
            </div>
          </div>
          <iframe
            v-if="mapSrc"
            :src="mapSrc"
            title="Map showing the market location"
            class="min-h-72 w-full rounded border border-line mt-4"
            loading="lazy"
          />
        </section>
        <section class="h-30"></section>
      </div>
    </div>
  </template>
</template>