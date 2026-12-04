# OnlyTickets

> **See it. Feel it. Book it.**

**OnlyTickets** (built on the VENU engine) is an immersive, real-time 3D event discovery and ticket-booking platform for movies, sports, theatre, live concerts, comedy, and cultural experiences.

## Key Differentiator

Every bookable seat supports interactive **3D first-person seat visualization** powered by Three.js and React Three Fiber:

1. **Full Venue 3D Overview** — Orbit, pan, zoom, and jump across color-coded pricing tiers (`Platinum`, `Gold`, `Silver`, `General`) and seat availability (`Available`, `Held`, `Sold`).
2. **Individual Seat Inspection** — Click any available seat to inspect row, seat number, accessibility status, and pricing.
3. **First-Person Seat POV** — Smoothly fly the camera to eye level at that exact seat and drag or swipe to look around the stage or screen before booking.

## Architecture

```text
venu/
├── apps/
│   └── web/                      # Next.js 16 + React 19 + Three.js customer web app (26 routes)
├── services/
│   └── api/                      # FastAPI + Async SQLAlchemy 2 modular monolith backend
│       ├── app/api/v1/           # Auth, cities, categories, events, venues, schedules, bookings, payments, admin
│       ├── app/modules/          # Domain models, schemas & services (26 PostgreSQL tables)
│       ├── app/workers/          # Background unpaid seat-hold expiration worker
│       ├── migrations/           # Async Alembic migration environment
│       ├── tests/                # Pytest unit & FastAPI smoke test suite
│       └── seed.py               # Demo seed script (cities, categories, 200-seat venue, events)
├── packages/
│   ├── design-tokens/            # Color palette, Space Grotesk/Inter typography, spacing & seat tier tokens
│   ├── shared-types/             # Shared TypeScript DTO & API envelope definitions
│   ├── validation/               # Shared Zod validation schemas (+91 phone, password, seat holds)
│   └── venue-engine-core/        # Platform-agnostic 3D camera poses, lerp math & layout builder
├── docs/                         # Architecture ADRs, database ERD & 3D engine specification
├── docker-compose.yml            # PostgreSQL 16, Redis 7, MinIO & FastAPI containers
└── .env.example                  # Environment variable template
```

*Planned future workspaces: `apps/mobile/` (React Native + Expo) and `apps/admin/` (dedicated admin dashboard).*

## Quick Start

### Prerequisites
- **Node.js** 22+
- **Python** 3.13+
- **PostgreSQL** 16+ & **Redis** 7+ (or Docker)

### 1. Start Infrastructure (Optional via Docker)

```bash
cp .env.example .env
docker compose up -d postgres redis minio
```

### 2. Run the FastAPI Backend

```bash
cd services/api
python -m venv .venv
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt

# Optional: seed local PostgreSQL database with cities, events & 200-seat demo venue
python seed.py

# Start API server (http://localhost:8000/docs)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Run backend tests:

```bash
cd services/api
pytest -v
```

### 3. Run the Next.js Web App

```bash
cd apps/web
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (or jump straight into the 3D seat explorer at [http://localhost:3000/schedules/demo/venue](http://localhost:3000/schedules/demo/venue)).

Build for production:

```bash
cd apps/web
npm run build
```

## Design Direction

- **Background**: Deep Charcoal (`#0B0C0F`) & Elevated Surface (`#14161B` / `#1B1E25`)
- **Accents**: Electric Coral (`#FF6542`) & Electric Blue (`#6B8CFF`)
- **Typography**: `Space Grotesk` (display) & `Inter` (body)
- **Seat Tiers**: Platinum (`#A855F7`), Gold (`#D9AA43`), Silver (`#6B8CFF`), General (`#36B889`)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Web App | Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4 |
| 3D Engine | Three.js, React Three Fiber, Drei |
| State & Data | Zustand, TanStack Query, Zod |
| Backend API | FastAPI, Pydantic v2, Async SQLAlchemy 2, Alembic |
| Security | Argon2id (`argon2-cffi`), JWT (`python-jose`), Salted Phone OTP |
| Database & Cache | PostgreSQL, Redis, Row-level Locking (`SELECT ... FOR UPDATE`) |
| Payments | Razorpay Sandbox Integration |

## License

Proprietary — All rights reserved.
