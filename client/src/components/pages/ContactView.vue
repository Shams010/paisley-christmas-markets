<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/lib/api'
import { user, run } from '@/lib/site'


const route = useRoute()

const types = [
  ['general', 'General enquiry'],
  ['feedback', 'Feedback'],
  ['data_protection', 'Data protection concern'],
]

const enquiry = ref({ type: 'general', name: '', email: '', message: '' })
const errors = ref({})       // per-field messages
const sending = ref(false)   // true while waiting for the API
const sent = ref(false)      // true after a successful send


onMounted(() => {

  const t = route.query.type

  // If the link that brings user to this page is one of the three types, pre-select
  if (types.some(([value]) => value === t)) enquiry.value.type = t

  // If logged in, fill in with their email
  if (user.value?.email) enquiry.value.email = user.value.email
})

// Performs a quick check before sending
function check() {
  const e = {}
  if (enquiry.value.message.trim().length < 10) e.message = 'Write a message of at least 10 characters.'
  // Email is optional, but if given it should look like one
  if (enquiry.value.email && !/^\S+@\S+\.\S+$/.test(enquiry.value.email)) e.email = 'Enter a valid email address, or leave it empty.'
  errors.value = e
  return Object.keys(e).length === 0
}

// Sends enquiry via API
async function send() {
  if (!check()) return
  sending.value = true
  const ok = await run('POST /enquiries', () => api.sendEnquiry(enquiry.value), errors)
  sending.value = false

  // Even if API sent nothing, make sure it's an object
  errors.value ??= {}
  if (ok) {
    sent.value = true
    enquiry.value.message = ''
  }
}
</script>
<template>
  <!-- FORM CARD -->
  <section class="sm:w-xl h-full sm:h-auto w-full sm:mx-auto bg-cream sm:mt-24 p-8 pb-18 rounded-md accent-wine"
  >
    <h1 class="text-4xl">Contact us</h1>
    <p class="mt-2 text-muted">
      Questions, feedback or a data protection concern. We'll reply by email if you leave an address.
    </p>

    <!-- Confirmation -->
    <div v-if="sent" role="status" class="card mt-6">
      <p class="font-medium text-pine">Message sent</p>
      <p class="mt-1 text-sm">Thanks for getting in touch.<span v-if="enquiry.email"> We'll reply to {{ enquiry.email }}.</span></p>
      <button class="btn-text text-sm text-muted hover:text-pine-pale transition-colors underline mt-4 p-0" @click="sent = false">Send another message</button>
    </div>

    <!-- Form itself -->
    <form v-else class="card mt-6 space-y-5" novalidate @submit.prevent="send">

      <fieldset>
        <legend class="text-sm font-medium">What's it about?</legend>
        <div class="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <label v-for="[value, label] in types" :key="value" class="flex items-center gap-2">
            <input v-model="enquiry.type" type="radio" name="type" :value="value" /> {{ label }}
          </label>
        </div>
        <!-- Extra reassurance for data protection concerns -->
        <p v-if="enquiry.type === 'data_protection'" class="mt-2 text-xs text-muted">
          We'll acknowledge your concern and respond within one month, as data protection law requires.
        </p>
      </fieldset>

      <div>
        <label for="c-name" class="block text-sm font-medium">Name (optional)</label>
        <input id="c-name" v-model="enquiry.name" autocomplete="name" class="bg-parchment mt-1 w-full py-1 px-1.5 rounded-xl" />
      </div>

      <div>
        <label for="c-email" class="block text-sm font-medium">Email (optional)</label>
        <p class="text-xs text-muted">Only needed if you'd like a reply.</p>
        <input id="c-email" v-model="enquiry.email" type="email" autocomplete="email" class="bg-parchment mt-1 w-full py-1 px-1.5 rounded-xl" :class="errors.email && 'border-red-700'" />
        <p v-if="errors.email" class="mt-1 text-xs text-red-700">{{ errors.email }}</p>
      </div>

      <div>
        <label for="c-message" class="block text-sm font-medium">Message</label>
        <textarea id="c-message" v-model="enquiry.message" rows="6" class="bg-parchment mt-1 w-full py-1 px-1.5 rounded-xl max-h-40 min-h-10" :class="errors.message && 'border-red-700'" />
        <p v-if="errors.message" class="mt-1 text-xs text-red-700">{{ errors.message }}</p>
      </div>

      <button type="submit" class="rounded-lg mt-8 bg-wine w-full p-2 text-white font-bold hover:bg-rose-800 hover:text-rose-100 transition-colors" :disabled="sending">{{ sending ? 'Sending…' : 'Send message' }}</button>
    </form>
  </section>
</template>