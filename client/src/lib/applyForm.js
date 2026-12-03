import { ref } from 'vue'
import { go } from '@/lib/site'

export const form = ref({})                 // key, answer pair; one per field
export const formErrors = ref({})           // error messages, formatted the same
export const editingId = ref(null)          // edited application ID
export const submittedNotice = ref(false)   // true if successful submission


// This is the example one you made, gonna keep it as a fallback for testing
// function resetForm() {
//   const m = market.value
//   form.value = {
//     business_name: 'Gleniffer Candle Co.',
//     contact_name: 'Aisha Rahman',
//     phone: '07700 900123',
//     postcode: 'PA2 8AB',
//     // Each market has its own categories
//     category: m?.categories.find((c) => !c.requires_food_registration)?.code ?? m?.categories[0]?.code ?? '',
//     description: 'Hand-poured soy candles and wax melts in winter scents, made in Paisley.',
//     stall_type: m?.stall_types[0]?.code ?? '',
//     needs_power: false,
//     power_requirement: 'none',
//     market_days: m?.market_days.slice(0, 2).map((d) => d.date) ?? [],
//     insurance_expiry: m ? `${Number(m.end_date.slice(0, 4)) + 1}-03-31` : '',
//     website_url: '',
//     social_link: '',
//     additional_requirements: '',
//     food_registration: '',
//     uses_lpg: false,
//     gas_safety_certificate: '',
//     logo: '',
//     is_over_18: false,
//     accept_privacy_policy: false,
//     marketing_opt_in: false,
//   }
// }

export function resetForm() {

  form.value = {
    business_name: '',
    contact_name: '',
    phone: '',
    postcode: '',
    website_url: '',
    social_link: '',
    category: '',
    stall_type: '',
    needs_power: false,
    power_requirement: 'none',        // needs to be 'none' whenever needs_power is false
    market_days: [],                  // list of dates
    additional_requirements: '',
    insurance_expiry: '',
    food_registration: '',            // upload path
    uses_lpg: false,
    gas_safety_certificate: '',       // upload path
    description: '',
    logo: '',                         // upload path
    is_over_18: false,
    accept_privacy_policy: false,
    marketing_opt_in: false,          // unticked by default (GDPR)
  }

  formErrors.value = {}
  editingId.value = null
}

// The Apply form edits this application instead of creating a new one.
export function editApplication(a) {
  resetForm()
  for (const key of Object.keys(form.value)) {
    if (a[key] !== undefined && a[key] !== null) form.value[key] = a[key]
  }
  form.value.food_registration = a.food_registration_path ?? ''
  form.value.gas_safety_certificate = a.gas_safety_certificate_path ?? ''
  form.value.logo = a.logo_path ?? ''
  form.value.is_over_18 = true
  form.value.accept_privacy_policy = true
  editingId.value = a.id

  go('apply')
}

// Make sure we start with an empty form upon loading
resetForm()