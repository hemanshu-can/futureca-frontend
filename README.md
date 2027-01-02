# Future CA — Syllabus Tracker (Frontend)

The frontend for **Future CA**, a CA Final syllabus tracking and mastery web app. Students track their exam preparation subject-by-subject, tick off sub-topics as they master them, purchase locked subjects, and submit feedback. Admins get a separate console for platform management.

Built with **React 18 + TypeScript + Vite**, using **React Router** for routing and **Axios** for HTTP.

---

## Tech Stack

| Layer       | Technology                                   |
|-------------|----------------------------------------------|
| Framework   | React 18.3 (function components + hooks)      |
| Language    | TypeScript 5.5 (strict mode)                 |
| Build tool  | Vite 8                                        |
| Routing     | React Router DOM 7                           |
| HTTP client | Axios 1.7                                    |
| Styling     | Custom CSS design system (`src/styles/index.css`) |

No UI component library — all components are hand-rolled with a shared design system.

---

## Requirements

- **Node.js** 18+ (developed against v26)
- **npm** (or equivalent)

The backend (`futureca-backend`) must be running for the app to work — the frontend talks to it exclusively over the `/api` route.

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy the example env file and adjust if needed:

```bash
cp .env.example .env
```

| Variable       | Default                    | Description                              |
|----------------|----------------------------|------------------------------------------|
| `VITE_API_URL` | `http://localhost:4000/api` | Backend API base URL (no trailing slash) |

> The dev server also proxies `/api` → `http://localhost:4000`, so `VITE_API_URL` is mainly needed for production builds.

### 3. Run the dev server

```bash
npm run dev
```

The app is served at **http://localhost:5173** (configurable via `vite.config.ts`).

### 4. Available scripts

| Command             | Description                                       |
|---------------------|---------------------------------------------------|
| `npm run dev`       | Start Vite dev server with HMR                     |
| `npm run build`     | Type-check (`tsc --noEmit`) then production build  |
| `npm run preview`   | Serve the production build locally                 |
| `npm run typecheck` | Run TypeScript type-checking only                  |

---

## Pull Request Checks

`.github/workflows/pr-checks.yml` runs on every PR to `development` and again after the merge:

| Check | Run it locally |
|-------|----------------|
| Lint and types | `npm run lint`, `npm run typecheck` |
| Tests | `npm test` (runs the app against an in-memory API) |
| Build | `npm run build` |
| Dependency audit | `npm audit --omit=dev --audit-level=high` |
| Secret scan | `gitleaks git .` |

Lint warnings do not fail a PR; errors do.

---

## Accounts (development seed)

The production login screen offers **Continue with Google** and email/password sign-in — no demo credentials are shown in the UI. The backend still exposes `POST /auth/demo` for local development, and the seed script creates these accounts:

| Role    | Email                 | Password    |
|---------|-----------------------|-------------|
| Student | `johndoe@gmail.com`   | `demo123`   |
| Admin   | `admin@futureca.in`   | `Admin@123` |

---

## Project Structure

```
src/
├── main.tsx                 # Entry point — mounts React, router, auth provider
├── App.tsx                  # Route definitions + route guards
├── types.ts                 # Shared TypeScript interfaces/models
├── vite-env.d.ts            # Vite env type declarations
├── api/                     # API layer (Axios)
│   ├── client.ts            # Axios instance, interceptors, error helper
│   ├── auth.ts              # Auth endpoints
│   ├── subjects.ts          # Subject endpoints
│   ├── progress.ts          # Study progress endpoints
│   ├── purchases.ts         # Purchase endpoints
│   ├── feedback.ts          # Feedback endpoints
│   ├── notifications.ts     # Notification endpoints
│   └── admin.ts             # Admin console endpoints
├── context/
│   ├── AuthContext.tsx      # Auth state, JWT persistence, session handling
│   └── ProgressContext.tsx  # Server-backed study progress
├── components/
│   ├── AppLayout.tsx        # Sidebar + topbar shell for the student app
│   └── SubjectCard.tsx      # Subject card (locked/unlocked states)
├── lib/
│   ├── format.ts            # Currency/date/initials formatting helpers
│   ├── prefs.ts             # Appearance preferences (theme/density/font size)
│   └── topicKey.ts          # Progress key format (must match the backend)
├── pages/
│   ├── Login.tsx
│   ├── Dashboard.tsx        # Countdown, overall mastery, subject grid
│   ├── SubjectDetail.tsx    # Syllabus explorer + mastery ticking
│   ├── Purchases.tsx        # Buy subjects + order history
│   ├── Feedback.tsx         # Submit + view feedback
│   ├── Settings.tsx         # Account, appearance, reset progress
│   └── admin/               # Admin console
│       ├── AdminLayout.tsx
│       ├── AdminOverview.tsx
│       ├── AdminUsers.tsx
│       ├── AdminProducts.tsx
│       ├── AdminPurchases.tsx
│       ├── AdminNotifications.tsx
│       └── AdminFeedbacks.tsx
└── styles/
    └── index.css            # Global styles + design system
```

---

## Routing

Routes are defined in `src/App.tsx`. Two route guards gate access:

- **`ProtectedRoute`** — requires a logged-in user, else redirects to `/login`.
- **`AdminRoute`** — requires `role === "admin"`, else redirects to `/`.

