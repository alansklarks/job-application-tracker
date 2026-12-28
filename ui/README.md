# JobTrack — Job Application Tracker

A local-first job search CRM built with **React 19 + TypeScript + Vite**, using **TanStack Query** for server state, **Zustand** for global UI state (theme), and **React Hook Form** for forms. It is backed by the **FastAPI + SQLite** service in `../api`. Track applications, interviews, contacts, documents, and outcomes from one polished workspace with a light/dark theme.

## Tech stack

- **React 19** — UI components
- **TypeScript** — type safety
- **Vite 8** — dev server and bundler
- **TanStack Query** (`@tanstack/react-query`) — data fetching, caching, and mutations against the FastAPI backend
- **Zustand** (`zustand`) — global state for the theme preference (persisted to `localStorage`)
- **React Hook Form** (`react-hook-form`) — form handling for all entity forms
- **D3** (`d3`) — dashboard charts (donut, activity bar)

Styling is hand-written CSS with design tokens and light/dark themes; there is no CSS framework. Forms are managed by React Hook Form; data access goes through a TanStack Query client wrapping the FastAPI API in `src/lib/api.ts`.

## Features

- **Application tracking** — create, edit, and delete applications with company, role, status, applied date, location, work mode, salary, source, job URL, contacts, and notes.
- **Status pipeline** — Wishlist, Applied, Interviewing, Offer, Rejected, Withdrawn.
- **Contacts** — track the recruiters and hiring managers behind each application with name, role, email, phone, company, and notes. Add, edit, delete, search, and filter contacts, and jump straight back to the related application.
- **Documents** — attach a job description as a **PDF** (up to 1.5 MB) or paste an **email** (from, subject, body) for reference. Emails can be viewed and downloaded; PDFs can be opened or downloaded.
- **Interview dates** — multiple interviews per application, with date, time, type, status, and notes. Mark interviews complete, edit, or delete them.
- **Offers** — record offers with base salary, bonus, equity, received date, deadline, decision status, and notes. Track open negotiations and closed decisions, edit or remove offers, and jump back to the related application.
- **Find anything fast** — search by company, role, location, source, or notes; filter by status; sort by date, company, or status.
- **Dashboard** — totals, active pipeline, upcoming interviews, offers, response rate, a status breakdown donut, an 8-week activity chart, upcoming interviews, and recently updated applications.
- **Light / dark mode** — follows the system preference by default, can be toggled in the header, and is remembered across visits.
- **Responsive layout** — full sidebar on desktop, bottom navigation on mobile.
- **Accessible interactions** — keyboard-friendly dialogs, focus styles, ARIA labels, and reduced-motion support.
- **Local persistence** — the FastAPI service stores data in SQLite and seeds realistic demo applications on first run.

## Getting started

Requirements: **Node.js 20.19+** (Vite 8), npm, and **Python 3.11+** for the API.

Start the API first (see `../api/README.md`):

```bash
cd ../api
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Then start the UI in another terminal:

```bash
npm install
npm run dev
```

Open the printed local URL (usually `http://localhost:5173`). Vite proxies
`/api` requests to `http://127.0.0.1:8000`; override that with
`VITE_API_PROXY_TARGET`, or point the client directly at a different server
with `VITE_API_URL` (for example `http://localhost:8000/api`).

### Scripts

```bash
npm run dev      # start the Vite dev server
npm run build    # type-check and build for production
npm run preview  # preview the production build
npm run lint     # run ESLint
```

## Project structure

```text
ui/
├── PLAN.md                     # product and implementation plan
├── README.md
├── index.html                  # theme bootstrap + app shell
├── public/favicon.svg
└── src/
    ├── App.tsx                 # view routing, modals, global actions
    ├── main.tsx
    ├── index.css               # design tokens, components, responsive styles
    ├── types.ts                # data model + status/interview metadata
    ├── components/
    │   ├── Layout.tsx          # sidebar, top bar, mobile nav
    │   ├── Icons.tsx           # dependency-free icon set
    │   ├── applications/       # list, form, detail dialog
    │   ├── contacts/           # contacts page and contact form
    │   ├── dashboard/          # stats cards, donut, bar chart, lists
    │   ├── interviews/         # page, form, reusable interview row
    │   ├── offers/             # offers page and offer form
    │   └── ui/                 # modal, dialog, badges, feedback, toast
    ├── hooks/
    │   ├── useApplications.ts  # app state + API calls
    │   ├── useTheme.ts         # light/dark preference
    │   └── useLockBodyScroll.ts
    └── lib/
        ├── api.ts              # FastAPI client
        ├── seed.ts             # original demo data (kept for reference)
        ├── format.ts           # dates, bytes, initials, IDs
        ├── navigation.ts       # view metadata / hash routing helpers
        └── stats.ts            # dashboard statistics and filters
```

## Data and persistence

- Applications, interviews, offers, contacts, and attachments live in SQLite (`api/data/jobtrack.db` by default).
- The API seeds ten demo applications, eight interviews, one offer, and four contacts (including a hiring manager and a technical recruiter) on first run. Use **Reset demo data** in the sidebar to restore them.
- PDF attachments are stored as base64 data URLs in SQLite. The form and API both enforce the 1.5 MB limit.
- The theme preference is still stored in `localStorage["jobtrack.theme"]`.
- Delete an application and the database cascades to its interviews, attachments, and offer.

### API client

All data access goes through `src/lib/api.ts`, which calls the FastAPI service:

| Client function | Endpoint |
| --- | --- |
| `fetchSnapshot()` | `GET /api/snapshot` |
| `createApplication(input)` | `POST /api/applications` |
| `updateApplication(id, patch)` | `PATCH /api/applications/{id}` |
| `deleteApplication(id)` | `DELETE /api/applications/{id}` |
| `addInterview(input)` | `POST /api/interviews` |
| `updateInterview(id, patch)` | `PATCH /api/interviews/{id}` |
| `deleteInterview(id)` | `DELETE /api/interviews/{id}` |
| `createOffer(input)` | `POST /api/offers` |
| `updateOffer(id, patch)` | `PATCH /api/offers/{id}` |
| `deleteOffer(id)` | `DELETE /api/offers/{id}` |
| `fetchContacts()` | `GET /api/contacts` (optional `?applicationId=...`) |
| `createContact(input)` | `POST /api/contacts` |
| `updateContact(id, patch)` | `PATCH /api/contacts/{id}` |
| `deleteContact(id)` | `DELETE /api/contacts/{id}` |
| `resetDemoData()` | `POST /api/demo/reset` |

PDF uploads are also supported by the API through
`POST /api/applications/{id}/attachments` (`multipart/form-data`, field
`file`). The current form embeds attachments in the application payload because
the UI already had that shape; the dedicated endpoint is available for future
streaming uploads.

## Theming

Theme tokens live at the top of `src/index.css` under `:root` and `[data-theme="dark"]`. An inline script in `index.html` applies the saved/system theme before first paint to avoid a flash. Status colors are shared by badges, avatars, charts, and statistics through CSS variables.

## Known limitations

- Single-user local deployment — no authentication, pagination, or server-side filtering yet.
- SQLite stores PDFs as base64 text; object storage can replace that later.
- Charts are static summaries; there is no date-range control yet.
