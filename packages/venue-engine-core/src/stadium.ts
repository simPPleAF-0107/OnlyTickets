/**
 * Configurable circular concert stadium geometry & procedural seat layout generator.
 * Separated into architectural deck/aisle/stage metrics and per-seat transforms.
 */

import type { Vec3 } from './camera';
import type { ProceduralSeatNode, VenueSeatStatus } from './layout';

export type StadiumStageMode = 'CONCERT' | 'SPORTS';

export interface StadiumTierConfig {
  code: string;
  name: string;
  color: string;
  price: number;
  rows: string[];
  /** Number of rows is derived from rows.length when provided, else rowsPerTier. */
  seatsPerSectionPerRow?: number;
  innerRadius: number;
  rowSpacing: number;
  baseY: number;
  rowElevation: number;
  isVipFloor?: boolean;
}

export interface ConcertStadiumConfig {
  seed: number;
  mode: StadiumStageMode;
  stadiumRadius: number;
  stageRadius: number;
  catwalkLength: number;
  numTiers: number;
  rowsPerTier: number;
  seatsPerSection: number;
  numSections: number;
  aisleWidth: number;
  rowSpacing: number;
  seatWidth: number;
  seatDepth: number;
  tierElevation: number;
  openAir: boolean;
  tiers?: StadiumTierConfig[];
}

export interface StadiumDeckMetrics {
  code: string;
  name: string;
  color: string;
  price: number;
  innerRadius: number;
  outerRadius: number;
  baseY: number;
  topY: number;
  rowCount: number;
  rowSpacing: number;
  rowElevation: number;
  retainingWallHeight: number;
  isVipFloor: boolean;
  rows: Array<{
    rowLabel: string;
    radius: number;
    y: number;
  }>;
}

export interface StadiumSectorMetrics {
  index: number;
  name: string;
  code: string;
  startAngle: number;
  endAngle: number;
  midAngle: number;
}

export interface StadiumArchitectureMetrics {
  mode: StadiumStageMode;
  openAir: boolean;
  stadiumRadius: number;
  stageRadius: number;
  catwalkLength: number;
  roofInnerRadius: number;
  roofOuterRadius: number;
  roofHeight: number;
  aisleWidth: number;
  numSections: number;
  sectorAngles: StadiumSectorMetrics[];
  aisleCenterAngles: number[];
  decks: StadiumDeckMetrics[];
}

export const DEFAULT_STADIUM_TIERS: StadiumTierConfig[] = [
  {
    code: 'PLATINUM',
    name: 'VIP Pit',
    color: '#A855F7',
    price: 5000,
    rows: ['A', 'B'],
    seatsPerSectionPerRow: 10,
    innerRadius: 7.4,
    rowSpacing: 1.05,
    baseY: 0.25,
    rowElevation: 0.18,
    isVipFloor: true,
  },
  {
    code: 'GOLD',
    name: 'Gold Lower Bowl',
    color: '#D9AA43',
    price: 3500,
    rows: ['C', 'D', 'E', 'F'],
    seatsPerSectionPerRow: 9,
    innerRadius: 11.2,
    rowSpacing: 1.15,
    baseY: 1.5,
    rowElevation: 0.45,
  },
  {
    code: 'SILVER',
    name: 'Silver Middle Bowl',
    color: '#6B8CFF',
    price: 2000,
    rows: ['G', 'H', 'I', 'J'],
    seatsPerSectionPerRow: 10,
    innerRadius: 17.6,
    rowSpacing: 1.2,
    baseY: 4.3,
    rowElevation: 0.55,
  },
  {
    code: 'GENERAL',
    name: 'General Upper Bowl',
    color: '#36B889',
    price: 800,
    rows: ['K', 'L', 'M'],
    seatsPerSectionPerRow: 11,
    innerRadius: 24.4,
    rowSpacing: 1.25,
    baseY: 7.8,
    rowElevation: 0.65,
  },
];

