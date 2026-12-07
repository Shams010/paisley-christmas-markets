<script setup>
import food1 from '@/components/pages/img/food-1.png'
import food2 from '@/components/pages/img/food-2.png'
import food3 from '@/components/pages/img/food-3.png'
import food4 from '@/components/pages/img/food-4.png'
import food5 from '@/components/pages/img/food-5.png'
import food6 from '@/components/pages/img/food-6.png'

const items = [
  ['Mulled wine and cider', food1],
  ['Scotch pies', food2],
  ['Tablet and fudge', food3],
  ['Hot chocolate', food4],
  ['Bratwurst and hot dogs', food5],
  ['Mince pies and stollen', food6],
]
</script>

<template>
  <section class="mx-auto max-w-6xl px-4 py-10">
    <h1 class="text-4xl">Food and drink</h1>
    <p class="mt-2 max-w-2xl text-muted">From warming drinks to Scottish favourites, there is plenty to eat as you browse. Food vans line County Place and there are more stalls around the square.</p>

    <div class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div v-for="[name, img] in items" :key="name" class="relative aspect-square overflow-hidden border border-line">
        <img :src="img" :alt="name" class="h-full w-full object-cover" />
        <div class="pointer-events-none absolute inset-0 flex flex-col justify-end">
          <div class="h-32 bg-gradient-to-t from-black/80 to-transparent"></div>
          <span class="shrink-0 bg-black/80 px-3 py-2 text-center text-white font-serif text-lg">{{ name }}</span>
        </div>
      </div>
    </div>
  </section>
</template>
