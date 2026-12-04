# VENU — Architecture Decision Records

## ADR-001: Modular Monolith over Microservices
**Status**: Accepted  
**Date**: 2026-11-22

### Context
VENU needs a backend architecture that supports multiple service domains (auth, events, venues, bookings, payments) while remaining manageable for a small team.

### Decision
Use a modular monolith with clearly separated internal modules rather than deploying independent microservices.

### Rationale
- Single deployment unit reduces DevOps complexity
- Shared database with proper module boundaries
- Easier debugging and local development
- Modules can be extracted to services later if needed
- No distributed transaction overhead

---

## ADR-002: PostgreSQL Row-Level Locking for Seat Reservation
**Status**: Accepted  
**Date**: 2026-11-22

### Context
Concurrent seat booking is the most critical correctness requirement. Two users must never successfully book the same seat.

### Decision
Use `SELECT ... FOR UPDATE` with consistent ordering to lock seat inventory rows atomically within a database transaction.

### Rationale
- Database-level guarantees are stronger than application-level locks
- PostgreSQL's MVCC handles concurrent access efficiently
- Consistent lock ordering prevents deadlocks
- No external distributed lock service required

---

## ADR-003: Real-Time 3D Rendering over Static Panoramas
**Status**: Accepted  
**Date**: 2026-11-22

### Context
The seat preview feature can use pre-captured 360° photos or a fully rendered 3D environment.

### Decision
Use fully rendered real-time 3D venues with Three.js/React Three Fiber. Each seat has its own camera transform in the shared 3D scene.

### Rationale
- Consistent geometry across all seats
- No per-seat photography pipeline
- Arbitrary camera placement
- Venue model updates propagate automatically
- Interactive exploration (zoom, pan, rotate)

### Trade-offs
- Requires 3D modeling expertise
- GPU performance varies across devices
- Not photorealistic without significant asset work

---

## ADR-004: Shared Venue Engine Core
**Status**: Accepted  
**Date**: 2026-11-22

### Context
Both web (Three.js/WebGL) and mobile (Expo GL) need 3D venue visualization.

### Decision
Create a platform-agnostic `venue-engine-core` package containing camera math, seat transforms, and state management. Platform-specific renderers consume this core.

### Rationale
- Single source of truth for camera calculations
- Consistent seat selection logic
- Independent renderer implementations
- Testable without rendering context

---

## ADR-005: pnpm Monorepo
**Status**: Accepted  
**Date**: 2026-11-22

### Context
The project has multiple applications (web, mobile, admin) and shared packages.

### Decision
Use pnpm workspaces in a single repository.

### Rationale
- Shared dependencies are deduplicated
- Internal packages are linked automatically
- Single version control history
- Atomic cross-package changes
- Simpler CI/CD configuration