### Public

| Path      | Description |
|-----------|-------------|
| `/login`  | Sign in (Google or email/password) |

### Student (authenticated)

| Path            | Description                                        |
|-----------------|----------------------------------------------------|
| `/`             | Dashboard (countdown, mastery ring, subject grid)   |
| `/subject/:id`  | Syllabus explorer for a single subject             |
| `/purchases`    | Buy subjects + purchase history                    |
| `/feedback`     | Submit and browse feedback                         |
| `/settings`     | Account, appearance, reset mastery progress        |

### Admin (role `admin`)

| Path                  | Description                          |
|-----------------------|--------------------------------------|
| `/admin`              | Overview stats & revenue             |
| `/admin/users`        | Registered users                     |
| `/admin/products`     | Subject catalogue & pricing (CRUD)   |
| `/admin/purchases`    | Orders, revenue & profit             |
| `/admin/notifications`| Compose, approve, publish            |
| `/admin/feedbacks`    | User-submitted feedback              |

---

## Authentication & Sessions

- JWT-based. On login the token is stored in `localStorage` under `futureca-token`.
- The Axios client (`src/api/client.ts`) attaches `Authorization: Bearer <token>` to every request.
- On app mount, the stored token is validated via `GET /auth/me`; invalid tokens clear the session.
- Any `401` response triggers a global `futureca:unauthorized` event, which `AuthContext` listens to and clears the session automatically.

---

## Client-Side Persistence (localStorage)

| Key                     | Purpose                                              |
|-------------------------|------------------------------------------------------|
| `futureca-token`        | JWT session token                                    |
| `futureca-prefs-v1`     | Appearance prefs (theme, density, font size)          |

Mastery progress is stored by the backend (`/progress`) and shared through `ProgressContext`. Each mastered sub-topic is keyed as `moduleId::chapterId::topicId`. Progress can be reset from **Settings**.

---

## Backend API Surface

The frontend targets the following endpoints (all relative to the API base, e.g. `http://localhost:4000/api`):

| Method | Endpoint                        | Purpose                          |
|--------|---------------------------------|----------------------------------|
| POST   | `/auth/demo`                    | Demo sign-in                     |
| POST   | `/auth/login`                   | Email/password sign-in           |
| GET    | `/auth/me`                      | Validate token, fetch user       |
| GET    | `/subjects`                     | List subject metadata            |
| GET    | `/subjects/:id`                 | Full subject (403 if not owned)  |
| GET    | `/progress`                     | Progress summary for accessible subjects |
| PUT    | `/progress/:id`                 | Add / remove mastered topics     |
| DELETE | `/progress`                     | Reset all progress               |
| GET    | `/programs`                     | Programs to choose from          |
| GET    | `/programs/current`             | The student's program: exam dates and rules |
| PUT    | `/programs/current`             | Switch the program               |
| GET    | `/planner`                      | Study plan, today's and next tasks, chat history |
| POST   | `/planner/chat`                 | Send a message to the study planner |
| POST   | `/planner/questions`            | Start the questions before a first plan |
| POST   | `/planner/answers`              | Answer one of those questions    |
| PUT    | `/planner/focus`                | Choose the subject to focus on today |
| PUT    | `/planner/preferences`          | Change the plan with the edit form |
| GET    | `/purchases`                    | User purchase history            |
| POST   | `/purchases`                    | Purchase a subject               |
| GET    | `/feedbacks`                    | List feedback                    |
| POST   | `/feedbacks`                    | Submit feedback                  |
| GET    | `/notifications`                | List published notifications     |
| GET    | `/admin/overview`               | Platform stats + revenue         |
| GET    | `/admin/users`                  | List users                       |
| GET    | `/admin/purchases`              | Revenue, profit, orders          |
| GET    | `/admin/products`               | List products                    |
| POST   | `/admin/products`               | Create product                   |
| PATCH  | `/admin/products/:slug`         | Update product                   |
| GET    | `/admin/notifications`          | List notifications               |
| POST   | `/admin/notifications`          | Create notification              |
| PATCH  | `/admin/notifications/:id`      | Update notification status       |
| GET    | `/admin/feedbacks`              | List all feedback                |
| GET    | `/admin/activity`               | User activity feed               |

---

## Key Features

- **Dashboard** — live exam countdown, daily quote, rotating AI study tips, and an overall mastery ring with per-subject progress cards.
- **Syllabus explorer** — collapsible module → chapter → sub-topic tree with search, expand/collapse all, tick-off checkboxes, chapter weightage, and "mark all done".
- **Purchase flow** — buy locked subjects individually (Financial Reporting is free); order history is shown in Purchases.
- **Notifications** — sliding drawer fed from the backend, with type badges (offer / exam / study / news).
- **Appearance settings** — dark/light theme, compact/comfortable density, and font size, applied to the `<html>` element.
- **Admin console** — overview metrics, user list, product CRUD, revenue/orders, notification workflow (pending → published/rejected), feedback review, and an activity feed.

---

## Build & Deploy

```bash
npm run build
```

Output is written to `dist/`. The app is a static SPA — deploy `dist/` behind any static host and ensure `VITE_API_URL` points at the running backend. For client-side routing, configure your host to fall back to `index.html` (the router uses browser history).
