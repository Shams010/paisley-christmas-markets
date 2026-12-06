<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import router from '@/router'
import { api } from '@/lib/api'
import { analytics } from '@/lib/analytics'
import { market, user, isAdmin, go, run, fmtDay, returnTo } from '@/lib/site'
import { form, formErrors, editingId, submittedNotice, resetForm } from '@/lib/applyForm'


// ----[ Application Check ]----------------------------------------------------------------------------------------------

const existing = ref(null)

async function checkExisting() {
  
  // Only continue if logged in and now editing an application
  if (!user.value || editingId.value) {
    existing.value = null
    return
  }

  // Get applications
  const apps = (await run('GET /applications/me', () => api.getMyApplications())) ?? []
  // .find returns the first application that isn't withdrawn or rejected, or undefined
  existing.value = apps.find((a) => !['withdrawn', 'rejected'].includes(a.status)) ?? null
}

onMounted(checkExisting)    // when the page opens
watch(user, checkExisting)  // and again if someone logs in or out on it

// ----[ Steps ]------------------------------------------------------------------------------------------

const steps = ['Your business', 'Your stall', 'Documents', 'Your listing', 'Review']
const step = ref(1)     // Current step

// Mapping of which step fields belong to
const fieldStep = {
  business_name: 1, contact_name: 1, phone: 1, postcode: 1, website_url: 1, social_link: 1,
  category: 2, stall_type: 2, needs_power: 2, power_requirement: 2, market_days: 2, additional_requirements: 2,
  insurance_expiry: 3, food_registration: 3, uses_lpg: 3, gas_safety_certificate: 3,
  description: 4, logo: 4,
  is_over_18: 5, accept_privacy_policy: 5, marketing_opt_in: 5,
}

const stepErrors = computed(() =>
  Object.entries(formErrors.value ?? {}).filter(([field]) => (fieldStep[field] ?? 5) === step.value),
)

// Moves to given step
function goToStep(n) {
  step.value = n
  window.scrollTo({ top: 0 })
}

// Moves the cursor focus into a field
// Ids are of type "f-{fieldname}"
function focusField(field) {
  document.getElementById(`f-${field}`)?.focus()
}


function goLogin() {
  returnTo.value = 'apply'
  go('login')
}

// Send user to account page (after submitting or cancelling)
function goToAccount() {
    go(router.hasRoute('account') ? 'account' : 'home')
}

// ----[ Error Checking (in steps) ]-------------------------------------------------------------------------------------------------------

function checkStep(n) {
  const f = form.value
  const e = {}
  if (n === 1) {
    if (f.business_name.trim().length < 2) e.business_name = 'Enter your business name.'
    if (f.contact_name.trim().length < 2) e.contact_name = 'Enter a contact name.'
    if (!f.phone.trim()) e.phone = 'Enter a phone number.'
    if (!f.postcode.trim()) e.postcode = 'Enter your postcode.'
    // Only checked if something was typed
    if (f.website_url && !f.website_url.startsWith('https://')) e.website_url = 'The website address must start with https://'
    if (f.social_link && !f.social_link.startsWith('https://')) e.social_link = 'The link must start with https://'
  }
  if (n === 2) {
    if (!f.category) e.category = 'Choose what you sell.'
    if (!f.stall_type) e.stall_type = 'Choose a stall type.'
    if (!f.market_days.length) e.market_days = 'Choose at least one day.'
  }
  if (n === 3) {
    if (!f.insurance_expiry) e.insurance_expiry = 'Enter your insurance expiry date.'
  }
  if (n === 4) {
    const len = f.description.trim().length
    if (len < 20 || len > 500) e.description = 'Write between 20 and 500 characters.'
  }
  if (n === 5) {
    if (!f.is_over_18) e.is_over_18 = 'You must be 18 or over to apply.'
    if (!f.accept_privacy_policy) e.accept_privacy_policy = 'Confirm you have read the privacy notice.'
  }
  return e
}

