<script setup>
import { ref, computed, watch } from 'vue'
import { api, ApiError } from '@/lib/api'
import { go, returnTo, previousTab, user } from '@/lib/site'
import router from '@/router'


const mode = ref('login')   // 'login' or 'signup' (which tab is showing)
const email = ref('')
const password = ref('')
const confirm = ref('')     // confirm as in password
const busy = ref(false)     // 'true' when waiting for server
const error = ref('')
const fieldErrors = ref({}) // error per field as json
const signedUp = ref(false)



// Changes button text depending on state
const buttonLabel = computed(() => {
  if (busy.value)
    return mode.value === 'login' ? 'Logging in…' : 'Creating account…'
    return mode.value === 'login' ? 'Log in' : 'Create account'
})

// Go back to previous page
function goBack() {
  returnTo.value = null
  if (window.history.state?.back) router.back()
  else go('home')
}

// Switch tab and clear anything left over from the other one
function switchMode(m) {
  mode.value = m
  error.value = ''
  fieldErrors.value = {}
  signedUp.value = false
}

// Checks entry before submission to server
function checkForm() {

  const errs = {}
  // If not *@*.*, error
  if (!/^\S+@\S+\.\S+$/.test(email.value)) errs.email = 'Enter a valid email address.'

  // If no password, error
  if (!password.value) errs.password = 'Enter your password.'

  // If in signup mode
  if (mode.value === 'signup') {
    if (password.value.length < 8) errs.password = 'Use at least 8 characters.'
    if (confirm.value !== password.value) errs.confirm = "The passwords don't match."
  }

  fieldErrors.value = errs

  // Length is 0 if no errors
  return Object.keys(errs).length === 0
}

// After a successful login, leave the login page.
// This reacts to the login itself (user changing from null to a user),
// so it works even if the signIn call never reports back.
function redirectAfterLogin() {
  busy.value = false                  // un-stick the button
  const target = returnTo.value       // where they came from, if anywhere
  returnTo.value = null
  go(target && router.hasRoute(target) ? target : 'home')
}

// watch(user, …) runs whenever user changes.
// When it changes to a real user while on the Log in tab, redirect.
watch(user, (u) => {
  if (u && mode.value === 'login') redirectAfterLogin()
})

// ----[ Submitting ]----------------------------------------------------
async function submit() {

  error.value = ''
  if (!checkForm()) return       // stop if the quick checks failed

  busy.value = true

  try {
    if (mode.value === 'login') {
      await api.signIn(email.value, password.value)

    //   // If coming from a prev page, return user to it upon signin
    //   if (returnTo.value) {

    //     const target = returnTo.value   // remember it before clearing
    //     returnTo.value = null           // clear it so it isn't reused next time
    //     go(target && router.hasRoute(target) ? target : 'home')
    //   }
    }
    else
    {
      await api.signUp(email.value, password.value)
      signedUp.value = true
      password.value = ''
      confirm.value = ''
    }
  } catch (e) {

    // The API can explain the problem per field (ApiError with fields),
    // or give a general failure such as wrong password or no connection.
    if (e instanceof ApiError && e.fields && Object.keys(e.fields).length) {
      
      // Error explanation per field
      fieldErrors.value = e.fields
    } else if (mode.value === 'login') {
      
      // Or issue-specific
      error.value = "That email and password don't match. Check them and try again."
    } else {

      error.value = e?.message ?? "Your account couldn't be created. Try again."
    }
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <!-- MAIN CARD -->
  <div class="relative mx-auto max-w-md bg-cream mt-32 p-8 pb-18 rounded-md">
    <button class="text-muted hover:text-pine absolute left-4 top-4 flex items-center gap-1"
    @click="goBack()">
        <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 18l-6-6 6-6" />
        </svg>
        Back
    </button>
    <!-- TITLE -->
    <h1 class="text-4xl pt-8">{{ mode === 'login' ? 'Log in' : 'Create an account' }}</h1>
    <p class="mt-2 text-muted">For traders and market organisers.</p>

    <!--  -->
    <div class="mt-6">
      <!-- TABS: two buttons; the active one gets a wine underline.
           role="tablist"/"tab" tell screen readers these are tabs. -->
      <div class="mb-6 flex gap-6 border-b border-line" role="tablist">
        <button
          v-for="[key, label] in [['login', 'Log in'], ['signup', 'Create account']]"
          :key="key"
          role="tab"
          :aria-selected="mode === key"
          class="-mb-px border-b-2 pb-2 text-sm font-medium"
          :class="mode === key ? 'border-wine text-wine' : 'border-transparent text-muted hover:text-ink'"
          @click="switchMode(key)"
        >
          {{ label }}
        </button>
      </div>

      <!-- AFTER SIGN-UP: replaces the form with instructions -->
      <div v-if="signedUp" role="status" class="space-y-3 text-sm">
        <p class="font-medium text-pine">Check your email</p>
        <p>We've sent a link to <strong>{{ email }}</strong>. Click it to confirm your account, then log in here.</p>
        <button class="btn-text" @click="switchMode('login')">Go to log in →</button>
      </div>


      <form v-else class="space-y-4" novalidate @submit.prevent="submit">
        <!-- General error (e.g. wrong password) -->
        <p v-if="error" role="alert" class="rounded-none border-l-4 border-red-700 bg-red-50 p-3 text-sm text-red-800">
          {{ error }}
        </p>

        <div>
          <label for="login-email" class="block text-sm font-medium">Email</label>
          <input
            id="login-email"
            v-model="email"
            type="email"
            autocomplete="email"
            class="bg-parchment mt-1 w-full py-1 px-1.5 rounded-xl"
            :class="fieldErrors.email && 'border-red-700'"
          />
          <p v-if="fieldErrors.email" class="mt-1 text-xs text-red-700">{{ fieldErrors.email }}</p>
        </div>

        <div>
          <label for="login-password" class="block text-sm font-medium">Password</label>
          <input
            id="login-password"
            v-model="password"
            type="password"
            :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
            class="bg-parchment mt-1 w-full py-1 px-1.5 rounded-xl"
            :class="fieldErrors.password && 'border-red-700'"
          />
          <p v-if="fieldErrors.password" class="mt-1 text-xs text-red-700">{{ fieldErrors.password }}</p>
        </div>

        <!-- Confirm password: sign-up only -->
        <div v-if="mode === 'signup'">
          <label for="login-confirm" class="block text-sm font-medium">Confirm password</label>
          <input
            id="login-confirm"
            v-model="confirm"
            type="password"
            autocomplete="new-password"
            class="bg-parchment mt-1 w-full py-1 px-1.5 rounded-xl"
            :class="fieldErrors.confirm && 'border-red-700'"
          />
          <p v-if="fieldErrors.confirm" class="mt-1 text-xs text-red-700">{{ fieldErrors.confirm }}</p>
        </div>

        <!-- type="submit" makes this the button that submits the form -->
        <button type="submit" class="rounded-lg mt-8 bg-wine w-full p-2 text-white font-bold hover:bg-rose-800 hover:text-rose-100 transition-colors" :disabled="busy">{{ buttonLabel }}</button>
      </form>
    </div>

    <!-- Short reassurance under the card -->
    <p class="mt-4 text-center text-xs text-muted">
      Your account lets you apply for a stall, track your application and manage your data.
    </p>
  </div>
</template>