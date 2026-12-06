<script setup>
import { computed } from 'vue'
import { market, announcements, isPaisley, go, dateRange } from '@/lib/site'
import heroImg from '@/components/pages/img/home_bg.jpg'
import heroGif from '@/components/pages/img/mainbg.gif'
import discoverImg from '@/components/pages/img/home-discover.png'
import hoursImg from '@/components/pages/img/home-hours.png'
import bandImg from '@/components/pages/img/home-band.png'
import contactImg from '@/components/pages/img/home-contact.png'
import planImg from '@/components/pages/img/stall-map.png'
import logo from '@/components/pages/img/paisley_logo.png'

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

const directions = computed(() => {
  const m = market.value
  if (!m?.latitude) return []
  const at = `${m.latitude},${m.longitude}`
  return [
    ['Google Maps', `https://www.google.com/maps/dir/?api=1&destination=${at}`],
    ['Apple Maps', `https://maps.apple.com/?daddr=${at}`],
    ['Waze', `https://waze.com/ul?ll=${at}&navigate=yes`],
  ]
})

const time = (t) => {
  const [h, m] = t.slice(0, 5).split(':').map(Number)
  const suffix = h >= 12 ? 'pm' : 'am'
  const hour = h % 12 || 12
  return m ? `${hour}:${String(m).padStart(2, '0')}${suffix}` : `${hour}${suffix}`
}

const hours = computed(() => {
  const lines = {}
  for (const d of market.value?.market_days ?? []) {
    const day = new Date(d.date).toLocaleDateString('en-GB', { weekday: 'long' }) + 's'
    lines[day] = `${time(d.opens_at)} to ${time(d.closes_at)}`
  }
  return Object.entries(lines)
})

