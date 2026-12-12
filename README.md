# Eventra — Full-Stack Event Ticket Booking System

Eventra is a full-stack Event Ticket Booking System built using Test-Driven Development (TDD). It provides a RESTful Node.js/TypeScript backend backed by file-based SQLite (`node:sqlite` locally) and Turso cloud SQLite (`@libsql/client` on Vercel Serverless), paired with a responsive React, TypeScript, and Tailwind CSS single-page application.

**Live Deployed Application:** [https://eventra-rouge-beta.vercel.app](https://eventra-rouge-beta.vercel.app)

---

## Key Features

### Backend REST API (`/api`)
- **Authentication & Role-Based Access (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`)**
  - Password hashing with `bcryptjs` and stateless JWT Bearer token authentication.
  - Self-registration always assigns the `'user'` role (privilege escalation via request payloads is blocked).
- **Protected Events Catalog & Search (`/api/events`)**
  - `GET /api/events` — Returns upcoming events sorted chronologically (`includePast=true` supported for viewing past events).
  - `GET /api/events/search` — Filter upcoming events by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, and `maxPrice`.
  - `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id` — Admin-only event management with unique case-insensitive `eventCode` enforcement.
- **Transactional Ticket Booking & Cancellation (`/api/events/:id/book`, `/api/events/:id/add-seats`, `/api/bookings/me`, `/api/bookings/:id/cancel`)**
  - Uses `BEGIN IMMEDIATE` SQLite transactions so concurrent bookings never oversell seats.
  - Enforces whole-number ticket counts (`>= 1` and `<= seatsAvailable`), rejects past events, and freezes `totalPrice` at the ticket price at booking time.
  - Admin-only seat replenishment via `POST /api/events/:id/add-seats`.
  - Owner-only pre-event booking cancellation (`POST /api/bookings/:id/cancel`) that atomically restores seats and rejects duplicate cancellations.
- **Interested Events & Reminders (`/api/interests/me`, `POST /api/events/:id/interest`, `DELETE /api/events/:id/interest`)**
  - Lets authenticated members mark upcoming events as Interested with customizable reminder lead times (`1h`, `24h`, `3d`, `7d`) stored in SQLite/Turso.

### Frontend Single-Page Application (React + Tailwind CSS)
- **Authentication View** with Sign In / Create Account tabs and one-click Quick Demo Credential autofill for both Member and Admin accounts.
- **3D Featured Live Lineup Hero (`WordDrum` + `EventShowcaseHero`)** in `src/components/ui/word-drum.tsx`: Interactive 3D cylindrical title carousel with 2-second auto-scroll (pauses on hover or modal open), category-matched Unsplash stage photography, keyboard/pointer drag navigation, and instant **Book** / **Browse Full Catalog** actions synced to live events.
- **Corbel Design System (`corbel-sales-dashboard.tsx` + `src/styles/corbel.css`)**: Glassmorphic `.cb-pane` cards, drifting mesh gradients (`.cb-mesh`), animated counters (`Count`) and kinetic headings (`RiseTitle`), 4 curated colour palettes (`Pastel`, `Ocean`, `Sage`, `Mono`), and global `Light` / `Dark` mode consolidated under a single **Themes** icon popover (`ThemeMenu`) persisted in `localStorage`.
- **Role-Aware Event Insights (`EventInsightsView`)**:
  - **Member Insights**: Live seat availability dial (`Gauge`), category seat inventory bars, interactive category share donut chart, personal ticket spend metrics, and upcoming schedule quick-booking.
  - **Admin Operations Insights**: Admin command center featuring venue capacity fill gauge, sold-out/low-stock **Restock Attention Queue** with direct `+ Add Seats` triggers, category seat allocation & gross value breakdown, and an inline **Event Inventory & Pricing Ledger** (`Seats`, `Edit`, `Delete`).
- **Upcoming Events Dashboard** featuring a sleek inline **Glass Metrics Ribbon**, a 4-style **Curated Experience Collections** showcase (`CategorySpotlights`), quick category pills paired with a single expandable **Search & Filters** multi-criteria drawer, unified photo-banner Event Cards with brief synopses, and disabled `Book Tickets` buttons for sold-out or already-started events.
- **Dual-Mode Ticket Booking Modal (`BookTicketModal` + `VenueTicketing`):** Choose between an interactive **3D Seat Map** (`src/components/ui/venue-ticketing.tsx` supporting Stadium, Arena, and Ice/Theatre configurations, orbit/zoom/pan, live "View from seat" preview, and "Best available" block finder) or a **Quick Quantity** stepper, synced directly to backend seat counts and ticket pricing.
- **Interactive Two-Sided E-Ticket Pass (`LunarBoardingPass`)** in `src/components/ui/lunar-boarding-pass.tsx` wrapped by `EventTicketModal`: automatically opens upon booking and from **My Bookings**, populated with the live booking's pass holder, event code, venue, showtime, ticket count, total paid, interactive 3D flip (VIP Pass ↔ Ticket Stub), and tearable perforated stub.
- **Coming Soon & Presale Drops Section (`ComingSoonSection`)**: Dedicated future-lineup showcase for announced events whose tickets are **not yet on sale** (`status: 'coming_soon'`, optional `onSaleAt` drop date). Users can click **Notify Me** to activate a drop alert in **My Bookings & Reminders**, while booking requests against `coming_soon` events remain blocked until an admin opens ticket sales.
- **My Bookings & Reminders Page** with booking summary metrics, an **Upcoming Reminder Spotlight** alert banner, live event countdowns, status pills (`Confirmed` / `Cancelled`), **View E-Ticket** trigger, pre-event cancellation controls, a dedicated **Interested Events & Reminders** section with Coming Soon drop-alert states (`Coming Soon · Not On Sale`), customizable reminder lead-time selectors, `.ics` calendar export with `VALARM`, clipboard invite sharing, and direct **Book Tickets** actions for on-sale events.
- **Interested Event Filtering & Navbar Quick Jump:** Mark any homepage card as Interested (`Heart` / `Remind` toggle), filter upcoming events to saved interests via **EventFilters**, and jump straight to saved reminders from the header bell badge.
- **Admin Controls** to create, edit, delete events, and add seats inline.

---

## Screenshots

### Sign In & Demo Access
![Sign In Page](docs/screenshots/auth-login.png)

### Upcoming Events Dashboard & 3D Featured Hero (`WordDrum`)
![Upcoming Events Dashboard](docs/screenshots/dashboard-events.png)

### Coming Soon & Presale Drops (`Notify Me` Alerts)
![Coming Soon & Presale Drops](docs/screenshots/coming-soon.png)

### Interactive 3D Seat Map & Booking Modal (`VenueTicketing`)
![Ticket Booking Modal](docs/screenshots/booking-modal.png)

### Interactive E-Ticket Pass (Ticket Stub & VIP Face)
![Interactive E-Ticket Stub](docs/screenshots/eticket-stub.png)
![Interactive E-Ticket VIP Face](docs/screenshots/eticket-vip.png)

### My Bookings & Cancellation
![My Bookings Page](docs/screenshots/my-bookings.png)

### Member Event Insights
![Member Event Insights](docs/screenshots/insights-dashboard.png)

### Admin Management & Operations Insights
![Admin Dashboard](docs/screenshots/admin-dashboard.png)
![Admin Operations Insights](docs/screenshots/admin-insights.png)

---

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── db/            # SQLite schema, transactions, and idempotent seeding
│   │   ├── middleware/    # JWT auth, admin guard, and central error handling
│   │   ├── routes/        # Auth, Events, Bookings, and Interests Express routers
│   │   ├── services/      # AuthService, EventService, BookingService, InterestService
│   │   ├── types/         # Shared domain models and node:sqlite declarations
│   │   ├── utils/         # Custom AppError classes and input validators
│   │   ├── app.ts         # Express application factory
│   │   └── server.ts      # HTTP server entrypoint
│   └── tests/             # Vitest + Supertest integration & persistence suites
├── frontend/
│   ├── src/
│   │   ├── api/           # Typed fetch API client
│   │   ├── components/    # Navbar, AuthView, CategorySpotlights, EventCard, EventInsightsView, ThemeMenu, Modals, ui/
│   │   ├── lib/           # Utilities & curated stage media/synopsis helpers
│   │   ├── styles/        # Corbel theme tokens, mesh gradient & glassmorphic CSS
│   │   ├── types/         # Frontend TypeScript interfaces
│   │   └── App.tsx        # Root application state & routing
│   └── tests/             # Vitest + React Testing Library unit & E2E flow tests
├── docs/screenshots/      # Captured screenshots of the running application
└── prompts/               # Raw AI assistant conversation transcript(s)
```

---

## Local Setup & Running the Project

### Prerequisites
- **Node.js v22.13+ or v24+** (uses built-in `node:sqlite` — verified on Node `v24.14.1`)
- **npm 10+**

### 1. Start the Backend API
```bash
cd backend
npm install
cp .env.example .env   # optional; defaults to PORT=4000 and ./data/events.db
npm run dev
```
The backend starts on `http://localhost:4000`, creates `./data/events.db` automatically, and seeds sample events and demo accounts idempotently:
- **Demo Member**: `user@eventhub.com` / `User@1234`
- **Demo Admin**: `admin@eventhub.com` / `Admin@1234`

### 2. Start the Frontend SPA
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://127.0.0.1:5173` (or `http://localhost:5173`) in your browser. Vite proxies `/api/*` requests directly to `http://localhost:4000`.

### Production Build & Vercel + Turso Deployment
```bash
cd backend && npm run build && npm start
cd frontend && npm run build
```

#### Deploying Free on Vercel + Turso (Cloud SQLite)
1. Create a free database on **Turso** (`turso.tech`) and copy your `TURSO_DATABASE_URL` (`libsql://...`) and `TURSO_AUTH_TOKEN`.
2. Import this GitHub repository into **Vercel** (`Root Directory`: `.`, `vercel.json` automatically builds `frontend/dist` and routes `/api/*` to `api/index.ts`).
3. Add these Environment Variables in Vercel Project Settings and deploy:
   - `TURSO_DATABASE_URL`
   - `TURSO_AUTH_TOKEN`
   - `JWT_SECRET` (any long random string)

---

## Test Report

### Backend Suite (`cd backend && npm run test:coverage`)
All **5 test files / 34 tests** pass against isolated file-backed SQLite and libSQL/Turso databases:
- `tests/auth.test.ts` — **10 passed**: registration, case-insensitive duplicate email conflict, input validation, role hardening, login, JWT verification.
- `tests/events.test.ts` — **8 passed**: 401/403 access control, admin CRUD, unique `eventCode` enforcement, validation, chronological upcoming listing, multi-criteria search (`name`, `venue`, `category`, price range, date range).
- `tests/bookings.test.ts` — **8 passed**: atomic ticket booking, frozen `totalPrice` at booking time, invalid ticket rejection without mutating seats, past-event rejection, admin `add-seats`, owner-only pre-event cancellation, seat restoration, double-cancel rejection.
- `tests/interests.test.ts` — **5 passed**: authentication guard, marking events as Interested with custom/default reminder lead times, idempotent updates, invalid offset validation, removal, and `coming_soon` booking lock until admin opens sales.
- `tests/persistence.test.ts` — **3 passed**: disk persistence across separate app restarts, idempotent seeding, and `@libsql/client` Turso serverless mode (`autoSeed`, atomic booking & cancellation).

**Backend Coverage Summary (V8):**
- Statements: **94.38%**
- Branches: **86.11%**
- Functions: **96.59%**
- Lines: **94.38%**

### Frontend Suite (`cd frontend && npm test`)
All **1 test file / 8 tests** pass via Vitest + React Testing Library + jsdom:
- `tests/App.test.tsx` — **8 passed**: disabled `Book Tickets` buttons for sold-out and started events, admin-only controls visibility, cancellation eligibility in `MyBookingsView`, distinct Admin Operations vs Member Insights role views in `EventInsightsView`, 3D Seat Map inventory synchronization (`seatsAvailable` matching per-section counts and `Best available` selection), Interested card toggles + Saved Reminders reminder-timing & `.ics` calendar export workflow, `ComingSoonSection` Future Drops Notify Me & locked presale state inside `MyBookingsView`, and end-to-end login → book (3D Seat Map & Quick Quantity + E-Ticket pass) → My Bookings → cancel → `Insights` & `Themes` icon menu switching flow.

### Live End-to-End Browser Verification
Verified against the live Express + SQLite backend and Vite React frontend using headless Chrome (Playwright) covering login, event browsing, booking modal calculation, booking confirmation, seat count updates, booking cancellation, and admin mode.

---

## My AI Usage

### AI Tools Used
- **Google Antigravity (Gemini)**: Used as an interactive pair-programming assistant throughout the project lifecycle.

### How I Used AI
- **Architecture & Planning**: Brainstormed the REST API endpoint contracts, SQLite/Turso schema with foreign-key constraints, `BEGIN IMMEDIATE` transaction boundaries for atomic seat booking/cancellation, the `interests` & `coming_soon` presale-drop lifecycle, and TDD Red-Green-Refactor milestones.
- **Test-Driven Development**: Generated initial Vitest + Supertest integration test suites (`auth.test.ts`, `events.test.ts`, `bookings.test.ts`, `interests.test.ts`, `persistence.test.ts`) before implementing each service and route module, verifying every Red failure prior to writing production code.
- **Implementation & Refactoring**: Accelerated boilerplate generation for Express routers, TypeScript models, shared input validators (`src/utils/validators.ts`), the async `node:sqlite` / `@libsql/client` database adapter (`src/db/database.ts`), and React + Tailwind UI components (`AuthView`, `EventCard`, `ComingSoonSection`, `EventFilters`, `EventInsightsView`, `MyBookingsView`, modals, and custom E-Ticket / 3D Seat Map integration).
- **Verification & Troubleshooting**: Resolved environment-specific issues (switching from native `better-sqlite3` to Node's built-in `node:sqlite` with a `@libsql/client` Turso serverless adapter for Vercel, synchronizing 3D seat map availability with backend seat inventory, fixing ARIA `role="tab"` disambiguation in Testing Library queries, and writing automated Playwright E2E scripts to verify the live deployed application and capture screenshots).

### Reflection on Impact
Using an AI coding assistant in a strict Red-Green-Refactor loop significantly accelerated boilerplate and edge-case test authoring while keeping design control in my hands. Writing failing tests first ensured every AI-generated implementation detail—such as preventing role escalation on registration, preserving booking price snapshots, and rejecting post-start cancellations—was verified immediately by automated assertions rather than accepted blindly.
