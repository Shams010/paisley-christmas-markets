<script setup>
import router from '@/router'
import { analytics } from '@/lib/analytics'
import { market, statsOff, toggleStats } from '@/lib/site'

// Opens contact form with "Data protection concern" by default
function contactAboutData() {
  if (router.hasRoute('contact')) {
    router.push({ name: 'contact', query: { type: 'data_protection' } })
  }
}
</script>
<template>
  <!-- "Reading" layout: narrow column, comfortable line spacing.
       Only shown once the market data (with the retention periods) has loaded. -->
  <article v-if="market" class="mx-auto max-w-3xl space-y-4 px-4 py-10 leading-relaxed">
    <h1 class="text-4xl">Privacy notice</h1>
    <p class="text-sm text-muted">Version {{ market.privacy_policy_version }}</p>

    <!-- WHO IS RESPONSIBLE -->
    <p>
      {{ market.name }} is responsible for the personal data collected on this site. Questions or concerns go to
      <a :href="`mailto:${market.contact_email}`" class="text-pine underline">{{ market.contact_email }}</a>
      or the
      <button type="button" class="text-pine underline" @click="contactAboutData">contact form</button>
      (choose "Data protection concern"). You can also complain to the Information Commissioner's Office
      (<a href="https://ico.org.uk" target="_blank" rel="noopener" class="text-pine underline">ico.org.uk</a>).
    </p>

    <!-- WHAT AND WHY -->
    <h2 class="pt-6 text-2xl">What we collect and why</h2>
    <ul class="list-disc space-y-1 pl-5">
      <li>Account email and password, to let you log in (contract).</li>
      <li>Application details: business and contact name, phone, postcode and stall needs, to assess and run your stall (contract).</li>
      <li>Food registration and gas safety certificates, because the organiser must check them (legal obligation).</li>
      <li>Marketing emails, only if you ticked the box (consent, which you can withdraw in My account).</li>
      <li>Contact form messages, to reply to you (legitimate interests).</li>
    </ul>

    <!-- HOW LONG -->
    <h2 class="pt-6 text-2xl">How long we keep it</h2>
    <ul class="list-disc space-y-1 pl-5">
      <li>Unsuccessful or withdrawn applications: {{ market.retention_unsuccessful_months }} months after the market closes.</li>
      <li>Contact messages: {{ market.retention_enquiry_months }} months.</li>
      <li>Records of administrator actions: {{ market.retention_audit_months }} months.</li>
    </ul>

    <!-- WHO SEES IT -->
    <h2 class="pt-6 text-2xl">What is public</h2>
    <p>
      Approved traders' business name, category, description, website, social link, logo and stall appear in the public
      trader directory. Contact name, phone, email, postcode and documents are never shown publicly.
    </p>

    <!-- WHERE IT IS STORED -->
    <h2 class="pt-6 text-2xl">Where it is stored</h2>
    <p>
      Data is stored in the United Kingdom (London) by Supabase, and the site is served from London by Vercel, who act as
      processors. Deleted records can remain in their backups until those backups expire.
    </p>

    <!-- RIGHTS -->
    <h2 class="pt-6 text-2xl">Your rights</h2>
    <p>
      In My account you can download a copy of your data, correct your details, withdraw marketing consent and delete your
      account. For anything else, use the contact form.
    </p>

    <!-- STATISTICS, with the on/off switch when statistics are set up -->
    <h2 class="pt-6 text-2xl">Visitor statistics</h2>
    <p>
      The site counts visits with Umami, which sets no cookies and does not store IP addresses or anything that identifies you.
      It is used only to see which pages are used and how many people finish the application form.
    </p>
    <template v-if="analytics.configured">
      <div class="card flex flex-wrap items-center justify-between gap-4">
        <p>Statistics are currently <strong>{{ statsOff ? 'off' : 'on' }}</strong> in this browser.</p>
        <button class="rounded-lg mt-2 bg-wine w-full p-2 text-white font-bold hover:bg-rose-800 hover:text-rose-100 transition-colors max-w-3xs" @click="toggleStats">{{ statsOff ? 'Turn statistics on' : 'Turn statistics off' }}</button>
      </div>
    </template>
    <p v-else class="text-muted">Statistics are not switched on for this copy of the site.</p>
  </article>
</template>