const firstDay = computed(() => market.value?.market_days?.[0]?.date)
const lastDay = computed(() => market.value?.market_days?.at(-1)?.date)
const longDate = (d) => new Date(d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

function scrollToGettingHere() {
  document.getElementById('getting-here')?.scrollIntoView({ behavior: 'smooth' })
}

const visitPaisley = [
  ['Paisley Abbey', 'The medieval abbey is a few minutes’ walk from the market and is lit up for the season.'],
  ['Paisley Museum', 'Home to one of the largest collections of Paisley pattern shawls in the world.'],
  ['Sma’ Shot Cottages', 'Restored weavers’ cottages that show how the town’s mill workers lived.'],
  ['Coats Observatory', 'One of the oldest public observatories in Scotland, right in the town centre.'],
]
</script>

<template>
  <div v-if="market">
    <section class="relative flex h-screen min-h-[32rem] items-center justify-center">
      <picture>
        <source media="(min-width: 1024px) and (prefers-reduced-motion: no-preference)" :srcset="heroGif" />
        <img :src="heroImg" alt="" class="absolute inset-0 h-full w-full object-cover" />
      </picture>
      <div class="absolute inset-0 bg-black/45"></div>
      <div class="relative px-4 text-center text-white">
        <img v-if="isPaisley" :src="logo" alt="" class="mx-auto mb-6 h-32 w-auto md:h-44" />
        <h1 class="text-5xl md:text-7xl">{{ market.name }}</h1>
        <p class="mt-4 font-serif text-xl italic md:text-2xl">{{ market.tagline }}</p>
        <p class="mt-6 text-xs font-semibold uppercase tracking-[0.3em]">{{ dateRange }} · {{ market.location_name }}</p>
      </div>
    </section>

    <section v-if="!isPaisley" class="bg-gold-light">
      <div class="mx-auto max-w-3xl px-4 py-10 text-center">
        <p class="text-xs font-semibold uppercase tracking-widest text-wine">Demonstration market</p>
        <p class="mt-3">
          This second market shows how the same platform can be set up for a different client, such as a summer food festival.
          Only the branding, dates, stall types and content change, and none of the code does.
        </p>
        <p class="mt-3 text-muted">Most of its pages are empty on purpose, because it has no traders or applications yet.</p>
      </div>
    </section>

    <section class="grid bg-cream md:grid-cols-2">
      <img :src="discoverImg" alt="" class="h-80 w-full object-cover md:h-full md:min-h-[28rem]" />
      <div class="flex flex-col items-center justify-center px-8 py-16 text-center">
        <h2 class="text-3xl md:text-4xl">Discover {{ market.name }}</h2>
        <p v-if="firstDay" class="mt-6 max-w-md text-muted">
          Join us from <strong class="text-ink">{{ longDate(firstDay) }}</strong> to
          <strong class="text-ink">{{ longDate(lastDay) }}</strong> at {{ market.location_name }}.
        </p>
        <p class="mt-4 max-w-md text-muted">{{ market.description }}</p>
      </div>
    </section>

    <section class="grid bg-cream md:grid-cols-2">
      <div class="order-2 flex flex-col items-center justify-center px-8 py-16 text-center md:order-1">
        <h2 class="text-3xl md:text-4xl">Opening hours</h2>
        <p class="mt-6 text-muted">{{ dateRange }}</p>
        <p v-for="[day, open] in hours" :key="day" class="mt-3 text-muted">{{ day }}: {{ open }}</p>
      </div>
      <img :src="hoursImg" alt="" class="order-1 h-80 w-full object-cover md:order-2 md:h-full md:min-h-[28rem]" />
    </section>

    <section v-if="isPaisley" class="relative py-24 text-center text-white">
      <img :src="bandImg" alt="" class="absolute inset-0 h-full w-full object-cover blur-sm" />
      <div class="absolute inset-0 bg-black/55"></div>
      <div class="relative mx-auto max-w-3xl px-4">
        <h2 class="text-3xl md:text-4xl">• Paisley’s own Christmas market •</h2>
        <p class="mt-4 font-serif text-lg italic">“Made in Paisley, by the people of Paisley.”</p>
        <p class="mt-6 text-white/90">
          The market draws on the town’s weaving history and the famous Paisley pattern. Most of the stalls belong to local makers, bakers and
          food producers, and the stage hosts choirs and bands from across Renfrewshire every weekend.
        </p>
        <button class="mt-8 transition-all border border-white px-6 py-3 text-xs font-semibold uppercase tracking-widest hover:bg-cream hover:text-ink" @click="go('traders')">
          See who’s trading
        </button>
      </div>
    </section>

    <section class="border-t border-line bg-cream">
      <div class="mx-auto grid max-w-6xl gap-12 px-4 py-16 text-center md:grid-cols-3">
        <div>
          <h2 class="text-2xl">Getting here</h2>
          <p class="mt-3 text-muted">Plan your journey to the market.</p>
          <button class="mt-6 transition-all bg-wine px-5 py-3 text-xs font-semibold uppercase tracking-widest text-white hover:bg-wine-dark" @click="scrollToGettingHere">Find out more</button>
        </div>
        <div v-if="!isPaisley">
          <h2 class="text-2xl">What's on</h2>
          <p class="mt-3 text-muted">See who is trading at the event.</p>
          <button class="mt-6 transition-all bg-wine px-5 py-3 text-xs font-semibold uppercase tracking-widest text-white hover:bg-wine-dark" @click="go('traders')">See traders</button>
        </div>
        <div v-else>
          <h2 class="text-2xl">Events</h2>
          <p class="mt-3 text-muted">Choirs, bands and family activities every weekend.</p>
          <button class="mt-6 transition-all bg-wine px-5 py-3 text-xs font-semibold uppercase tracking-widest text-white hover:bg-wine-dark" @click="go('events')">View events</button>
        </div>
        <div>
          <h2 class="text-2xl">Trade with us</h2>
          <p class="mt-3 text-muted">Bring your business to {{ market.name }}.</p>
          <button class="mt-6 transition-all bg-wine px-5 py-3 text-xs font-semibold uppercase tracking-widest text-white hover:bg-wine-dark" @click="go('apply')">Apply for a stall</button>
        </div>
      </div>
    </section>

    <section v-if="announcements.length" class="border-t border-line bg-parchment">
      <div class="mx-auto max-w-6xl px-4 py-16">
        <h2 class="text-center text-3xl">Latest news</h2>
        <div class="mt-8 grid gap-6 md:grid-cols-3">
          <article v-for="a in announcements" :key="a.id" class="border-t-4 border-gold bg-cream p-6">
            <h3 class="text-lg">{{ a.title }}</h3>
            <p class="mt-2 text-sm text-muted">{{ a.body }}</p>
          </article>
        </div>
      </div>
    </section>

    <section id="getting-here" class="border-t border-line bg-cream">
      <div class="mx-auto grid max-w-6xl gap-10 px-4 py-16 lg:grid-cols-2">
        <div>
          <h2 class="text-3xl md:text-4xl">Getting here</h2>
          <p class="mt-4 font-medium">{{ market.location_name }}<br />{{ market.location_postcode }}</p>
          <ul v-if="isPaisley" class="mt-6 space-y-3 text-muted">
            <li><strong class="text-ink">By train:</strong> Paisley Gilmour Street station is right next to the market, with fast trains from Glasgow Central.</li>
            <li><strong class="text-ink">By bus:</strong> most local buses stop a short walk away in the town centre.</li>
            <li><strong class="text-ink">By car:</strong> use the town centre car parks. County Square is closed to traffic while the market is open.</li>
          </ul>
          <div class="mt-6 flex flex-wrap gap-3">
            <a
              v-for="[name, url] in directions"
              :key="name"
              :href="url"
              target="_blank"
              rel="noopener"
              class="border transition-all border-wine px-4 py-2 text-xs font-semibold uppercase tracking-widest text-wine hover:bg-wine hover:text-white"
            >
              {{ name }}
            </a>
          </div>
          <button v-if="isPaisley" class="mt-8 flex items-center gap-4 text-left" @click="go('map')">
            <img :src="planImg" alt="" class="h-20 w-24 rounded border border-line object-cover" />
            <span>
              <span class="block font-serif text-lg">Market map</span>
              <span class="text-sm text-muted">See where every stall is →</span>
            </span>
          </button>
        </div>
        <iframe v-if="mapSrc" :src="mapSrc" title="Map showing the market location" class="min-h-80 w-full border border-line" loading="lazy" />
      </div>
    </section>

    <section v-if="isPaisley" class="border-t border-line bg-parchment">
      <div class="mx-auto max-w-6xl px-4 py-12">
        <h2 class="text-center text-2xl">Make a day of it in Paisley</h2>
        <div class="mt-8 grid gap-6 text-center sm:grid-cols-2 lg:grid-cols-4">
          <div v-for="[name, text] in visitPaisley" :key="name">
            <h3 class="text-lg">{{ name }}</h3>
            <p class="mt-1 text-sm text-muted">{{ text }}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="relative -mb-12 py-24">
      <img :src="contactImg" alt="" class="absolute inset-0 h-full w-full object-cover" />
      <div class="absolute inset-0 bg-black/50"></div>
      <div class="relative mx-auto max-w-lg border border-white/40 bg-black/50 px-8 py-10 text-center text-white">
        <h2 class="text-3xl">Get in touch</h2>
        <p class="mt-3 text-white/90">Any questions about {{ market.name }}? Get in touch.</p>
        <button class="mt-6 transition-all border border-white px-6 py-3 text-xs font-semibold uppercase tracking-widest hover:bg-cream hover:text-ink" @click="go('contact')">
          Contact us
        </button>
      </div>
    </section>
  </div>
</template>