function validateStep() {
  const found = checkStep(step.value)
  // Keep errors that belong to OTHER steps, replace this step's ones.
  const others = Object.fromEntries(
    Object.entries(formErrors.value ?? {}).filter(([field]) => fieldStep[field] !== step.value),
  )
  formErrors.value = { ...others, ...found }
  return Object.keys(found).length === 0
}

function next() {
    console.log(validateStep())
  if (validateStep()) goToStep(step.value + 1)
}

// ----[ Answer-dependant stuff ]---------------------------------------------------------------------------------

const isFood = computed(
  () => market.value?.categories.find((c) => c.code === form.value.category)?.requires_food_registration ?? false,
)


// Labels
const categoryLabel = computed(
  () => market.value?.categories.find((c) => c.code === form.value.category)?.label ?? 'Not chosen',
)
const stallLabel = computed(
  () => market.value?.stall_types.find((s) => s.code === form.value.stall_type)?.label ?? 'Not chosen',
)
const powerLabels = {
  none: 'No power needed',
  one_socket: 'One socket',
  two_plus_sockets: 'Two or more sockets',
  high_load: 'High load (e.g. cooking equipment)',
}

// Ensure needs_power and power_requirement are in agreement
function setNeedsPower(value) {
  form.value.needs_power = value
  form.value.power_requirement = value ? 'one_socket' : 'none'
}

// ----[ Uploads ]--------------------------------------------------------------------------------------------------

const uploading = ref('')   // Name of currently uploading field

// Takes file via upload
async function upload(field, event) {

  const file = event.target.files?.[0]
  if (!file) return
  
  uploading.value = field
  
  const fn = field === 'logo' ? api.uploadLogo : api.uploadDocument
  const path = await run(`Upload ${field}`, () => fn(file))
  
  uploading.value = ''

  
  const errors = { ...(formErrors.value ?? {}) }
  
  if (path) {
    form.value[field] = path
    delete errors[field]                        // clear any old error for this field
    analytics.track('document-uploaded', { document: field })
  }
  else
  {
    errors[field] = "That file couldn't be uploaded. Check it's the right type and size."
  }
  formErrors.value = errors
}

// ----[ Submitting ]-----------------------------------------------------------------------------

const submitting = ref(false)
const generalError = ref('')

const demoFile = () => new File(['%PDF-1.4\n% Demo placeholder. Not a real document.\n'], 'demo-placeholder.pdf', { type: 'application/pdf' })

async function attachDemoDocuments() {
  if (isFood.value && !form.value.food_registration) {
    form.value.food_registration = (await run('Upload demo food_registration', () => api.uploadDocument(demoFile()))) ?? ''
  }
  if (form.value.uses_lpg && !form.value.gas_safety_certificate) {
    form.value.gas_safety_certificate = (await run('Upload demo gas_safety_certificate', () => api.uploadDocument(demoFile()))) ?? ''
  }
}

// Submits application
async function submit() {
  
  console.log('submit(): started')

  if (!validateStep()) {
    console.log('submit(): stopped by the step checks', formErrors.value)
    return
  } 

  console.log('submit(): sending to the API', form.value)

  submitting.value = true
  generalError.value = ''
  const id = editingId.value
  await attachDemoDocuments()

  // Update existing application or send a new one
  const ok = id
    ? await run(`PATCH /applications/${id}`, () => api.updateApplication(id, form.value), formErrors)
    : await run('POST /applications', () => api.submitApplication(form.value), formErrors)
  
  submitting.value = false
  formErrors.value ??= {}


  if (!id) analytics.track(ok ? 'application-submitted' : 'application-errors', { category: form.value.category })
  
  // If all's ok, reset everything on this page and go to account page
  if (ok) {
    resetForm()
    step.value = 1
    submittedNotice.value = true
    goToAccount()
    return
  }

  // Find all steps with errors; if none, step 5
  const errorSteps = Object.keys(formErrors.value).map((f) => fieldStep[f] ?? 5)
  
  // If there's been any errors encountered, go to the furthest back step & else give a general error
  if (errorSteps.length) goToStep(Math.min(...errorSteps))
  else generalError.value = "Something went wrong and your application wasn't sent."
}

