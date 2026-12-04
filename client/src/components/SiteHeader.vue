<script setup>
import { ref, computed } from 'vue'
import { tab, tabs, market, user, isAdmin, go, dateRange, signOut } from '@/lib/site'

// Mobile menu
const menuOpen = ref(false)


// Tabs that are actively shown
const mainTabs = computed(() =>
  tabs.filter(([key]) => ['home', 'traders', 'map', 'apply', 'contact'].includes(key)),
)

// Switches tab and closes the mobile menu if it is active
function navigate(key) {
  go(key)
  menuOpen.value = false
}

// Log out and close the mobile menu
async function logOut() {
  menuOpen.value = false
  await signOut()
}
</script>
<template>
  <header
    class="sticky top-0 z-40 text-white shadow-md"
    :style="{ background: market?.primary_colour ?? '#7a1f2b' }"
  >
    <div class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">

      <!-- Market Name -->
      <button class="text-left" @click="navigate('home')">
        <span class="block font-serif text-lg font-semibold leading-tight">
          {{ market?.name ?? 'Loading…' }}
        </span>
        <span v-if="dateRange" class="block text-xs opacity-80">{{ dateRange }}</span>
      </button>

      <!-- Desktop Menu -->
      <nav class="hidden items-center lg:flex" aria-label="Main">
        <div class="flex gap-6">
          <!-- Regular nav -->
          <button
            v-for="[key, label] in mainTabs"
            :key="key"
            class="nav-link text-md font-serif hover:text-amber-100 transition-all text-center capitalize"
            :class="tab === key && 'text-gold transition-all'"
            :aria-current="tab === key ? 'page' : undefined"
            @click="navigate(key)"
          >
            {{ label }}
          </button>
        </div>
        

        <!-- Admin-only -->
        <div
          v-if="isAdmin"
          class="nav-link flex flex-row text-md font-serif hover:text-amber-100 transition-all text-center"
          :class="tab === 'admin' && 'text-gold transition-all'"
          @click="navigate('admin')"
        >
          <div class="ml-6 border-r-2 border-[#6d111f]"></div>
          <div class="ml-5"></div>
          <button @click="navigate('admin')">
            Admin
          </button>
          
        </div>

        <!-- Log-in variant -->
        <div class="flex flex-row">
          <div class="ml-6 border-r-2 border-[#6d111f]"></div>
          <div class="ml-5"></div>
          <div class="flex flex-row gap-6">
            
            <button
            class="nav-link text-md font-serif hover:text-amber-100 transition-all text-center"
            :class="tab === 'account' && 'text-gold transition-all'"
            @click="navigate(user ? 'account' : 'login')"
            >
                {{ user ? 'My Account' : 'Log In' }}
            </button>
            <!-- Log Out -->
            <button
            v-if="user"
            class="nav-link text-md font-serif hover:text-amber-100 transition-all text-center"
            @click="logOut()"
            >
                Log Out
            </button>
          </div>
        </div>
      </nav>

      <!-- Mobile Menu Button -->
      <button
        class="rounded p-2 hover:bg-white/10 lg:hidden"
        :aria-expanded="menuOpen"
        aria-controls="mobile-menu"
        aria-label="Menu"
        @click="menuOpen = !menuOpen"
      >
        <!-- Icon -->
        <svg class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path v-if="!menuOpen" stroke-linecap="round" d="M4 6h16M4 12h16M4 18h16" />
          <path v-else stroke-linecap="round" d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>

    <!-- Mobile Menu -->
    <nav v-if="menuOpen" id="mobile-menu" class="flex flex-col space-y-1 border-t border-white/20 px-4 py-3 md:hidden transition-all" aria-label="Main">
      <button
        v-for="[key, label] in mainTabs"
        :key="key"
        class="nav-link text-md font-serif hover:text-amber-100 transition-all text-left capitalize"
            :class="tab === key && 'text-gold transition-all'"
        @click="navigate(key)"
      >
        {{ label }}
      </button>
      <button v-if="isAdmin"
      :class="tab === 'admin' && 'text-gold transition-all'"
      :aria-current="tab === 'admin' ? 'page' : undefined"
      class="nav-link text-md font-serif hover:text-amber-100 transition-all text-left capitalize" @click="navigate('admin')">Admin</button>
      <button
        class="nav-link text-md font-serif hover:text-amber-100 transition-all text-left capitalize"
        :class="tab === 'account' && 'text-gold transition-all'"
        @click="navigate(user ? 'account' : 'login')"
      >
        {{ user ? 'My account' : 'Log in' }}
      </button>
      <button v-if="user" class="nav-link text-md font-serif hover:text-amber-100 transition-all text-left capitalize" @click="logOut()">Log out</button>
    </nav>
  </header>
</template>