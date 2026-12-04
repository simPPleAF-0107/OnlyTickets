# VENU

> **See it. Feel it. Book it.**

An immersive, real-time 3D event discovery and ticket-booking platform.

## ✨ Key Feature

Every bookable seat has an interactive 3D first-person view — explore what the venue looks like from your exact seat before purchasing a ticket.

## 🏗️ Architecture

```
venu/
├── apps/
│   ├── web/          # Next.js 15 customer web app
│   ├── mobile/       # React Native + Expo mobile app
│   └── admin/        # Next.js admin portal
├── services/
│   └── api/          # FastAPI backend
├── packages/
│   ├── design-tokens/   # Shared design tokens
│   ├── design-system/   # Shared UI components
│   ├── shared-types/    # TypeScript type definitions
│   ├── api-client/      # API client library
│   ├── venue-engine-core/  # 3D venue math & data
│   └── validation/      # Shared validation schemas
├── assets/
│   └── venue-models/    # Blender source & GLB exports
└── docs/                # Architecture documentation
```

## 🚀 Quick Start

### Prerequisites
- Node.js 22+
- pnpm 9+
- Python 3.13+
- PostgreSQL 16+ (or Docker)
- Redis 7+ (or Docker)

### Development

```bash
# Install dependencies
pnpm install

# Start infrastructure (requires Docker)
docker compose up -d postgres redis

# Start the backend
pnpm dev:api

# Start the web app
pnpm dev:web

# Start the admin portal
pnpm dev:admin
```

## 🎨 Design

- **Background**: Deep charcoal (#0B0C0F)
- **Accent**: Electric coral (#FF6542) + Electric blue (#6B8CFF)
- **Typography**: Space Grotesk (display) + Inter (body)
- **Style**: Cinematic · Premium · Immersive

## 📋 Tech Stack

| Layer | Technology |
|-------|-----------|
| Web | Next.js 15, React 19, TypeScript |
| Mobile | React Native, Expo |
| 3D | Three.js, React Three Fiber |
| Backend | FastAPI, SQLAlchemy 2 |
| Database | PostgreSQL 16 |
| Cache | Redis 7 |
| Payments | Razorpay |

## 📄 License

Proprietary — All rights reserved.
