<script setup>
import { stallNumber } from '@/lib/stalls'
import { ref, onMounted, watch } from 'vue'
import { api } from '@/lib/api'
import { user, isAdmin, go, run, fmtDay, returnTo, signOut } from '@/lib/site'
import { editApplication, submittedNotice } from '@/lib/applyForm'
import { statusInfo } from '@/lib/status'

// ----[ Data ]------------------------------------------------------------------

const myApps = ref([])                                  // Apps as in applications
const myData = ref(null)
const profile = ref({ contact_name: '', phone: '' })    // editable contact details
const profileErrors = ref({})
const message = ref('')


// Loads all needed data
async function load() {

  if (!user.value) return

  myApps.value = (await run('GET /applications/me', () => api.getMyApplications())) ?? []
  myData.value = (await run('GET /me/data', () => api.getMyData())) ?? null

  // Pre-fill the details form with what's stored
  if (myData.value?.profile) {
    profile.value = {
      contact_name: myData.value.profile.contact_name ?? '',
      phone: myData.value.profile.phone ?? '',
    }
  }
}

function requireLogin() {
  if (!user.value) {
    returnTo.value = 'account'
    go('login')
  }
}

onMounted(() => {
  requireLogin()
  load()
})

// If login state changes while on the account page, reload & log out
watch(user, (u) => (u ? load() : requireLogin()))

// ----[ Misc ]-------------------------------------------------------------------

// Shows a short confirmation
function flash(text) {
  message.value = text
  setTimeout(() => (message.value = ''), 3000)
}

// Withdraws application
async function withdraw(id) {
  if (!confirm('Withdraw your application? You can apply again while applications are open.')) return
  if (await run('POST /applications/:id/withdrawal', () => api.withdrawApplication(id))) {
    flash('Application withdrawn')
    await load()   // refresh so the new status shows
  }
}

// Saves profile
async function saveProfile() {
  if (await run('PATCH /me', () => api.updateProfile(profile.value), profileErrors)) flash('Details saved')
}

// Sets marketing preferences
async function setMarketing(granted) {
  if (await run('PUT /me/consents/marketing', () => api.setMarketingConsent(granted))) {
    flash(granted ? "You'll get market news by email" : "You won't get market news any more")
  }
}

