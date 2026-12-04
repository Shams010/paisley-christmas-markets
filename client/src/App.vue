<script setup>
import { tab, market, announcements, user, isAdmin, log, go, run, loadPublic, initSite } from '@/lib/site'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api, ApiError, MARKET } from '@/lib/api'
import { analytics } from '@/lib/analytics'

import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'


const route = useRoute()
const bare = computed(() => route.meta.bare === true)

onMounted(initSite);

</script>

<template>
  <div class="flex flex-col min-h-screen">
    <SiteHeader v-if="!bare" />
    <main class="flex-1 mb-12">
      <RouterView />
    </main>
    <SiteFooter v-if="!bare" />
  </div>
</template>
