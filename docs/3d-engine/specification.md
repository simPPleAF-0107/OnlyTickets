# VENU — 3D Venue Engine Specification

## Coordinate System

| Axis | Direction | Unit |
|------|-----------|------|
| X | Horizontal width | Meters |
| Y | Vertical height | Meters |
| Z | Depth (audience → stage) | Meters |

**Origin**: Center of the stage/screen at floor level.

## Camera States

```mermaid
stateDiagram-v2
    [*] --> OVERVIEW
    OVERVIEW --> SECTION_FOCUS : Click section
    OVERVIEW --> SEAT_SELECTED : Click seat
    SECTION_FOCUS --> OVERVIEW : Back
    SECTION_FOCUS --> SEAT_SELECTED : Click seat
    SEAT_SELECTED --> POV_TRANSITION : View from seat
    SEAT_SELECTED --> OVERVIEW : Back
    POV_TRANSITION --> POV_ACTIVE : Transition complete
    POV_ACTIVE --> RETURN_TRANSITION : Back
    RETURN_TRANSITION --> OVERVIEW : Transition complete
```

## Camera Configuration

### Overview Camera
```json
{
  "position": { "x": 0, "y": 25, "z": 15 },
  "target": { "x": 0, "y": 0, "z": -5 },
  "fov": 60,
  "near": 0.1,
  "far": 200
}
```

### POV Camera
```json
{
  "position": "seat.position + (0, seat.eyeHeight, 0)",
  "target": "seat.viewTarget",
  "fov": 70,
  "pitchLimits": { "min": -45, "max": 60 },
  "dampingFactor": 0.08
}
```

## Seat Transform

Each seat defines:
```typescript
interface SeatTransform {
  id: string;
  sectionId: string;
  row: string;
  number: string;
  position: Vector3;    // World position of seat center
  rotation: Euler3;     // Seat orientation
  eyeHeight: number;    // Height above seat for camera (default 1.2m)
  viewTarget: Vector3;  // Default look-at target (usually stage center)
  categoryId: string;   // Pricing category
  isAccessible: boolean;
}
```

## Rendering Requirements

### Instanced Geometry
- Group seats by section/category
- Use `THREE.InstancedMesh` for identical seat geometry
- Update instance matrices for position/rotation
- Update instance colors for category/status

### Performance Budgets
| Metric | Desktop Target | Mobile Target |
|--------|---------------|---------------|
| FPS | 60 | 30-60 |
| Draw calls | < 50 | < 30 |
| Triangles | < 500K | < 200K |
| Texture memory | < 128MB | < 64MB |
| GLB load time | < 3s | < 5s |

### LOD Strategy
| Distance | Detail Level |
|----------|-------------|
| < 10m | Full seat geometry |
| 10-30m | Simplified seats |
| > 30m | Color blocks |

## Seat Visual States

| State | Color | Opacity | Outline |
|-------|-------|---------|---------|
| Available | Category color | 1.0 | None |
| Hovered | Category color (bright) | 1.0 | White glow |
| Selected | Coral (#FF6542) | 1.0 | Coral glow |
| Held | Warning (#E7B451) | 0.6 | None |
| Sold | Grey (#555861) | 0.4 | None |
| Blocked | Grey (#555861) | 0.3 | None |
| Accessible | Category color | 1.0 | Accessibility icon |

## Demo Venue: VENU Cinema (200 seats)

### Layout
```
         ┌──────────────────────────────┐
         │          SCREEN              │
         └──────────────────────────────┘

   ╔══════════════════════════════════════╗
   ║  PLATINUM (Rows A-C, 40 seats)      ║
   ║  A: 1-14  B: 1-14  C: 1-12         ║
   ╠══════════════════════════════════════╣
   ║  GOLD (Rows D-G, 56 seats)          ║
   ║  D: 1-14  E: 1-14  F: 1-14  G: 1-14║
   ╠══════════════════════════════════════╣
   ║  SILVER (Rows H-K, 60 seats)        ║
   ║  H: 1-15  I: 1-15  J: 1-15  K: 1-15║
   ╠══════════════════════════════════════╣
   ║  GENERAL (Rows L-N, 44 seats)       ║
   ║  L: 1-15  M: 1-15  N: 1-14         ║
   ╚══════════════════════════════════════╝
```

### Section Geometry
- Each row is a gentle arc (5° curve radius)
- Rows are elevated progressively (stadium seating)
- Row spacing: 1.0m depth, 0.15m height increment
- Seat spacing: 0.6m center-to-center
- Aisle gaps at seats 7-8 (center aisle)
