# TimeManager

**Focus first, plan second, finish always.** TimeManager is a full-stack productivity app that combines ambient animated backgrounds, bilingual English/Arabic (RTL) support, Pomodoro focus sessions, a drag-and-drop calendar, and an interactive Lessons bento showcase.

[![Django 5.2](https://img.shields.io/badge/Django-5.2-green?logo=django&logoColor=white)](https://www.djangoproject.com/)
[![DRF](https://img.shields.io/badge/DRF-3.16-red?logo=django&logoColor=white)](https://www.django-rest-framework.org/)
[![React 18](https://img.shields.io/badge/React-18-blue?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-yellow?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)

---

## Visual Showcase

A lightweight demo walkthrough of switching themes, views, and opening a Bento playground:

![Demo](docs/media/themes-demo.gif)

Key screenshots (captured live from the app):

<table>
  <tr>
    <td><b>Dashboard — Dark Mode</b><br>(Lunar Orbit background)</td>
    <td><b>Calendar — Week view</b><br>(hairline grid + drag-and-drop)</td>
  </tr>
  <tr>
    <td><img src="docs/media/dashboard-dark.png" alt="Dashboard dark mode" width="100%"></td>
    <td><img src="docs/media/calendar-week.png" alt="Calendar week" width="100%"></td>
  </tr>
  <tr>
    <td><b>Lessons — Bento showcase</b><br>(2×2 interactive cards)</td>
    <td><b>Pomodoro — Zen timer</b><br>(cardless floating focus ring)</td>
  </tr>
  <tr>
    <td><img src="docs/media/lessons-bento.png" alt="Lessons bento" width="100%"></td>
    <td><img src="docs/media/pomodoro-zen.png" alt="Pomodoro zen" width="100%"></td>
  </tr>
  <tr>
    <td><b>Arabic — RTL support</b><br>(English/Arabic language switch)</td>
    <td><b>Dashboard — Light Mode</b><br>(Warm Amber, Sunbeams background)</td>
  </tr>
  <tr>
    <td><img src="docs/media/arabic-rtl.png" alt="Arabic RTL" width="100%"></td>
    <td><img src="docs/media/dashboard-light.png" alt="Dashboard light mode" width="100%"></td>
  </tr>
</table>

---

## Key Features & Improvements

### Bilingual English & Arabic (RTL)
Full `en`/`ar` i18n with natural productivity Arabic (not literal machine translation), `IBM Plex Sans Arabic` for Arabic script, persistent language selection (`timemanager_lang`), and automatic `<html lang/dir>` sync. A compact `EN | العربية` pill on the login/register pages lets users switch before signing in; everywhere else language lives in Settings.

### Real-Time Procedural Ambient Backgrounds
HTML5 `<canvas>` ambient layers (DPR-capped at 2, pauses when the tab is hidden, static frame under reduced motion) with 5 Light Mode styles (Silk Waves, Sunbeams, Solar Orbit, Breeze Petals, Minimal) and 5 Dark Mode styles (Starry Night, Aurora, Warm Fireflies, Lunar Orbit, Minimal), driven by a `BackgroundProvider` with separate light/dark storage keys.

### Dual Theme System
Warm Amber Light Mode and Midnight Slate + Warm Moonlight (`#efe6cf`) Dark Mode. Theme is persisted (`vite-ui-theme`) and can follow the OS preference.

### Responsive Navigation
- **Desktop:** 220px Notion-style collapsible sidebar, no top navbar.
- **Mobile:** floating frosted bottom dock, no sidebar.
- **Zen mode** (`/pomodoro` with an active timer) hides the sidebar, dock, and footer.

### Dashboard & Calendar
Quick Add, Today/Upcoming/Overdue/Completed filters, priority and quadrant chips, localized dates (`Intl.DateTimeFormat` with `ar-u-nu-latn` keeping Western digits in Arabic), borderless Week hairline grid, and a Split Month Mini-Calendar + Agenda with drag-and-drop rescheduling (`PATCH /api/scheduled-tasks/<id>/`).

### 3-Step Schedule Wizard
1. **Add Tasks** — free-form task entry with frequency (One-time/Daily/Regular) and deadlines.
2. **Prioritize** — interactive 2D Eisenhower priority canvas (Do First / Schedule / Delegate / Eliminate).
3. **Schedule** — 7-day or 30-day grid where you drag tasks into time slots and save (`POST /schedule/save/`).

### Cardless Pomodoro Zen Mode
A persistent timer across routes with 4 Web Audio chime presets (Soft Chime, Zen Bell, Digital Ping, Gentle Harp), live volume preview with debounced slider during drag, flexible rhythm presets (`25m/5m`, `45m/10m`, `60m/15m`), task linking, and session history stored server-side.

### Interactive Lessons
2×2 Visual Bento Showcase with in-place expanding playgrounds (SMART Goals, Eisenhower Matrix, Time Blocking, Flexible Pomodoro + movement reminder) — no Dialog modals; linear Previous/Next navigation mirrored for RTL. Plus an expanding General Productivity Tips accordion (Avoid Multitasking, Eat That Frog, 2-Minute Rule, Minimize Distractions) with `Why it works` and `Actionable Example` text.

### Security & Architecture
- SimpleJWT with access/refresh rotation and blacklist
- Google Sign-In (`@react-oauth/google`)
- IDOR protections and rate throttling
- SQLite WAL mode
- 37+ backend tests
- Single-container multi-stage `Dockerfile` + WhiteNoise

---

## Local Development

### Prerequisites
- Python 3.11+
- Node.js 18+
- npm

### Backend (Django)
```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp ../.env.example ../.env      # then edit values (never commit .env)
python manage.py migrate
python manage.py runserver
```
The API runs at `http://localhost:8000/api/`.

### Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
The app runs at `http://localhost:5173/`. Vite proxies `/api` requests to `http://localhost:8000` during development, so no CORS setup is needed locally.

### Environment Variables
Copy `.env.example` (repository root) to `.env`. Never commit real secrets.

| Variable | Purpose | Default |
|---|---|---|
| `SECRET_KEY` | Django signing key (required when `DEBUG=False`) | insecure dev key |
| `DEBUG` | Debug mode | `True` |
| `ALLOWED_HOSTS` | Comma-separated hostnames | `localhost,127.0.0.1` |
| `SQLITE_DB_PATH` | SQLite file location | `backend/db.sqlite3` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed origins (production) | empty |
| `CSRF_TRUSTED_ORIGINS` | Comma-separated trusted origins (production) | empty |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID verified by the backend | empty |
| `VITE_API_BASE_URL` | Frontend API base URL | `/api` |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth client ID used by the frontend | empty |

Google Sign-In is hidden automatically when `VITE_GOOGLE_CLIENT_ID` is not set, and the backend endpoint returns `501` when `GOOGLE_CLIENT_ID` is missing.

---

## Testing

```bash
cd backend
source venv/bin/activate   # Windows: venv\Scripts\activate
python manage.py test api
```

There are **37+ backend tests** covering auth, tasks, scheduled tasks, Pomodoro sessions, and schedule saving.

The frontend is verified with `npm run lint` (0 errors) and `npm run build` (production bundle succeeds).

## Project Structure

```
backend/   Django project (core settings, api app)
frontend/  React + Vite application
docs/media/ Captured screenshots and demo
.env.example   Environment variable template (copy to .env)
Dockerfile     Multi-stage production image
```

---

*Built with Django, DRF, React, Vite, and Tailwind CSS.*
