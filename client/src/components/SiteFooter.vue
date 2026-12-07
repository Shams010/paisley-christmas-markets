<script setup>
import facebook from '@/components/pages/img/icon1.png'
import instagram from '@/components/pages/img/icon2.png'
import tiktok from '@/components/pages/img/icon3.png'

import { MARKET } from '@/lib/api'
import { analytics } from '@/lib/analytics'
import { market, go, statsOff, toggleStats } from '@/lib/site'

const socials = [
  ['Facebook', facebook],
  ['Instagram', instagram],
  ['TikTok', tiktok],
]

const demoMarkets = [
  ['', 'Paisley Christmas Market'],
  ['clyde-coast-food-festival', 'Clyde Coast Food Festival'],
]
</script>
<template>
  <footer class="border-t border-line bg-cream">
    <!-- On phones the parts stack; from 640px (sm:) they sit in a row -->
    <div class="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 text-sm sm:flex-row sm:justify-between">

      <!-- LEFTSIDE -->
      <div class="space-y-3">
        <p class="font-serif text-lg">{{ market?.name ?? 'Christmas Market' }}</p>
        <nav class="flex flex-wrap gap-x-6 gap-y-2" aria-label="Footer">
          <button class="btn-text p-0 hover:text-pine-pale transition-colors" @click="go('privacy')">Privacy notice</button>
          <button class="btn-text p-0 hover:text-pine-pale transition-colors" @click="go('accessibility')">Accessibility guide</button>
          <button class="btn-text p-0 hover:text-pine-pale transition-colors" @click="go('contact')">Contact us</button>
          <!-- Only shown if statistics are set up for this copy of the site -->
          <button v-if="analytics.configured" class="btn-text p-0 hover:text-pine-pale transition-colors" @click="toggleStats">
            {{ statsOff ? 'Turn statistics on' : 'Opt out of statistics' }}
          </button>
        </nav>
        <div class="flex gap-3" aria-label="Social media">
          <img v-for="[name, icon] in socials" :key="name" :src="icon" :alt="name" :title="name" class="h-7 w-7 rounded-md object-contain" />
        </div>
      </div>

      <!-- RIGHTSIDE -->
      <!-- this is optional, but it's here just in case we want to access the dummy alternate website -->
      <div class="space-y-2">
        <p class="text-xs font-medium uppercase tracking-widest text-pine">Also on this platform</p>
        <div class="flex flex-wrap sm:flex-col gap-2">
          <a
            v-for="[slug, label] in demoMarkets"
            :key="slug"
            :href="slug ? `?market=${slug}` : '?'"
            class="tag hover:text-pine-pale transition-colors"
            :class="slug === MARKET && 'text-pine font-bold underline'"
          >
            {{ label }}
          </a>
        </div>
      </div>
    </div>

    <!-- COURSEWORK DISCLAIMER -->
    <p class="mx-auto max-w-6xl border-t border-line px-4 py-4 text-xs text-muted">
      A demonstration site for university coursework. The market is fictitious.
    </p>
  </footer>
</template>