# Paisley Christmas Markets: proof of concept

A reusable web platform for running a seasonal market, built for UWS COMP10020 Internet Technologies (Coursework 2). Visitors find out what's on, traders apply for a stall online and organisers review applications and allocate stalls, all from one site.

**Live site:** https://paisley-christmas-markets-ten.vercel.app

The market, its traders and everyone in the demo data are fictional. The written specification is submitted separately.

---

## Try it

The live site runs against a real database with demo data already loaded: 16 approved traders, applications in every status, stall allocations and news.

| Account | What to try |
| --- | --- |
| `admin@demo.example` | Organiser: review the queue, approve or reject, allocate stalls by clicking the map, see statistics, answer enquiries |
| `trader0@demo.example` | A trader with no application yet: try the full five-step application form |
| `trader4@demo.example` | Approved, with stalls allocated |
| `trader5@demo.example` to `trader8@demo.example` | Under review, under review, changes requested and rejected (a rejected trader can apply again) |

**Passwords:** the Log in page lists these accounts with their shared password, and choosing one fills in the form. The same details are in the submitted report. That panel exists only so the work can be marked; it would be removed before a real launch.

**Sign-up is switched off in the demo.** The code is complete: a new trader registers and confirms their email before logging in. But the free Supabase email service only delivers to the project team, so a confirmation email to anyone else would never arrive. A live site would plug in its own email provider (for example Brevo or Resend).

**A second market on the same code:** add `?market=clyde-coast-food-festival` to the address, or use the link in the footer. It has its own name, colours, dates, categories and stalls but no traders yet, to show how the platform is reused for another client by changing data, not code.

---

## What it does

**Visitors**
- Home page with dates, opening hours, news, a map with directions and things to do nearby
- What's on: every trader as a photo tile, with category filters, live search and a detail pop-up
- Clickable stall map: pick a day, tap a stall to see who's there
- Food & drink, events and rides, FAQ, accessibility guide, contact form and privacy notice

**Traders**
- Five-step application form with live checks, an error summary, instant file uploads and a preview of their listing
- My account: application status, organiser notes, edit or withdraw, allocated stalls
- Their own data: view, download, correct, change consent or delete the account

**Organisers**
- Application queue with search, filters, documents and decision buttons, where every rejection or change request needs a note
- Stall map tab: see taken and free stalls per day and click a free one to give it to a waiting trader
- Statistics by status, category, day and power needs
- Enquiries (with data protection concerns flagged), announcements, market settings and an audit log of every action

---

## How it is built

| Part | Technology | Folder |
| --- | --- | --- |
| Frontend | Vue 3, Vite, Tailwind CSS 4 | `client/` |
| REST API | Node.js, Express 5, TypeScript, Zod | `server/`, `api/` |
| Database, login, files | Supabase: PostgreSQL, Auth, Storage | `supabase/` |
| Hosting | Vercel in London (`lhr1`): site, API function and nightly job | `vercel.json` |
| Visitor statistics | Umami: cookie-free, respects Do Not Track, with an opt-out link | `client/src/lib/analytics.js` |

The browser loads the Vue site from Vercel's network and calls `/api/*`, which runs the Express app as a serverless function. The API passes each user's own login token to Supabase, so **Row Level Security** in the database decides what anyone can see:

- a trader only reaches their own rows;
- an organiser only sees their own market;
- visitors only get approved traders' public listing fields.

Status changes and same-market rules are enforced by database triggers and constraints, so they hold even if the API is bypassed. A nightly job at 03:00 deletes data once its retention period ends, after saving anonymous totals.

```
api/index.ts            Vercel entry point for /api/*
server/src/             API: routes, middleware, helpers
server/scripts/         create-admin, seed-demo, smoke test
shared/application.ts   Form validation shared by the browser and the API
supabase/migrations/    Tables, rules, access control, storage
supabase/seed.sql       Two markets, their stalls, days and news
supabase/tests/         Database tests (pgTAP)
server/tests/           API tests (Vitest + Supertest)
client/src/             Vue pages, components, helpers and mock data
```

API documentation is served by the app itself at `/api/docs`, with the OpenAPI file at `/api/openapi.json`.

---

## Run it locally

Needs Node.js 22 or newer and a Supabase project, or the Supabase CLI with Docker for a local stack.

```bash
npm install && npm install --prefix client
cp .env.example .env                 # Supabase URL and keys, DEFAULT_MARKET_SLUG, DEMO_PASSWORD
cp client/.env.example client/.env   # the publishable key and API_PROXY=http://localhost:3000
npm run dev                          # terminal 1: API on http://localhost:3000/api
npm run dev --prefix client          # terminal 2: site on http://localhost:5173
```

To work on the interface without a database, set `VITE_USE_MOCKS=true` in `client/.env`. The pages then read from `client/src/mocks/`, which use exactly the API's format.

| Command | What it does |
| --- | --- |
| `npm run seed:demo` | Create the demo accounts and applications (skips any that already exist) |
| `npm run create-admin -- <email> <market>` | Make a user an organiser for a market |
| `npm test` / `npm run test:db` | API tests / database tests (need a local Supabase stack) |
| `npm run typecheck` | TypeScript check |
| `npm run smoke` | Quick end-to-end check against a running site |

GitHub Actions runs the type check, the database tests and the API tests on every push.

---

## Deploying your own copy

You need a **Supabase** project and a **Vercel** account. Both free plans are enough for a demo; a paying client would need the paid plans, because the free ones don't allow commercial use and pause when idle.

1. **Database:** create a Supabase project in London, run `supabase link` then `supabase db push`, and run `supabase/seed.sql` in the SQL editor. In Auth settings, keep email confirmation on and set the site URL. For real sign-ups, add your own SMTP provider.
2. **Organiser:** sign up an account, then run `npm run create-admin -- you@example.com paisley`.
3. **Vercel:** import the repository. `vercel.json` already sets the build, the London region, the `/api` routing and the nightly job.
4. **Environment variables in Vercel:**
   - Server: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `DEFAULT_MARKET_SLUG`, `CRON_SECRET`
   - Browser: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_API_URL=/api`
   - Optional: `VITE_UMAMI_WEBSITE_ID` and `VITE_UMAMI_SCRIPT_URL` (statistics), `VITE_GOOGLE_MAPS_KEY` (otherwise OpenStreetMap is used)
5. Deploy, then optionally run `npm run seed:demo` with `DEMO_PASSWORD` set to load the demo data.

The secret key stays on the server and is only used for account deletion, the nightly retention job and short-lived document links. `.env` files are git-ignored.

---

## Images and credits

- **Photos and the Paisley logo** on the demo site were taken from Google image searches as stand-ins, to show the intended look. They are not licensed for reuse. A live site would use the client's own photography or properly licensed images, and these files would be replaced.
- **Stall map:** drawn by the team for this project.
- **Fonts:** Fraunces and Inter, bundled through Fontsource (SIL Open Font License).
- **Map:** © OpenStreetMap contributors.
- All market names, traders, people and events in the demo data are fictional.
