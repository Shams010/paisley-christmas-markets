<script setup>
import { go } from '@/lib/site'
</script>

<template>
  <section class="mx-auto max-w-3xl px-4 py-10">
    <h1 class="text-4xl">Accessibility guide</h1>
    <p class="mt-2 text-muted">We want everyone to enjoy the market. This guide explains what to expect so you can plan your visit.</p>

    <div class="mt-8 space-y-8">
      <div>
        <h2 class="text-2xl">Getting around</h2>
        <p class="mt-2">County Square is flat and pedestrianised, with step-free routes between all the stalls. The walkways between chalets are kept wide enough for wheelchairs and pushchairs, and stallholders are asked to keep them clear.</p>
      </div>

      <div>
        <h2 class="text-2xl">Toilets</h2>
        <p class="mt-2">An accessible toilet is beside the stage, marked WC on the <button class="text-sm font-medium text-pine hover:text-wine hover:underline px-0 underline" @click="go('map')">stall map</button>. It is open whenever the market is open.</p>
      </div>

      <div>
        <h2 class="text-2xl">Quiet Hour</h2>
        <p class="mt-2">Every Sunday from 11am to 12pm the music is switched off and the lights are lowered. This hour is for anyone who finds busy, noisy places hard, including autistic visitors and people with sensory needs.</p>
      </div>

      <div>
        <h2 class="text-2xl">Seating and rest</h2>
        <p class="mt-2">There is seating near the stage and around the Christmas tree. Ask any steward if you need somewhere to sit down.</p>
      </div>

      <div>
        <h2 class="text-2xl">Assistance dogs</h2>
        <p class="mt-2">Assistance dogs are welcome everywhere at the market. Water bowls are available at the first aid point.</p>
      </div>

      <div>
        <h2 class="text-2xl">Getting here</h2>
        <p class="mt-2">Paisley Gilmour Street station is next to the market and has step-free access to the street. Blue Badge holders can use the accessible spaces in nearby town centre car parks.</p>
      </div>

      <div>
        <h2 class="text-2xl">Help on the day</h2>
        <p class="mt-2">Stewards in high-visibility jackets can help with directions or anything else. The first aid point is beside the stage.</p>
      </div>

      <div class="rounded-lg border border-line bg-cream p-6">
        <h2 class="text-xl">Questions before you visit?</h2>
        <p class="mt-2 text-sm text-muted">If there is anything we can do to make your visit easier, let us know.</p>
        <button class="inline-block rounded bg-wine px-4 py-2 text-sm font-medium text-white hover:bg-wine-dark mt-4" @click="go('contact')">Contact us</button>
      </div>
    </div>
  </section>
</template>
