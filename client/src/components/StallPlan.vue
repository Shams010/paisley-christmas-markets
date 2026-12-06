<script setup>
import { computed } from 'vue'
import planImg from '@/components/pages/img/stall-map.png'
import { planStalls, boxStyle, isRound, stallNumber } from '@/lib/stalls'

const props = defineProps({
  stalls: { type: Array, default: () => [] },
  selected: { type: Number, default: null },
  admin: { type: Boolean, default: false },
})

const emit = defineEmits(['select'])

const shown = computed(() => planStalls(props.stalls))

function colour(s) {
  if (props.selected === s.stall_id) return 'bg-wine/40 ring-2 ring-wine'
  if (!props.admin) return s.trader ? 'bg-gold/35 hover:bg-gold/60 hover:ring-2 hover:ring-wine/60' : 'hover:bg-wine/15'
  return s.trader ? 'bg-gold/60 hover:ring-2 hover:ring-wine' : 'bg-emerald-500/30 hover:ring-2 hover:ring-pine'
}

function label(s) {
  return `Stall ${stallNumber(s.code)}, ${s.trader ? s.trader.business_name : 'free'}`
}
</script>

<template>
  <div class="relative mx-auto w-full max-w-3xl select-none overflow-hidden rounded-lg border border-line bg-white">
    <img :src="planImg" alt="Plan of the market in County Square with 25 numbered stalls, the stage, toilets, first aid and the Christmas tree" class="block w-full" />
    <button
      v-for="s in shown"
      :key="s.stall_id"
      type="button"
      class="absolute transition-colors"
      :class="[colour(s), isRound(s.code) ? 'rounded-full' : 'rounded-sm']"
      :style="boxStyle(s.code)"
      :aria-label="label(s)"
      :aria-pressed="selected === s.stall_id"
      :title="label(s)"
      @click="emit('select', s)"
    ></button>
  </div>
</template>