// Asks, deletes then logs out account
async function deleteAccount() {
  if (!confirm('Permanently delete your account, applications and files? This cannot be undone.')) return
  if (await run('DELETE /me', () => api.deleteAccount())) await signOut()
}
</script>
<template>
  <section v-if="user" class="relative h-full sm:h-auto w-full sm:mx-auto bg-cream sm:mt-24 p-8 pb-18 rounded-md"
    :class="user ? 'sm:w-xl lg:w-2xl' : 'sm:w-md'">

    <!-- TITLE ROW -->
    <div class="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div>
        <h1 class="text-4xl">My account</h1>
        <p class="mt-2 text-muted">Logged in as {{ user.email }}</p>
      </div>
      <button class="text-muted hover:text-pine left-4 top-4 flex items-center gap-1" @click="signOut">Log out  
          <svg class="h-4 w-4 rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 18l-6-6 6-6" />
          </svg></button>
    </div>

    <!--  -->
    <!-- CONFIRMATION -->
    <div v-if="submittedNotice || message" class="rounded-none border-l-4 border-pine bg-parchment p-3 text-sm mb-6 flex flex-col gap-2">
        <p v-if="submittedNotice" role="status">
        Application received. We'll email you when there's an update, and you can check its progress here.
        </p>
        <p v-if="message" role="status" class="">{{ message }}</p>
    </div>
    

    <!-- APPLICATION -->
    <div v-if="isAdmin" class="mb-4 text-muted">
      <h2 class="text-2xl text-ink">Organiser account</h2>
      <p class="mt-2">This account manages the market. Stall applications are made from trader accounts.</p>
      <button class="mt-2 text-sm font-medium text-pine hover:text-wine hover:underline" @click="go('admin')">Go to the admin dashboard →</button>
    </div>
    <div v-else class="mb-4">
      <h2 class="text-2xl">Your application</h2>

      <!-- No applications yet -->
      <div v-if="!myApps.length" class="card mt-4 text-muted">
        <p>You haven't applied for a stall yet.</p>
        <button class="p-2 mt-2 w-full md:max-w-40 text-center bg-pine-pale rounded-lg text-ink font-serif hover:bg-emerald-500 hover:text-pine transition-colors" @click="go('apply')">Apply for a stall</button>
      </div>

      <!-- Application -->
      <article v-for="a in myApps" :key="a.id" class="card mt-2 border-2 border-line p-4 rounded-xl">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <h3 class="text-xl">{{ a.business_name }}</h3>
          <!-- Status tag, coloured by status -->
          <span class="my-auto tag px-2 text-sm rounded-4xl uppercase font-serif" :class="statusInfo[a.status]?.cls">{{ statusInfo[a.status]?.label ?? a.status }}</span>
        </div>
        <p class="mt-2 text-sm text-muted">{{ statusInfo[a.status]?.text }}</p>

        <!-- Organisers' note: why it was rejected, or what to change -->
        <p v-if="a.admin_note" class="mt-3 rounded-none border-l-4 border-gold bg-parchment p-3 text-sm">
          <strong>Note from the organisers:</strong> {{ a.admin_note }}
        </p>

        <!-- Stall allocations -->
        <div v-if="a.allocations?.length" class="mt-3">
          <p class="text-sm font-medium">Your stalls</p>
          <ul class="mt-1 space-y-1 text-sm">
            <li v-for="(s, i) in a.allocations" :key="i">{{ fmtDay(s.date) }}: stall {{ stallNumber(s.stall) }}</li>
          </ul>
        </div>

        <!-- Buttons -->
        <div class="mt-4 flex flex-wrap gap-4 empty:hidden">
          <button v-if="['submitted', 'changes_requested'].includes(a.status)" class="text-muted hover:text-pine left-4 top-4 flex items-center gap-1" @click="editApplication(a)">
            Edit application
          </button>
          <button v-if="['submitted', 'under_review', 'changes_requested'].includes(a.status)" class="text-muted hover:text-pine left-4 top-4 flex items-center gap-1" @click="withdraw(a.id)">
            Withdraw
          </button>
          <button v-if="['withdrawn', 'rejected'].includes(a.status) && !myApps.some((x) => !['withdrawn', 'rejected'].includes(x.status))" class="text-muted hover:text-pine left-4 top-4 flex items-center gap-1" @click="go('apply')">Apply again</button>
        </div>
      </article>
    </div>

    <!-- ============ DETAILS ============ -->
    <div class="mb-4">
      <h2 class="text-2xl">Your details</h2>
      <div class="card grid gap-4 sm:grid-cols-2">
        <div>
          <label for="p-name" class="block text-sm font-medium">Contact name</label>
          <input id="p-name" v-model="profile.contact_name" class="bg-parchment mt-1 w-full py-1 px-1.5 rounded-xl" :class="profileErrors?.contact_name && 'border-red-700'" />
          <p v-if="profileErrors?.contact_name" class="mt-1 text-xs text-rose-700">{{ profileErrors.contact_name }}</p>
        </div>
        <div>
          <label for="p-phone" class="block text-sm font-medium">Phone</label>
          <input id="p-phone" v-model="profile.phone" type="tel" class="bg-parchment mt-1 w-full py-1 px-1.5 rounded-xl" :class="profileErrors?.phone && 'border-red-700'" />
          <p v-if="profileErrors?.phone" class="mt-1 text-xs text-rose-700">{{ profileErrors.phone }}</p>
        </div>
        <div class="sm:col-span-2">
          <button class="text-muted hover:text-pine left-4 top-4 flex items-center gap-1" @click="saveProfile">Save details</button>
        </div>
      </div>
    </div>

    <!-- ============ YOUR DATA (GDPR) ============ -->
    <div>
      <h2 class="text-2xl">Your data</h2>
      <div class="card space-y-5 text-sm">
        <p class="text-muted">You can download a copy of everything we hold about you, or delete your account entirely.</p>

        <div class="flex flex-wrap items-center gap-4">
          <span>Market news emails:</span>
          <button class="text-muted hover:text-pine left-4 top-4 flex items-center gap-1" @click="setMarketing(true)">Turn on</button>
          <button class="text-muted hover:text-pine left-4 top-4 flex items-center gap-1" @click="setMarketing(false)">Turn off</button>
        </div>

        <details>
          <summary class="cursor-pointer font-medium">See everything we hold about you</summary>
          <pre class="mt-1 max-h-80 overflow-auto rounded bg-ink p-3 text-xs text-cream">{{ JSON.stringify(myData, null, 2) }}</pre>
        </details>

        <div class="flex flex-wrap gap-4 border-t border-line pt-4">
          <button class="text-muted hover:text-pine left-4 top-4 flex items-center gap-1" @click="api.downloadMyData()">Download my data</button>
          <button class="btn-text text-rose-900 hover:text-rose-600 transition-colors" @click="deleteAccount">Delete my account</button>
        </div>
      </div>
    </div>
  </section>
</template>