// Cancels process
function cancelEdit() {
    resetForm()
    step.value = 1
    goToAccount()
}

// Formatting class for errors
const inputClass = (field) => ['field', formErrors.value?.[field] && 'border-red-700']
</script>
<template>
  <section
    class="relative h-full sm:h-auto w-full sm:mx-auto bg-cream sm:mt-24 p-8 pb-18 rounded-md"
    :class="user ? 'sm:w-xl' : 'sm:w-md'"
    @input.once="analytics.track('application-started')"
  >
    <h1 class="text-4xl">{{ editingId ? 'Edit your application' : 'Apply for a stall' }}</h1>

    <!-- NOT LOGGED IN -->
    <div v-if="!user" class="card mt-6 text-muted">
      <p>Log in with one of the demo trader accounts to try the application form. New registrations are switched off on this demo site.</p>
      <button class="rounded-lg mt-8 bg-wine w-full p-2 text-white font-bold hover:bg-rose-800 hover:text-rose-100 transition-colors" @click="goLogin">Log in</button>
    </div>
    
    <div v-else-if="isAdmin" class="mt-6 text-muted">
      <p>Organiser accounts can't apply for stalls. Log out and use one of the demo trader accounts to try the application form.</p>
    </div>

    <!-- ALREADY APPLIED -->
    <div v-else-if="existing" class="card mt-6">
    <p>
        You've already applied for this market. Your application is currently
        <!-- replaceAll('_', ' ') turns "under_review" into "under review" -->
        <strong>{{ existing.status.replaceAll('_', ' ') }}</strong>.
    </p>
    <button class="rounded-lg mt-8 bg-wine w-full p-2 text-white font-bold hover:bg-rose-800 hover:text-rose-100 transition-colors" @click="goToAccount">View your application</button>
    </div>

    <!-- APPLICATIONS CLOSED (editing is still allowed) -->
    <div v-else-if="market && !market.applications_open && !editingId" class="card mt-6">
      <p>Applications are closed for this year.</p>
    </div>

    <!-- THE FORM -->
    <template v-else-if="market">
      <p class="mt-2 text-muted">
        It takes about ten minutes. You can make changes until we start reviewing your application.
      </p>

      <div class="max-w-sm sm:max-w-lg mx-auto">
        <ol class="mt-8 flex gap-2 ">
        <li v-for="(name, i) in steps" :key="name" class="flex-1">
          <button
            type="button"
            class="w-full border-t-4 pt-2 text-left text-xs sm:text-sm"
            :class="i + 1 === step ? 'border-wine font-medium text-wine'
                  : i + 1 < step ? 'border-pine text-pine'
                  : 'border-line text-muted cursor-default'"
            :disabled="i + 1 > step"
            :aria-current="i + 1 === step ? 'step' : undefined"
            @click="goToStep(i + 1)"
          >
            <!-- Names hidden on phones to save space; the line below shows the current one -->
            <span class="hidden sm:inline">{{ name }}</span>
          </button>
        </li>
        </ol>
        <p class="mt-2 text-sm text-muted sm:hidden">Step {{ step }} of 5: {{ steps[step - 1] }}</p>
      </div>
      

      <!-- ERROR SUMMARY: -->
      <div v-if="stepErrors.length" role="alert" class="mt-6 rounded-none border-l-4 border-red-700 bg-red-50 p-4">
        <p class="font-medium text-red-800">There's a problem with this page</p>
        <ul class="mt-2 list-disc pl-5 text-sm text-red-800">
          <li v-for="[field, msg] in stepErrors" :key="field">
            <button type="button" class="text-left underline" @click="focusField(field)">{{ msg }}</button>
          </li>
        </ul>
      </div>
      <p v-if="generalError" role="alert" class="mt-6 text-sm text-red-800">{{ generalError }}</p>

      <!-- ============ STEP 1: YOUR BUSINESS ============ -->
      <div v-if="step === 1" class="mt-8 space-y-5">

        <div
          v-for="[key, label, help, type] in [
            ['business_name', 'Business name', 'As you want it to appear in the trader directory.', 'text'],
            ['contact_name', 'Contact name', 'Not shown publicly.', 'text'],
            ['phone', 'Phone number', 'For urgent contact on market days. Not shown publicly.', 'tel'],
            ['postcode', 'Postcode', '', 'text'],
            ['website_url', 'Website (optional)', 'Must start with https://', 'url'],
            ['social_link', 'Social media link (optional)', 'Must start with https://', 'url'],
          ]"
          :key="key"
        >
          <!-- for/id link the label to the input, so clicking the label
               focuses the box and screen readers read them together -->
          <label :for="`f-${key}`" class="block text-sm font-medium">{{ label }}</label>
          <p v-if="help" class="text-xs text-muted">{{ help }}</p>
          <input :id="`f-${key}`" v-model="form[key]" :type="type" :class="inputClass(key)" class="bg-parchment mt-1 w-full py-1 px-1.5 rounded-xl" />
          <p v-if="formErrors?.[key]" class="mt-1 text-xs text-red-700">{{ formErrors[key] }}</p>
        </div>
      </div>

      <!-- ============ STEP 2: YOUR STALL ============ -->
      <div v-if="step === 2" class="mt-8 space-y-6">

        <!-- CATEGORY DROPDOWN -->
        <div>
          <label for="f-category" class="block text-sm font-medium">What do you sell?</label>
          <select id="f-category" required v-model="form.category" :class="inputClass('category')" class="bg-parchment mt-1 w-full py-2 px-3 rounded-xl invalid:text-muted">
            <option value="" disabled>Choose a category</option>
            <option v-for="c in market.categories" :key="c.code" :value="c.code">{{ c.label }}</option>
          </select>
          <p v-if="formErrors?.category" class="mt-1 text-xs text-red-700">{{ formErrors.category }}</p>
        </div>

        <!-- STALL TYPE -->
        <fieldset>
          <legend class="text-sm font-medium">Stall type</legend>
          <div class="mt-2 grid gap-2 sm:grid-cols-3">
            <label
              v-for="(s, i) in market.stall_types"
              :key="s.code"
              class="flex cursor-pointer items-center gap-2 rounded border-2 bg-cream p-3 text-sm transition-all accent-wine"
              :class="form.stall_type === s.code ? 'border-wine' : 'border-line'"
            >
              <!-- The first option gets the id, so the error link can focus it -->
              <input :id="i === 0 ? 'f-stall_type' : undefined" v-model="form.stall_type" type="radio" name="stall_type" :value="s.code" />
              {{ s.label }}
            </label>
          </div>
          <p v-if="formErrors?.stall_type" class="mt-1 text-xs text-red-700">{{ formErrors.stall_type }}</p>
        </fieldset>

        <!-- POWER -->
        <fieldset>
          <legend class="text-sm font-medium">Do you need electricity?</legend>

          <!-- Y/N selector -->
          <div class="mt-2 flex gap-6 text-sm accent-wine">
            <!-- :checked shows the current answer; @change calls setNeedsPower -->
            <label class="flex items-center gap-2 cursor-pointer">
              <input id="f-needs_power" type="radio" name="power" :checked="!form.needs_power" @change="setNeedsPower(false)" class="cursor-pointer" /> No
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input type="radio" name="power" :checked="form.needs_power" @change="setNeedsPower(true)" class="cursor-pointer"/> Yes
            </label>
          </div>

          <!-- If yes, what kind? -->
          <select v-if="form.needs_power" id="f-power_requirement" v-model="form.power_requirement" :class="inputClass('power_requirement')" class="bg-parchment mt-1 w-full py-2 px-3 rounded-xl invalid:text-muted">
            <option value="one_socket">One socket</option>
            <option value="two_plus_sockets">Two or more sockets</option>
            <option value="high_load">High load (e.g. cooking equipment)</option>
          </select>
          <p v-if="formErrors?.power_requirement" class="mt-1 text-xs text-red-700">{{ formErrors.power_requirement }}</p>
        </fieldset>

        <!-- TRADING DAYS -->
        <fieldset>
          <legend class="text-sm font-medium">Which days would you like to trade?</legend>
          <div class="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3 accent-wine">
            <label v-for="(d, i) in market.market_days" :key="d.id" class="flex items-center gap-2">
              <input :id="i === 0 ? 'f-market_days' : undefined" v-model="form.market_days" type="checkbox" :value="d.date" />
              {{ fmtDay(d.date) }}
            </label>
          </div>
          <p v-if="formErrors?.market_days" class="mt-1 text-xs text-red-700">{{ formErrors.market_days }}</p>
        </fieldset>

        <div>
          <label for="f-additional_requirements" class="block text-sm font-medium">Anything else we should know? (optional)</label>
          <p class="text-xs text-muted">Accessibility needs, pitch preferences, and so on. Up to 300 characters.</p>
          <textarea id="f-additional_requirements" v-model="form.additional_requirements" rows="3" maxlength="300" :class="inputClass('additional_requirements')"
          class="bg-parchment mt-1 w-full py-1 px-1.5 rounded-xl" />
          <p v-if="formErrors?.additional_requirements" class="mt-1 text-xs text-red-700">{{ formErrors.additional_requirements }}</p>
        </div>
      </div>

      <!-- ============ STEP 3: DOCUMENTS ============ -->
      <div v-if="step === 3" class="mt-8 space-y-6">
        <div>
          <label for="f-insurance_expiry" class="block text-sm font-medium">Public liability insurance expiry date</label>
          <p class="text-xs text-muted">Your insurance must cover every day you trade.</p>
          <!-- :min stops the date picker offering dates before the market ends -->
          <input id="f-insurance_expiry" v-model="form.insurance_expiry" type="date" :min="market.end_date" :class="inputClass('insurance_expiry')"
          class="bg-parchment mt-1 w-3xs py-1 px-1.5 rounded-xl" />
          <p v-if="formErrors?.insurance_expiry" class="mt-1 text-xs text-red-700">{{ formErrors.insurance_expiry }}</p>
        </div>

        <!-- Only for food categories -->
        <div v-if="isFood" class="space-y-5 border-t border-line pt-6">
          <div>
            <label for="f-food_registration" class="block text-sm font-medium">Food business registration</label>
            <p class="text-xs text-muted">A copy of your registration with your local council. PDF, JPG or PNG, up to 5 MB.</p>
            <p class="mt-1 rounded bg-gold-light/40 px-2 py-1 text-xs text-ink">Optional in this demo. If you skip it, a placeholder file is attached so you can try the rest of the form. On the live site this upload is required.</p>
            <!-- file: classes style the browser's "Choose file" button -->
            <input
              id="f-food_registration"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              class="mt-2 block text-sm cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-pine-pale file:hover:bg-emerald-500 file:hover:text-emerald-100 file:transition-colors file:px-3 file:py-1.5 file:text-white"
              @change="upload('food_registration', $event)"
            />
            <!-- Upload status: in progress, done, or nothing yet -->
            <p v-if="uploading === 'food_registration'" class="mt-1 text-xs text-muted">Uploading…</p>
            <p v-else-if="form.food_registration" class="mt-1 text-xs text-emerald-700">✓ Uploaded</p>
            <p v-if="formErrors?.food_registration" class="mt-1 text-xs text-rose-700">{{ formErrors.food_registration }}</p>
          </div>

          <label class="flex items-center gap-2 text-sm accent-wine">
            <input id="f-uses_lpg" v-model="form.uses_lpg" type="checkbox" /> I use LPG (bottled gas) on my stall
          </label>

          <div v-if="form.uses_lpg">
            <label for="f-gas_safety_certificate" class="block text-sm font-medium">Gas safety certificate</label>
            <p class="text-xs text-muted">PDF, JPG or PNG, up to 5 MB.</p>
            <p class="mt-1 rounded bg-gold-light/40 px-2 py-1 text-xs text-ink">Optional in this demo. If you skip it, a placeholder file is attached so you can try the rest of the form. On the live site this upload is required.</p>
            <input
              id="f-gas_safety_certificate"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              class="mt-2 block text-sm cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-pine-pale file:hover:bg-emerald-500 file:hover:text-emerald-100 file:transition-colors file:px-3 file:py-1.5 file:text-white"
              @change="upload('gas_safety_certificate', $event)"
            />
            <p v-if="uploading === 'gas_safety_certificate'" class="mt-1 text-xs text-muted">Uploading…</p>
            <p v-else-if="form.gas_safety_certificate" class="mt-1 text-xs text-emerald-700">✓ Uploaded</p>
            <p v-if="formErrors?.gas_safety_certificate" class="mt-1 text-xs text-rose-700">{{ formErrors.gas_safety_certificate }}</p>
          </div>
        </div>
      </div>

      <!-- ============ STEP 4: YOUR LISTING ============ -->
      <div v-if="step === 4" class="mt-8 space-y-6">
        <div>
          <label for="f-description" class="block text-sm font-medium">Describe what you sell</label>
          <p class="text-xs text-muted">20–500 characters. If you're approved, this appears in the public trader directory.</p>
          <textarea id="f-description" v-model="form.description" rows="5" maxlength="500" :class="inputClass('description')" class="bg-parchment mt-1 w-full py-1 px-2 rounded-xl max-h-60 text-sm" />
          <!-- Live character counter -->
          <p class="mt-1 text-right text-xs text-muted">{{ form.description.length }} / 500</p>
          <p v-if="formErrors?.description" class="text-xs text-red-700">{{ formErrors.description }}</p>
        </div>

        <div>
          <label for="f-logo" class="block text-sm font-medium">Logo or photo (optional)</label>
          <p class="text-xs text-muted">Shown on your directory card. JPG, PNG or WebP, up to 2 MB.</p>
          <input
            id="f-logo"
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            class="mt-2 block text-sm cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-pine-pale file:hover:bg-emerald-500 file:hover:text-emerald-100 file:transition-colors file:px-3 file:py-1.5 file:text-white"
            @change="upload('logo', $event)"
          />
          <p v-if="uploading === 'logo'" class="mt-1 text-xs text-muted">Uploading…</p>
          <p v-else-if="form.logo" class="mt-1 text-xs text-emerald-700">✓ Uploaded</p>
          <p v-if="formErrors?.logo" class="mt-1 text-xs text-rose-700">{{ formErrors.logo }}</p>
        </div>

        <!-- Listing Preview -->
        <div class="">
          <p class="text-sm font-medium">How your listing will look</p>
          <div class="border-2 p-4 rounded-2xl border-line mt-2 max-w-xs">
            <h3 class="text-xl">{{ form.business_name || 'Your business name' }}</h3>
            <span class="tag text-xs uppercase">{{ categoryLabel }}</span>
            <p class="mt-2 text-sm text-muted">{{ form.description || 'Your description will appear here.' }}</p>
          </div>
        </div>
      </div>

      <!-- ============ STEP 5: REVIEW AND SUBMIT ============ -->
      <div v-if="step === 5" class="mt-8 space-y-6">
        <!-- Summary of each category + links back if needing to edit -->
        <div class="card">
          <div class="flex justify-between text-muted hover:text-pine left-4 top-4 flex items-center gap-1"><h2 class="text-xl">Your business</h2><button class="btn-text" @click="goToStep(1)">Edit</button></div>
          <dl class="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt class="text-muted">Business</dt><dd>{{ form.business_name }}</dd>
            <dt class="text-muted">Contact</dt><dd>{{ form.contact_name }}</dd>
            <dt class="text-muted">Phone</dt><dd>{{ form.phone }}</dd>
            <dt class="text-muted">Postcode</dt><dd>{{ form.postcode }}</dd>
          </dl>
        </div>

        <div class="card">
          <div class="flex justify-between text-muted hover:text-pine left-4 top-4 flex items-center gap-1"><h2 class="text-xl">Your stall</h2><button class="btn-text" @click="goToStep(2)">Edit</button></div>
          <dl class="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt class="text-muted">Category</dt><dd>{{ categoryLabel }}</dd>
            <dt class="text-muted">Stall type</dt><dd>{{ stallLabel }}</dd>
            <dt class="text-muted">Power</dt><dd>{{ powerLabels[form.power_requirement] }}</dd>
            <!-- .map turns each date into "Fri 27 Nov"; .join puts commas between them -->
            <dt class="text-muted">Days</dt><dd>{{ form.market_days.map(fmtDay).join(', ') || 'None chosen' }}</dd>
          </dl>
        </div>

        <div class="card">
          <div class="flex justify-between text-muted hover:text-pine left-4 top-4 flex items-center gap-1"><h2 class="text-xl">Documents and listing</h2><button class="btn-text" @click="goToStep(3)">Edit</button></div>
          <dl class="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt class="text-muted">Insurance until</dt><dd>{{ form.insurance_expiry ? fmtDay(form.insurance_expiry) : 'Not given' }}</dd>
            <template v-if="isFood">
              <dt class="text-muted">Food registration</dt><dd>{{ form.food_registration ? 'Uploaded' : 'Demo placeholder will be attached' }}</dd>
            </template>
            <dt class="text-muted">Logo</dt><dd>{{ form.logo ? 'Uploaded' : 'None' }}</dd>
          </dl>
        </div>

        <!-- Declarations. Marketing is separate and optional (GDPR). -->
        <div class="space-y-3 text-sm accent-wine">
          <label class="flex items-start gap-2">
            <input id="f-is_over_18" v-model="form.is_over_18" type="checkbox" class="mt-1" /> I am 18 or over
          </label>
          <p v-if="formErrors?.is_over_18" class="text-xs text-red-700">{{ formErrors.is_over_18 }}</p>

          <label class="flex items-start gap-2">
            <input id="f-accept_privacy_policy" v-model="form.accept_privacy_policy" type="checkbox" class="mt-1" />
            <span>I have read the <button type="button" class="underline" @click="go('privacy')">privacy notice</button></span>
          </label>
          <p v-if="formErrors?.accept_privacy_policy" class="text-xs text-red-700">{{ formErrors.accept_privacy_policy }}</p>

          <label class="flex items-start gap-2">
            <input id="f-marketing_opt_in" v-model="form.marketing_opt_in" type="checkbox" class="mt-1" />
            <span>{{ market.marketing_wording ?? 'Send me news about future markets' }} (optional)</span>
          </label>
        </div>
      </div>

      <!-- ============ BUTTONS ============ -->
      <div class="mt-10 flex items-center justify-between border-t border-line pt-6">
        <div class="flex gap-4">
          <button v-if="step > 1" class="text-muted hover:text-pine left-4 top-4 flex items-center gap-1" @click="goToStep(step - 1)">
            <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 18l-6-6 6-6" />
            </svg>
            Back
          </button>
          <button v-if="editingId" class="hover:text-rose-500 text-rose-900 left-4 top-4 flex items-center gap-1" @click="cancelEdit">Cancel</button>
        </div>
        <button v-if="step < 5" class="text-muted hover:text-pine left-4 top-4 flex items-center gap-1" @click="next">
            Continue  
          <svg class="h-4 w-4 rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <button v-else class="text-muted hover:text-pine left-4 top-4 flex items-center gap-1" :disabled="submitting" @click="submit">
          {{ submitting ? 'Sending…' : editingId ? 'Save changes' : 'Submit application' }}
        </button>
      </div>

      <p class="mt-6 text-xs text-muted">
        Read how we use your information in our
        <button type="button" class="underline" @click="go('privacy')">privacy notice</button>.
      </p>
    </template>
  </section>
</template>