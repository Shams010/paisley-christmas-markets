<script setup>
import event1 from '@/components/pages/img/event-1.png'
import event2 from '@/components/pages/img/event-2.png'
import event3 from '@/components/pages/img/event-3.png'
import event4 from '@/components/pages/img/event-4.png'
import event5 from '@/components/pages/img/event-5.png'
import event6 from '@/components/pages/img/event-6.png'
import ride1 from '@/components/pages/img/ride-1.png'
import ride2 from '@/components/pages/img/ride-2.png'
import ride3 from '@/components/pages/img/ride-3.png'
import ride4 from '@/components/pages/img/ride-4.png'
import ride5 from '@/components/pages/img/ride-5.png'
import ride6 from '@/components/pages/img/ride-6.png'

const events = [
  {
    title: 'Lighting of the Tree',
    when: 'Saturday 28 November, 5pm',
    text: 'The market opens with a countdown and the big switch-on of the County Square tree, led by a local school choir.',
    img: event1,
  },
  {
    title: 'Choir Saturdays',
    when: 'Every Saturday, 1–4pm',
    text: 'School and community choirs from across Renfrewshire take turns on the stage with carols and festive songs.',
    img: event2,
  },
  {
    title: 'Sunday Sessions',
    when: 'Every Sunday, 1–5pm',
    text: 'Local bands and acoustic acts play short sets between the gift hunting and the hot chocolate.',
    img: event3,
  },
  {
    title: 'Paisley Pattern Workshop',
    when: 'Saturdays, 11am–1pm',
    text: 'A free drop-in craft table where children and grown-ups can print their own Paisley pattern cards.',
    img: event4,
  },
  {
    title: "Santa's Chalet",
    when: 'Every weekend, 11am–4pm',
    text: 'Santa is in his chalet beside the stage. Visits are free, so ask at the information point for a time.',
    img: event5,
  },
  {
    title: 'Quiet Hour',
    when: 'Every Sunday, 11am–12pm',
    text: 'Music off and lights lowered for the first hour on Sundays, for anyone who prefers a calmer visit.',
    img: event6,
  },
]

const rides = [
  {
    title: 'Victorian Carousel',
    when: 'Every market day · £3 a ride',
    text: 'Hand-painted horses and a proper fairground organ. Little ones can ride with a grown-up for free.',
    img: ride1,
  },
  {
    title: 'Big Wheel',
    when: 'Every market day · £5 a ride',
    text: 'Enclosed, heated cabins with views over Paisley Abbey and the town centre, best after dark.',
    img: ride2,
  },
  {
    title: 'Helter Skelter',
    when: 'Every market day · £3 a ride',
    text: 'The classic spiral slide, with mats handed out at the top. Riders must be over 1 metre tall.',
    img: ride3,
  },
  {
    title: 'Spinning Teacups',
    when: 'Every market day · £3 a ride',
    text: 'Gentle spinning teacups for younger children, decorated with Christmas puddings and holly.',
    img: ride4,
  },
  {
    title: 'Christmas Express',
    when: 'Every market day · £2 a ride',
    text: 'A mini train that loops around the County Square tree. Under-3s ride free.',
    img: ride5,
  },
  {
    title: 'Snow Slide',
    when: 'Weekends, 12–5pm · £4 a ride',
    text: 'A twin-lane slide with real snow on the side. Race a friend to the bottom on a rubber ring.',
    img: ride6,
  },
]
</script>

<template>
  <section class="mx-auto max-w-6xl px-4 py-10">
    <h1 class="text-4xl">Events</h1>
    <p class="mt-2 max-w-2xl text-muted">Live music, family activities and a few festive surprises across every market weekend.</p>

    <div class="mt-8 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
      <article v-for="e in events" :key="e.title" class="flex flex-col">
        <img :src="e.img" :alt="e.title" class="aspect-[3/2] w-full object-cover" />
        <div class="flex flex-1 flex-col items-center bg-pine px-6 py-8 text-center text-white">
          <h2 class="text-3xl">{{ e.title }}</h2>
          <p class="mt-4 font-serif text-lg font-semibold">{{ e.when }}</p>
          <p class="mt-4 text-sm text-white/90">{{ e.text }}</p>
        </div>
      </article>
    </div>

    <h2 class="mt-16 text-4xl">Rides</h2>
    <p class="mt-2 max-w-2xl text-muted">Fairground favourites for all ages. Pay at each ride by card or cash.</p>

    <div class="mt-8 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
      <article v-for="r in rides" :key="r.title" class="flex flex-col">
        <img :src="r.img" :alt="r.title" class="aspect-[3/2] w-full object-cover" />
        <div class="flex flex-1 flex-col items-center bg-pine px-6 py-8 text-center text-white">
          <h3 class="text-3xl">{{ r.title }}</h3>
          <p class="mt-4 font-serif text-lg font-semibold">{{ r.when }}</p>
          <p class="mt-4 text-sm text-white/90">{{ r.text }}</p>
        </div>
      </article>
    </div>
  </section>
</template>