export const DEFAULT_STADIUM_CONFIG: ConcertStadiumConfig = {
  seed: 108,
  mode: 'CONCERT',
  stadiumRadius: 31.5,
  stageRadius: 4.4,
  catwalkLength: 5.4,
  numTiers: 4,
  rowsPerTier: 3,
  seatsPerSection: 10,
  numSections: 4,
  aisleWidth: 2.2,
  rowSpacing: 1.15,
  seatWidth: 0.54,
  seatDepth: 0.5,
  tierElevation: 2.4,
  openAir: false,
  tiers: DEFAULT_STADIUM_TIERS,
};

const SECTOR_DIRECTION_NAMES = [
  { name: 'North', code: 'N' },
  { name: 'East', code: 'E' },
  { name: 'South', code: 'S' },
  { name: 'West', code: 'W' },
  { name: 'North-East', code: 'NE' },
  { name: 'South-East', code: 'SE' },
  { name: 'South-West', code: 'SW' },
  { name: 'North-West', code: 'NW' },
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

/** Merge partial config cleanly with production defaults. */
export function resolveStadiumConfig(
  overrides: Partial<ConcertStadiumConfig> = {},
): ConcertStadiumConfig {
  const merged: ConcertStadiumConfig = {
    ...DEFAULT_STADIUM_CONFIG,
    ...overrides,
  };
  if (!overrides.tiers) {
    const tierCount = Math.max(1, merged.numTiers);
    let nextRowCode = 65; // 'A'
    merged.tiers = Array.from({ length: tierCount }, (_, idx) => {
      const base = DEFAULT_STADIUM_TIERS[idx] ?? {
        code: `TIER_${idx + 1}`,
        name: `Upper Ring ${idx + 1}`,
        color: '#36B889',
        price: 750,
        rows: [],
        innerRadius: 7.4 + idx * 5.8,
        rowSpacing: merged.rowSpacing,
        baseY: 0.25 + idx * merged.tierElevation,
        rowElevation: 0.55,
      };
      const rowCount =
        overrides.rowsPerTier !== undefined
          ? Math.max(1, overrides.rowsPerTier)
          : base.rows.length || merged.rowsPerTier;
      const rows =
        overrides.rowsPerTier === undefined && base.rows.length > 0
          ? base.rows
          : Array.from({ length: rowCount }, () => String.fromCharCode(nextRowCode++));

      return {
        ...base,
        rows,
        rowSpacing: overrides.rowSpacing ?? base.rowSpacing,
        seatsPerSectionPerRow:
          overrides.seatsPerSection !== undefined
            ? overrides.seatsPerSection
            : base.seatsPerSectionPerRow,
      };
    });
  }
  return merged;
}

/**
 * Compute structural deck radii, row heights, and radial aisle geometry
 * shared by 3D stadium architecture and seat generators.
 */
export function getStadiumArchitectureMetrics(
  overrides: Partial<ConcertStadiumConfig> = {},
): StadiumArchitectureMetrics {
  const cfg = resolveStadiumConfig(overrides);
  const tierDefs = cfg.tiers ?? DEFAULT_STADIUM_TIERS;
  const sectorStep = (Math.PI * 2) / cfg.numSections;

  const sectorAngles: StadiumSectorMetrics[] = [];
  const aisleCenterAngles: number[] = [];

  for (let s = 0; s < cfg.numSections; s++) {
    const startAngle = s * sectorStep;
    const endAngle = (s + 1) * sectorStep;
    const dir = SECTOR_DIRECTION_NAMES[s] ?? {
      name: `Sector ${s + 1}`,
      code: `S${s + 1}`,
    };
    aisleCenterAngles.push(startAngle);
    sectorAngles.push({
      index: s,
      name: dir.name,
      code: dir.code,
      startAngle,
      endAngle,
      midAngle: (startAngle + endAngle) / 2,
    });
  }

  // In SPORTS mode, reserve inner field clearance so no deck overlaps pitch turf
  const minDeckInnerRadius = cfg.mode === 'SPORTS' ? Math.max(9.8, cfg.stageRadius + 5.0) : cfg.stageRadius + 2.4;
  let prevOuterRadius = 0;
  let prevTopY = 0;

  const decks: StadiumDeckMetrics[] = tierDefs.map((tier, idx) => {
    const rowSpacing = tier.rowSpacing || cfg.rowSpacing;
    const rowElev = tier.rowElevation || 0.45;
    const rowsList =
      tier.rows && tier.rows.length > 0
        ? tier.rows
        : Array.from({ length: cfg.rowsPerTier }, (_, r) =>
            String.fromCharCode(65 + idx * cfg.rowsPerTier + r),
          );

    const innerRadius =
      idx === 0
        ? Math.max(minDeckInnerRadius, tier.innerRadius)
        : Math.max(prevOuterRadius + 1.4, tier.innerRadius);

    const baseY =
      idx === 0
        ? cfg.mode === 'SPORTS'
          ? Math.max(0.9, tier.baseY)
          : tier.baseY
        : Math.max(prevTopY + cfg.tierElevation * 0.45, tier.baseY);

    const rows = rowsList.map((rowLabel, rowIdx) => ({
      rowLabel,
      radius: Number((innerRadius + rowIdx * rowSpacing + 0.55).toFixed(4)),
      y: Number((baseY + rowIdx * rowElev).toFixed(4)),
    }));

    const outerRadius = innerRadius + rowsList.length * rowSpacing + 0.6;
    const topY = baseY + Math.max(0, rowsList.length - 1) * rowElev + rowElev;
    const retainingWallHeight = idx === 0 ? baseY : Math.max(0.8, baseY - prevTopY + 0.4);

    prevOuterRadius = outerRadius;
    prevTopY = topY;

    return {
      code: tier.code,
      name: tier.name,
      color: tier.color,
      price: tier.price,
      innerRadius: Number(innerRadius.toFixed(3)),
      outerRadius: Number(outerRadius.toFixed(3)),
      baseY: Number(baseY.toFixed(3)),
      topY: Number(topY.toFixed(3)),
      rowCount: rowsList.length,
      rowSpacing,
      rowElevation: rowElev,
      retainingWallHeight: Number(retainingWallHeight.toFixed(3)),
      isVipFloor: Boolean(tier.isVipFloor) && cfg.mode === 'CONCERT',
      rows,
    };
  });

  const stadiumOuter = Math.max(cfg.stadiumRadius, prevOuterRadius + 2.4);

  return {
    mode: cfg.mode,
    openAir: cfg.openAir,
    stadiumRadius: Number(stadiumOuter.toFixed(2)),
    stageRadius: cfg.stageRadius,
    catwalkLength: cfg.mode === 'CONCERT' ? cfg.catwalkLength : 0,
    roofInnerRadius: cfg.openAir
      ? Number((stadiumOuter * 0.86).toFixed(2))
      : Number((stadiumOuter * 0.72).toFixed(2)),
    roofOuterRadius: Number((stadiumOuter + 1.8).toFixed(2)),
    roofHeight: Number((prevTopY + 6.5).toFixed(2)),
    aisleWidth: cfg.aisleWidth,
    numSections: cfg.numSections,
    sectorAngles,
    aisleCenterAngles,
    decks,
  };
}

export interface StadiumSeatNode extends ProceduralSeatNode {
  sectorCode: string;
  sectorName: string;
  tierCode: string;
  radius: number;
  azimuth: number;
}

/**
 * Generate individually addressable concert stadium seats (~520 seats default)
 * aligned radially on stepped architectural decks facing the stage/pitch.
 */
export function buildConcertStadiumSeats(
  overrides: Partial<ConcertStadiumConfig> = {},
): StadiumSeatNode[] {
  const cfg = resolveStadiumConfig(overrides);
  const metrics = getStadiumArchitectureMetrics(cfg);
  const rng = mulberry32(cfg.seed);
  const seats: StadiumSeatNode[] = [];
  const tierConfigs = cfg.tiers ?? DEFAULT_STADIUM_TIERS;

  // Center stage / pitch focal point
  const defaultTarget: Vec3 =
    cfg.mode === 'CONCERT' ? { x: 0, y: 2.2, z: 0 } : { x: 0, y: 1.0, z: 0 };

  metrics.decks.forEach((deck, deckIdx) => {
    const tierCfg = tierConfigs[deckIdx];
    const requestedPerSector = tierCfg?.seatsPerSectionPerRow ?? cfg.seatsPerSection;

    deck.rows.forEach((rowMeta) => {
      const r = rowMeta.radius;
      const y = rowMeta.y;

      // Angular aisle gap scales inversely with radius so physical aisle width remains constant
      const halfAisleAngle = Math.min(0.32, (cfg.aisleWidth * 0.5) / Math.max(2, r));

      metrics.sectorAngles.forEach((sector) => {
        // In SPORTS open-air end-zone stage mode, keep north sector open behind end-zone stage backdrop
        if (cfg.mode === 'SPORTS' && sector.code === 'N' && deckIdx === 0) {
          return;
        }

        const usableStart = sector.startAngle + halfAisleAngle;
        const usableEnd = sector.endAngle - halfAisleAngle;
        const usableArcAngle = Math.max(0.15, usableEnd - usableStart);
        const arcLength = usableArcAngle * r;

        // Guarantee physical separation between adjacent seats using seatWidth
        const minAngularStep = (cfg.seatWidth + 0.14) / r;
        const maxFittingSeats = Math.max(1, Math.floor(arcLength / (cfg.seatWidth + 0.14)) + 1);
        const seatCount = Math.min(requestedPerSector, maxFittingSeats);
        const angleStep =
          seatCount > 1 ? Math.max(minAngularStep, usableArcAngle / (seatCount - 1)) : 0;

        // Recenter if clamped step exceeds arc; keep symmetrical inside sector bounds
        const effectiveSpan = angleStep * Math.max(0, seatCount - 1);
        const sectorCenter = (usableStart + usableEnd) / 2;
        const firstTheta = seatCount > 1 ? sectorCenter - effectiveSpan / 2 : sectorCenter;

        for (let idx = 0; idx < seatCount; idx++) {
          const theta = firstTheta + idx * angleStep;

          // Skip catwalk corridor on VIP inner floor row A/B in front (South sector +Z)
          const x = r * Math.sin(theta);
          const z = r * Math.cos(theta);
          if (
            cfg.mode === 'CONCERT' &&
            deck.isVipFloor &&
            Math.abs(x) < 1.35 &&
            z > cfg.stageRadius &&
            z < cfg.stageRadius + cfg.catwalkLength + 1.2
          ) {
            continue;
          }

          // Yaw points seat forward (-Z local axis in Three.js) toward center stage
          const lookTarget = defaultTarget;
          const yaw = Math.atan2(x - lookTarget.x, z - lookTarget.z);

          const rand = rng();
          const status: VenueSeatStatus =
            rand < 0.12 ? 'SOLD' : rand < 0.17 ? 'HELD' : 'AVAILABLE';

          const seatNum = `${sector.code}${idx + 1}`;
          const sectionCode = `${deck.code}-${sector.code}`;

          seats.push({
            id: `${sectionCode}-${rowMeta.rowLabel}-${seatNum}`,
            section: sectionCode,
            sectionName: `${deck.name} · ${sector.name}`,
            tierCode: deck.code,
            sectorCode: sector.code,
            sectorName: sector.name,
            row: rowMeta.rowLabel,
            number: seatNum,
            position: [Number(x.toFixed(4)), Number(y.toFixed(4)), Number(z.toFixed(4))],
            rotation: [0, Number(yaw.toFixed(4)), 0],
            viewTarget: lookTarget,
            eyeHeight: 1.2,
            color: deck.color,
            price: deck.price,
            status,
            categoryName: deck.name,
            isAccessible: idx === 0 && (rowMeta.rowLabel === 'C' || rowMeta.rowLabel === 'G'),
            radius: r,
            azimuth: Number(theta.toFixed(4)),
          });
        }
      });
    });
  });

  return seats;
}
