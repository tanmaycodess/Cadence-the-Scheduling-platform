# Cadence

> Meetings that schedule themselves. A Calendly alternative with a real scheduling engine underneath — fair team round-robin, smart "best time" suggestions, and timezone logic that never lies.

Built with Next.js 15, Node.js, TypeScript, Postgres, and Redis. The differentiator isn't the booking page — it's the algorithms that power team scheduling at scale.

---

## Table of Contents

- [What It Does](#what-it-does)
- [Why It's Different](#why-its-different)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [DSA Modules](#dsa-modules)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Frontend TODO](#frontend-todo)
- [Backend TODO](#backend-todo)
- [Roadmap](#roadmap)
- [Gotchas](#gotchas)

---

## What It Does

Cadence lets hosts share a booking link. Invitees pick a time. Meetings land on real calendars. No double-booking, no email ping-pong. For solo users it's a clean Calendly. For teams it becomes a scheduling optimization engine with weighted round-robin, collective-event matching, and "most-available hour" queries across the team.

**Three user roles:**
- **Host** — connects their calendar, sets availability, creates event types, shares link.
- **Invitee** — opens the link, picks a slot, gets a calendar invite. No signup.
- **Admin** — configures team rotation, weights, integrations, views analytics.

---

## Why It's Different

Calendly rotates robotically. Cadence solves the **assignment problem** on every incoming booking using cost functions that weigh workload, seniority, timezone match, and recent load. Collective-event slot-finding uses bitmap AND + segment-tree range queries instead of N serial calendar scans. Availability queries stay under 200ms on the hot path because everything sits in augmented interval trees cached in Redis.

---

## Architecture

```
┌─────────────────────┐     ┌──────────────────────┐
│  Next.js App        │────▶│  Postgres            │
│  (Vercel)           │     │  (source of truth)   │
│  - Dashboard UI     │     └──────────────────────┘
│  - Public booking   │
│  - Auth routes      │     ┌──────────────────────┐
│  - API routes       │────▶│  Redis               │
└─────────┬───────────┘     │  (hot availability)  │
          │                 └──────────────────────┘
          │ HTTP/gRPC
          ▼
┌─────────────────────┐     ┌──────────────────────┐
│  Scheduler Service  │────▶│  BullMQ Workers      │
│  (Node, Railway)    │     │  - Calendar sync     │
│  - Interval trees   │     │  - Emails / SMS      │
│  - Segment trees    │     │  - Webhook renewal   │
│  - Hungarian matcher│     │  - Outgoing webhooks │
└─────────────────────┘     └──────────────────────┘
          │
          ▼
┌──────────────────────────────────────────────────┐
│  External:                                       │
│  Google Calendar · Microsoft Graph · Zoom ·      │
│  Google Meet · Slack · Stripe · Resend · Twilio  │
└──────────────────────────────────────────────────┘
```

---

## Tech Stack

**Frontend**
- Next.js 15 (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- TanStack Query for server state, Zustand for local state
- date-fns-tz for timezone math
- Framer Motion for micro-interactions

**Backend**
- Node.js + Fastify (scheduler service) or Next.js route handlers (edge stuff)
- Prisma + PostgreSQL (Neon/Supabase)
- Redis (Upstash) for cache + BullMQ queues
- NextAuth (or Clerk) with Google + Microsoft OAuth
- Resend for email, Twilio for SMS, Stripe for billing

**Infra**
- Vercel for Next.js
- Railway/Fly for the scheduler Node service
- GitHub Actions for CI, Vitest + Playwright for tests

---

## DSA Modules

| Module | Where it lives | Why |   
|---|---|---|
| Augmented interval tree | `packages/scheduler/src/trees/interval-tree.ts` | O(log n + k) free/busy overlap checks per user |
| Segment tree (range max / sum) | `packages/scheduler/src/trees/segment-tree.ts` | "Best slot" queries across a team, weighted availability |
| Hungarian algorithm | `packages/scheduler/src/matching/hungarian.ts` | Optimal round-robin assignment across batched bookings |
| Skip list of intervals | `packages/scheduler/src/trees/skip-list.ts` | Fast inserts/deletes when calendar webhooks fire |
| Bitmap availability | `packages/scheduler/src/bitmap/availability.ts` | AND across team members for collective events |
| Consistent hashing | `packages/scheduler/src/sharding/consistent-hash.ts` | Pin a user's interval tree to one scheduler node |

Each module ships with unit tests hitting >95% coverage. They're pure functions — no DB access. The scheduler service wires them together.

---

## Project Structure

```
cadence/
├── apps/
│   ├── web/                     # Next.js app (dashboard + booking pages)
│   │   ├── app/
│   │   │   ├── (marketing)/     # Landing, pricing, docs
│   │   │   ├── (auth)/          # Sign in, sign up, callbacks
│   │   │   ├── (app)/           # /app/* authenticated dashboard
│   │   │   ├── [username]/      # Public booking pages
│   │   │   └── api/             # Next route handlers
│   │   ├── components/
│   │   └── lib/
│   └── scheduler/               # Node service for heavy DSA
│       ├── src/
│       │   ├── trees/
│       │   ├── matching/
│       │   ├── bitmap/
│       │   ├── routes/
│       │   └── index.ts
│       └── tests/
├── packages/
│   ├── db/                      # Prisma schema + client
│   ├── shared/                  # Shared types, zod schemas
│   └── integrations/            # Google, MS Graph, Zoom, Slack wrappers
├── workers/                     # BullMQ job processors
└── docker-compose.yml
```

Monorepo managed with pnpm + Turborepo.

---

## Getting Started

```bash
# clone
git clone https://github.com/you/cadence && cd cadence

# install
pnpm install

# start postgres + redis locally
docker compose up -d

# run migrations
pnpm db:migrate

# seed dev data
pnpm db:seed

# run everything
pnpm dev
```

Runs the Next app on `:3000`, scheduler on `:4000`, workers attached to Redis.

---

## Environment Variables

```bash
# Database
DATABASE_URL=postgresql://...
REDIS_URL=redis://...

# Auth
NEXTAUTH_SECRET=
NEXTAUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
MICROSOFT_CLIENT_ID=
MICROSOFT_CLIENT_SECRET=

# Integrations
ZOOM_CLIENT_ID=
ZOOM_CLIENT_SECRET=
RESEND_API_KEY=
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
SLACK_CLIENT_ID=
SLACK_CLIENT_SECRET=

# Billing
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

# Scheduler service
SCHEDULER_URL=http://localhost:4000
SCHEDULER_SHARED_SECRET=
```

---

## Frontend TODO

### Foundation
- [1] Initialize Next.js 15 with App Router + TypeScript strict mode
- [1] Configure Tailwind 
- [0] Set up dark mode with `next-themes`
- [ ] Build layout primitives: `AppShell`, `Sidebar`, `TopBar`, `EmptyState`, `Skeleton`
- [1] Wire up TanStack Query provider + Zustand stores (pending)
- [1] Add `lucide-react` icons and font setup (Inter + JetBrains Mono)
- [1] Set up Playwright + Vitest + Storybook

### Marketing Site
- [ ] Landing page hero with animated booking-page mockup
- [ ] Feature grid (6 features with icons + copy)
- [ ] Pricing page with plan toggle (monthly/annual)
- [ ] Customer logos placeholder strip
- [ ] FAQ accordion
- [ ] Footer with sitemap + socials
- [ ] Legal pages: privacy, terms, DPA

### Auth Flow
- [ ] Sign-up page (email/password + Google + Microsoft)
- [ ] Sign-in page with magic link fallback
- [ ] OAuth callback handlers (Google, Microsoft)
- [ ] Email verification flow
- [ ] Password reset flow
- [ ] Workspace creation after first sign-up
- [ ] Invite-accept flow for team members

### Dashboard Shell
- [ ] Left sidebar navigation (collapsible, persisted)
- [ ] Top bar: workspace switcher, cmd+k search, notifications bell, avatar menu
- [ ] Command palette (cmd+k) with fuzzy nav + quick actions
- [ ] Notification center with realtime updates via SSE
- [ ] Breadcrumbs + page titles
- [ ] Responsive mobile shell with bottom tab bar

### Home / Overview
- [ ] Stat cards: bookings this week, conversion, avg response, team utilization
- [ ] Upcoming meetings list (next 7 days)
- [ ] Recent activity feed
- [ ] "Getting started" checklist widget for new users

### Event Types
- [ ] Event types index page (grid of cards)
- [ ] Multi-step builder: Details → Availability → Questions → Limits → Notifications → Review
- [ ] Live preview pane showing the public booking page
- [ ] Duration picker, buffer before/after, min notice, max per day
- [ ] Strategy selector: solo / collective / round-robin
- [ ] Custom question builder (short text, long text, select, multiselect, phone)
- [ ] Redirect URL on confirmation
- [ ] Custom email/calendar invite templates
- [ ] Duplicate / archive / delete event type
- [ ] Share modal with link + embed snippets (inline, popup, button)

### Availability Editor
- [ ] Weekly grid (Mon–Sun) with drag-to-select time ranges
- [ ] Overlay of synced calendar events (dimmed, read-only)
- [ ] Timezone picker with auto-detect + manual override
- [ ] Date-specific overrides panel
- [ ] Multiple availability schedules per user (e.g. "Work", "Coaching")
- [ ] Copy week, clear week, reset to defaults
- [ ] "Most available hour" heatmap (team view)

### Teams
- [ ] Teams index page
- [ ] Team detail: member list with weight sliders (0.5x–2x)
- [ ] Fairness-mode toggle: strict rotation / optimize availability / weighted random
- [ ] Projected distribution bar chart (next 30 days)
- [ ] Add/remove members, assign roles
- [ ] Team event type creation flow
- [ ] Out-of-office / skip-me toggle per member

### Bookings
- [ ] Bookings list with filters (status, date range, event type, host)
- [ ] Booking detail drawer: invitee info, answers, audit trail
- [ ] Reschedule flow (opens booking page pre-filled)
- [ ] Cancel flow with reason + invitee notification
- [ ] Export to CSV
- [ ] Bulk actions

### Public Booking Page
- [ ] Host + event info pane (avatar, name, duration, location)
- [ ] Calendar month view with available-day indicators
- [ ] Time-slot list for selected day, grouped by morning/afternoon/evening
- [ ] Timezone auto-detect + override
- [ ] Confirmation form (name, email, custom questions)
- [ ] Optimistic slot-selected state
- [ ] Confirmation screen: animated check, add-to-calendar buttons, reschedule/cancel links
- [ ] Fully responsive mobile (70% of bookings happen here)
- [ ] Embed mode (inline, popup, floating button)
- [ ] Accessibility: keyboard nav, ARIA, screen-reader-announced slot changes

### Analytics
- [ ] Funnel chart: views → slot selected → confirmed → attended
- [ ] Heatmap of popular booking times
- [ ] Team utilization bar chart
- [ ] No-show rate trend line
- [ ] Top referrers / UTM breakdown
- [ ] Date range picker + CSV export

### Integrations
- [ ] Integrations grid: Google, Outlook, Zoom, Meet, Slack, Salesforce, HubSpot, Zapier, Webhooks
- [ ] Per-integration connect/disconnect + config screen
- [ ] Calendar select (which of the user's calendars to check for conflicts, which to write to)
- [ ] Webhook manager: URL, secret, event subscription checkboxes, delivery log

### Settings
- [ ] Profile (name, avatar, bio, timezone)
- [ ] Account security (password, 2FA, sessions)
- [ ] Workspace settings (name, slug, logo, branding colors)
- [ ] Team members + invites + roles
- [ ] Billing (plan, card, invoices via Stripe portal)
- [ ] Audit log (admin-only)
- [ ] API keys (personal access tokens)
- [ ] Data export / delete account

### Polish
- [ ] Loading skeletons everywhere (no spinners)
- [ ] Toast notifications (bottom-right)
- [ ] Error boundaries per route
- [ ] 404 + 500 pages
- [ ] Meta tags + OG images per public page
- [ ] Favicon + PWA manifest
- [ ] Sentry wiring for frontend errors
- [ ] Analytics (Plausible or PostHog)

---

## Backend TODO

### Foundation
- [ ] Monorepo setup with pnpm + Turborepo
- [ ] Prisma schema + initial migration
- [ ] Seed script with sample workspace, users, event types
- [ ] Shared `packages/shared` with zod schemas + TS types
- [ ] Dockerfile for scheduler service + workers
- [ ] GitHub Actions: lint, typecheck, test, build, deploy

### Auth
- [ ] NextAuth config with Google, Microsoft, email magic link
- [ ] Session model with workspace context
- [ ] RBAC middleware (owner, admin, member, viewer)
- [ ] Rate limiting on auth endpoints (Redis-backed)
- [ ] CSRF protection on mutating routes
- [ ] Audit log on auth events

### Core Data Model (Prisma)
- [ ] `User`, `Workspace`, `Membership` with role enum
- [ ] `Calendar` + `ExternalEvent` (one-to-many)
- [ ] `EventType` + `EventTypeHost` (weights, priority)
- [ ] `AvailabilityRule` (weekly recurring) + `AvailabilityOverride` (date-specific)
- [ ] `Booking` + `BookingAttendee` + `BookingAnswer`
- [ ] `Webhook` + `WebhookDelivery`
- [ ] `AuditLog`
- [ ] `Subscription` (Stripe customer, plan, status)
- [ ] Indexes on `(user_id, start_utc)`, `(workspace_id, created_at)`, booking slug uniqueness

### Google Calendar Integration
- [ ] OAuth flow (consent screen, token exchange, refresh rotation)
- [ ] Initial sync: fetch last 90 + next 90 days of events
- [ ] Incremental sync via `syncToken`
- [ ] Watch channel subscription for push notifications
- [ ] Watch renewal job (channels expire every 7 days)
- [ ] Webhook endpoint `/api/webhooks/google` with signature validation
- [ ] Event create on booking confirm (with Meet link option)
- [ ] Event update on reschedule
- [ ] Event delete on cancel
- [ ] Handling of recurring events (RRULE expansion with `rrule.js`)
- [ ] Handling of all-day events and tentative events
- [ ] Quota management + exponential backoff

### Microsoft / Outlook Integration
- [ ] OAuth flow via Microsoft Graph
- [ ] Delta query sync
- [ ] Webhook subscription + renewal
- [ ] Event CRUD on Outlook calendars
- [ ] Teams meeting link generation

### Zoom / Google Meet
- [ ] Zoom OAuth + meeting create on booking
- [ ] Google Meet (auto-included when creating Google Calendar event with `conferenceDataVersion=1`)
- [ ] Store join URL + passcode on `Booking`
- [ ] Handle reschedule (update meeting) + cancel (delete meeting)

### Scheduling Engine (the DSA core)
- [ ] `IntervalTree` class: insert, delete, queryPoint, queryOverlapping, height-balanced (red-black)
- [ ] Per-user interval tree builder from `ExternalEvent` + `Booking` tables
- [ ] `SegmentTree` class with lazy propagation (range update, range max/sum)
- [ ] Bucket-quantized availability vectors per user (15-min granularity)
- [ ] Bitmap AND across team members for collective events
- [ ] `findSlots(eventType, from, to, tz)` — the hot-path query
- [ ] Buffer-before / buffer-after application
- [ ] Min-notice + max-per-day + max-per-week enforcement
- [ ] `findBestTeamSlot(members, duration, window, weights)` using segment tree
- [ ] `HungarianMatcher` for round-robin assignment across a batch
- [ ] Cost function: workload + tz mismatch + recency + weight
- [ ] Skip-list-backed incremental updates on webhook events
- [ ] Redis-caching layer with webhook-driven invalidation
- [ ] Unit tests covering DST transitions, overlapping events, back-to-back bookings

### Public Booking API
- [ ] `GET /api/public/:username/:slug` — event type metadata
- [ ] `GET /api/public/:username/:slug/slots?from&to&tz&duration` — hot path
- [ ] `POST /api/public/:username/:slug/book` — confirm booking (idempotent, locked)
- [ ] `POST /api/public/bookings/:token/reschedule`
- [ ] `POST /api/public/bookings/:token/cancel`
- [ ] Postgres advisory lock on `(host_id, slot_start)` to prevent race
- [ ] Double-check availability inside the transaction before insert
- [ ] Rate limit per IP + per event type

### Authenticated API
- [ ] CRUD: event types, availability rules, overrides, teams, members
- [ ] `GET /api/bookings` with filters + pagination (cursor)
- [ ] `POST /api/teams/:id/simulate-distribution` — Hungarian projection
- [ ] `GET /api/analytics/funnel?range=...`
- [ ] `GET /api/analytics/heatmap`
- [ ] OpenAPI / tRPC schema generated from zod

### Workers (BullMQ)
- [ ] `calendar-sync` — incremental sync every N minutes for non-watch users
- [ ] `watch-renewal` — renew Google/MS webhooks before expiry
- [ ] `booking-notifications` — send confirmation emails + calendar invites
- [ ] `reminder-scheduler` — 24h + 1h reminder emails/SMS
- [ ] `outgoing-webhooks` — deliver with retry + exponential backoff + HMAC signing
- [ ] `cleanup` — purge old audit logs, expired tokens, cancelled bookings > 1 year

### Notifications
- [ ] Transactional email templates (React Email)
- [ ] Confirmation, reschedule, cancel, reminder, admin-summary
- [ ] ICS file generation with proper VTIMEZONE blocks
- [ ] SMS reminders via Twilio (opt-in, localized)
- [ ] Slack notifications (OAuth + channel config per team)
- [ ] In-app notifications via SSE

### Billing
- [ ] Stripe Checkout session creation per plan
- [ ] Stripe webhook handler: `subscription.created`, `updated`, `deleted`, `invoice.paid`, `invoice.payment_failed`
- [ ] Plan gating middleware (`requirePlan('pro')`)
- [ ] Seat counting for Team plan
- [ ] Trial period logic
- [ ] Customer Portal link for self-serve billing

### Webhooks (outgoing)
- [ ] Event types: `booking.created`, `booking.rescheduled`, `booking.cancelled`, `booking.attended`, `booking.no_show`
- [ ] HMAC-SHA256 signing with per-webhook secret
- [ ] Delivery log with status + retry schedule
- [ ] Exponential backoff up to 24h, then mark dead

### Observability
- [ ] Pino structured logging with request IDs
- [ ] OpenTelemetry traces for the scheduling-engine hot path
- [ ] Sentry for errors (frontend + backend)
- [ ] Health-check endpoints (`/healthz`, `/readyz`)
- [ ] Uptime monitoring (Better Stack or similar)
- [ ] p95/p99 tracking on `/slots` — alert if > 300ms

### Security
- [ ] Helmet / strict security headers
- [ ] CSP with report-only during dev
- [ ] Input validation with zod on every route
- [ ] SQL injection prevention (Prisma handles it, but parameterize raw queries)
- [ ] Secrets in env vars, never in code; scan with gitleaks in CI
- [ ] Dependency audit in CI
- [ ] Booking token = unguessable (random 32-byte base64url)
- [ ] GDPR: data export endpoint, right-to-delete, DPA link

### Testing
- [ ] Unit tests for every DSA module (>95% coverage)
- [ ] Integration tests for booking flow end-to-end
- [ ] DST transition test cases (spring-forward, fall-back, southern hemisphere)
- [ ] Concurrent booking race test (2 invitees, same slot, 50ms apart)
- [ ] Calendar sync test with mocked Google/MS responses
- [ ] Playwright E2E: sign up → connect calendar → create event type → book → verify

---

## Roadmap

**Weeks 1–2** — Auth, workspaces, event type CRUD, public booking page with mocked availability
**Weeks 3–4** — Google Calendar OAuth + sync, interval tree module, real `/slots` endpoint
**Weeks 5–6** — Availability rules, buffers, min-notice, timezone correctness, booking confirm flow
**Weeks 7–8** — Segment tree, team event types, Hungarian round-robin
**Weeks 9–10** — Outlook, Zoom/Meet, outgoing webhooks, reminders, reschedule/cancel
**Weeks 11–12** — Analytics, Slack + Salesforce, Stripe billing, landing page polish
**Weeks 13+** — Soft launch, ProductHunt, iterate

---

## Gotchas

1. **Store UTC everywhere.** Convert only at the render boundary using the invitee's current IANA timezone. Never trust the browser to do the math.
2. **Google watch channels expire every 7 days max.** Schedule renewals and always keep a `syncToken` fallback.
3. **Booking race conditions are real.** Use Postgres advisory locks keyed on `(host_id, slot_start)` or a `UNIQUE` partial index on confirmed bookings.
4. **Recurring events.** `rrule.js` expansion is non-trivial — cache 90 days forward.
5. **Calendar quota limits.** Cache aggressively in Redis; invalidate on webhook pushes. Don't poll per request.
6. **DST kills naive date math.** Test spring-forward and fall-back explicitly in CI.
7. **The hot path is `/slots`.** Measure it. If it's over 200ms, users feel it.

---

## License

MIT (or your choice — consider AGPL if you want to keep forks open-source).