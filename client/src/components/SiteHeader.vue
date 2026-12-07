<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { tab, tabs, market, user, isAdmin, isPaisley, go, dateRange, signOut } from '@/lib/site'
import logo from '@/components/pages/img/paisley_logo.png'

const menuOpen = ref(false)
const accountOpen = ref(false)
const scrolled = ref(false)

const mainTabs = computed(() =>
  tabs
    .filter(([key]) => ['home', 'traders', 'food', 'events', 'map', 'faq', 'apply', 'contact'].includes(key))
    .filter(([key]) => isPaisley.value || !['food', 'events'].includes(key)),
)

const overHero = computed(() => tab.value === 'home' && !scrolled.value && !menuOpen.value)

function onScroll() {
  scrolled.value = window.scrollY > 60
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll)
})

onUnmounted(() => window.removeEventListener('scroll', onScroll))

function navigate(key) {
  go(key)
  menuOpen.value = false
  accountOpen.value = false
}

async function logOut() {
  menuOpen.value = false
  accountOpen.value = false
  await signOut()
}
</script>

<template>
  <header
    class="top-0 z-40 w-full text-white transition-colors duration-300"
    :class="tab === 'home' ? 'fixed' : 'sticky shadow-md'"
    :style="overHero ? { background: 'linear-gradient(rgb(0 0 0 / 0.55), transparent)' } : { background: market?.primary_colour ?? '#7a1f2b' }"
  >
    <div class="mx-auto flex max-w-[90rem] items-center justify-between gap-4 px-4 py-3 xl:px-6">
      <button class="text-left" :aria-label="`${market?.name ?? 'Market'} home`" @click="navigate('home')">
        <img v-if="isPaisley" :src="logo" :alt="market?.name" class="h-14 w-auto" />
        <template v-else>
          <span class="block font-serif text-lg font-semibold leading-tight">{{ market?.name ?? 'Loading…' }}</span>
          <span v-if="dateRange" class="block text-xs opacity-80">{{ dateRange }}</span>
        </template>
      </button>

      <nav class="hidden items-center gap-5 xl:flex" aria-label="Main">
        <button
          v-for="[key, label] in mainTabs"
          :key="key"
          class="nav-link text-xs font-semibold uppercase tracking-widest"
          :class="tab === key && 'text-gold-light'"
          :aria-current="tab === key ? 'page' : undefined"
          @click="navigate(key)"
        >
          {{ label }}
        </button>
        <span class="h-5 border-r border-white/40"></span>

        <div class="relative">
          <button
            class="nav-link flex items-center gap-1 text-xs font-semibold uppercase tracking-widest"
            :class="['account', 'admin', 'login'].includes(tab) && 'text-gold-light'"
            :aria-expanded="accountOpen"
            aria-haspopup="true"
            @click="accountOpen = !accountOpen"
          >
            My account <span class="text-[0.6rem]">▼</span>
          </button>
          <div v-if="accountOpen" class="fixed inset-0 z-40" @click="accountOpen = false"></div>
          <div v-if="accountOpen" class="absolute right-0 z-50 mt-3 w-52 overflow-hidden rounded-md bg-cream text-sm text-ink shadow-lg">
            <p v-if="user" class="truncate border-b border-line px-4 py-2 text-xs text-muted">{{ user.email }}</p>
            <button v-if="!user" class="block w-full px-4 py-2 text-left hover:bg-parchment" @click="navigate('login')">Log in</button>
            <template v-else>
              <button class="block w-full px-4 py-2 text-left hover:bg-parchment" @click="navigate('account')">My account</button>
              <button v-if="isAdmin" class="block w-full px-4 py-2 text-left hover:bg-parchment" @click="navigate('admin')">Admin dashboard</button>
              <button class="block w-full border-t border-line px-4 py-2 text-left hover:bg-parchment" @click="logOut()">Log out</button>
            </template>
          </div>
        </div>
      </nav>

      <button
        class="rounded p-2 hover:bg-white/10 xl:hidden"
        :aria-expanded="menuOpen"
        aria-controls="mobile-menu"
        aria-label="Menu"
        @click="menuOpen = !menuOpen"
      >
        <svg class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path v-if="!menuOpen" stroke-linecap="round" d="M4 6h16M4 12h16M4 18h16" />
          <path v-else stroke-linecap="round" d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>

    <nav v-if="menuOpen" id="mobile-menu" class="flex flex-col gap-1 border-t border-white/20 px-4 py-3 xl:hidden" aria-label="Main">
      <button
        v-for="[key, label] in mainTabs"
        :key="key"
        class="nav-link self-start text-sm font-semibold uppercase tracking-widest"
        :class="tab === key && 'text-gold-light'"
        @click="navigate(key)"
      >
        {{ label }}
      </button>
      <p class="mt-3 border-t border-white/20 pt-3 text-xs uppercase tracking-widest opacity-70">My account</p>
      <button v-if="!user" class="nav-link self-start text-sm font-semibold uppercase tracking-widest" @click="navigate('login')">Log in</button>
      <template v-else>
        <button class="nav-link self-start text-sm font-semibold uppercase tracking-widest" :class="tab === 'account' && 'text-gold-light'" @click="navigate('account')">My account</button>
        <button v-if="isAdmin" class="nav-link self-start text-sm font-semibold uppercase tracking-widest" :class="tab === 'admin' && 'text-gold-light'" @click="navigate('admin')">Admin dashboard</button>
        <button class="nav-link self-start text-sm font-semibold uppercase tracking-widest" @click="logOut()">Log out</button>
      </template>
    </nav>
  </header>
</template>
