<script setup>
import { go } from '@/lib/site'

const questions = [
  ['Do I need to buy a ticket?', 'No. The market is free to enter and open to everyone. You only pay for what you buy.'],
  [
    'How does the deposit on cups and glasses work?',
    'Hot and cold drinks are served in reusable market mugs with a £2 deposit. Keep the mug as a souvenir, or hand it back at any drinks stall to get your £2 back.',
  ],
  ['Can I bring my dog?', 'Well-behaved dogs on a short lead are welcome. The square gets busy at weekends, so quieter times such as Sunday mornings may suit them better. Assistance dogs are welcome at all times.'],
  ['Do you accept cash?', 'Most traders take cash and card. A few smaller stalls are card only or cash only, so it is worth carrying a little of both.'],
  ['Do you have baby changing facilities?', 'Yes. There is a baby changing area in the toilet block beside the stage.'],
  [
    'Photography and filming',
    'You are welcome to take photos for your own use. The organisers sometimes take photos for the website and social media, and signs at the entrances tell you when this is happening.',
  ],
  ['Lost property', 'Hand in or ask about lost items at the information point beside the stage. Anything not collected by the end of the day is kept by the organisers for two weeks.'],
  ['How do I book a stall?', 'Traders apply online with the Apply for a stall form. The organisers review every application and reply within ten working days.'],
]
</script>

<template>
  <section class="mx-auto max-w-5xl px-4 py-10">
    <h1 class="text-4xl">Frequently asked questions</h1>
    <p class="mt-2 text-muted">Can't find what you need? <button class="font-medium text-pine hover:text-wine hover:underline" @click="go('contact')">Contact us</button>.</p>

    <div class="mt-8 border-t border-line">
      <details v-for="[q, a] in questions" :key="q" class="group border-b border-line">
        <summary class="flex cursor-pointer list-none items-center gap-3 py-3 font-medium text-wine hover:text-wine-dark">
          <span class="text-xs transition-transform group-open:rotate-90">▶</span>
          {{ q }}
        </summary>
        <p class="pb-4 pl-6 text-muted">{{ a }}</p>
      </details>
    </div>
  </section>
</template>
