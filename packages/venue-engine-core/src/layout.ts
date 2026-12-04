/** Procedural 3D venue seat coordinate builder shared across platforms. */

import type { Vec3 } from './camera';

export type VenueSeatStatus = 'AVAILABLE' | 'HELD' | 'SOLD';

export interface ProceduralSectionConfig {
  code: string;
  name: string;
  rows: string[];
  seatsPerRow: number[];
  color: string;
  price: number;
  startZ: number;
  baseY: number;
}

export interface ProceduralSeatNode {
  id: string;
  section: string;
  sectionName: string;
  row: string;
  number: string;
  position: [number, number, number];
  rotation: [number, number, number];
  viewTarget: Vec3;
  eyeHeight: number;
  color: string;
  price: number;
  status: VenueSeatStatus;
  categoryName: string;
  isAccessible: boolean;
}

export const DEMO_SECTIONS: ProceduralSectionConfig[] = [
  {
    code: 'PLATINUM',
    name: 'Platinum',
    rows: ['A', 'B', 'C'],
    seatsPerRow: [12, 14, 14],
    color: '#A855F7',
    price: 5000,
    startZ: -6,
    baseY: 0,
  },
  {
    code: 'GOLD',
    name: 'Gold',
    rows: ['D', 'E', 'F', 'G'],
    seatsPerRow: [14, 14, 14, 14],
    color: '#D9AA43',
    price: 3500,
    startZ: -3,
    baseY: 0.6,
  },
  {
    code: 'SILVER',
    name: 'Silver',
    rows: ['H', 'I', 'J', 'K'],
    seatsPerRow: [15, 15, 15, 15],
    color: '#6B8CFF',
    price: 2000,
    startZ: 1.5,
    baseY: 1.6,
  },
  {
    code: 'GENERAL',
    name: 'General',
    rows: ['L', 'M', 'N'],
    seatsPerRow: [15, 15, 14],
    color: '#36B889',
    price: 800,
    startZ: 5.5,
    baseY: 2.4,
  },
];

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generate deterministic stepped-auditorium seat transforms (~196 seats). */
export function buildAuditoriumSeats(
  seed = 42,
  viewTarget: Vec3 = { x: 0, y: 2.5, z: -9 },
): ProceduralSeatNode[] {
  const rng = mulberry32(seed);
  const seats: ProceduralSeatNode[] = [];

  for (const section of DEMO_SECTIONS) {
    section.rows.forEach((row, rowIdx) => {
      const count = section.seatsPerRow[rowIdx] ?? 14;
      const z = section.startZ + rowIdx * 1.1;
      const y = section.baseY + rowIdx * 0.2;
      const spacing = 0.6;
      const startX = -((count - 1) * spacing) / 2;

      for (let i = 0; i < count; i++) {
        const x = startX + i * spacing;
        const rand = rng();
        const status: VenueSeatStatus =
          rand < 0.15 ? 'SOLD' : rand < 0.2 ? 'HELD' : 'AVAILABLE';

        // Slightly yaw outer seats inward toward stage center for realistic sightlines
        const yaw = -Math.atan2(x, Math.max(1, z - viewTarget.z)) * 0.35;

        seats.push({
          id: `${section.code}-${row}-${i + 1}`,
          section: section.code,
          sectionName: section.name,
          row,
          number: String(i + 1),
          position: [Number(x.toFixed(4)), Number(y.toFixed(4)), Number(z.toFixed(4))],
          rotation: [0, Number(yaw.toFixed(4)), 0],
          viewTarget,
          eyeHeight: 1.2,
          color: section.color,
          price: section.price,
          status,
          categoryName: section.name,
          isAccessible: i === 0 && (row === 'L' || row === 'M'),
        });
      }
    });
  }

  return seats;
}
