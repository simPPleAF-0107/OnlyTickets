import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAuditoriumSeats } from '../dist/layout.js';
import {
  computeSeatPovPose,
  clampPovPose,
  STADIUM_CAMERA_PRESETS,
} from '../dist/camera.js';
import {
  buildConcertStadiumSeats,
  getStadiumArchitectureMetrics,
  DEFAULT_STADIUM_CONFIG,
} from '../dist/stadium.js';

test('legacy buildAuditoriumSeats preserves exact 200 cinema seats baseline', () => {
  const seats = buildAuditoriumSeats();
  assert.equal(seats.length, 200);
  const ids = new Set(seats.map((s) => s.id));
  assert.equal(ids.size, 200);
  assert.ok(seats.every((s) => typeof s.eyeHeight === 'number' && s.eyeHeight === 1.2));
});

test('buildConcertStadiumSeats generates 400-600 unique, radially oriented CONCERT seats across 4 tiers and 4 sectors', () => {
  const metrics = getStadiumArchitectureMetrics({ mode: 'CONCERT' });
  const seats = buildConcertStadiumSeats({ mode: 'CONCERT' });

  assert.ok(
    seats.length >= 400 && seats.length <= 600,
    `Expected 400-600 stadium seats, got ${seats.length}`,
  );

  // Unique IDs and (section, row, number) tuples
  const ids = new Set(seats.map((s) => s.id));
  assert.equal(ids.size, seats.length, 'Every seat ID must be unique');

  // All 4 tiers and all 4 sectors populated
  const tierCodes = new Set(seats.map((s) => s.tierCode));
  const sectorCodes = new Set(seats.map((s) => s.sectorCode));
  assert.deepEqual([...tierCodes].sort(), ['GENERAL', 'GOLD', 'PLATINUM', 'SILVER']);
  assert.equal(sectorCodes.size, DEFAULT_STADIUM_CONFIG.numSections);

  // Elevation rises monotonically by deck and row, and seats clear stage radius + catwalk
  for (const seat of seats) {
    const [x, y, z] = seat.position;
    const radialDist = Math.hypot(x, z);
    assert.ok(
      radialDist > metrics.stageRadius + 1.0,
      `Seat ${seat.id} at r=${radialDist} violates stage radius ${metrics.stageRadius}`,
    );

    if (seat.tierCode === 'PLATINUM' && z > metrics.stageRadius && z < metrics.stageRadius + metrics.catwalkLength + 1.0) {
      assert.ok(Math.abs(x) >= 1.35, `VIP seat ${seat.id} collides with catwalk corridor`);
    }

    // Check facing yaw points (-Z local forward) toward center (0, y, 0)
    const expectedYaw = Math.atan2(x, z);
    assert.ok(Math.abs(seat.rotation[1] - expectedYaw) < 0.01, `Seat ${seat.id} yaw mismatch`);
  }

  // Verify adjacent seats in the same tier/row/sector have at least seatWidth spacing
  // and adjacent sectors respect physical aisle gaps
  const byRow = new Map();
  for (const s of seats) {
    const key = `${s.tierCode}:${s.row}`;
    if (!byRow.has(key)) byRow.set(key, []);
    byRow.get(key).push(s);
  }

  for (const [rowKey, rowSeats] of byRow.entries()) {
    const sorted = [...rowSeats].sort((a, b) => a.azimuth - b.azimuth);
    for (let i = 1; i < sorted.length; i++) {
      const prev = sorted[i - 1];
      const curr = sorted[i];
      const dx = curr.position[0] - prev.position[0];
      const dz = curr.position[2] - prev.position[2];
      const chordDist = Math.hypot(dx, dz);

      if (curr.sectorCode === prev.sectorCode) {
        assert.ok(
          chordDist >= DEFAULT_STADIUM_CONFIG.seatWidth - 0.02,
          `Intra-sector seats overlap in ${rowKey}: ${chordDist.toFixed(3)}m`,
        );
      } else {
        assert.ok(
          chordDist >= metrics.aisleWidth * 0.75,
          `Inter-sector aisle gap too small in ${rowKey}: ${chordDist.toFixed(3)}m`,
        );
      }
    }
  }
});

test('buildConcertStadiumSeats supports SPORTS open-air mode with inner pitch clearance', () => {
  const metrics = getStadiumArchitectureMetrics({ mode: 'SPORTS', openAir: true });
  const seats = buildConcertStadiumSeats({ mode: 'SPORTS', openAir: true });

  assert.equal(metrics.mode, 'SPORTS');
  assert.equal(metrics.openAir, true);
  assert.ok(metrics.roofInnerRadius > metrics.stadiumRadius * 0.6);
  assert.ok(seats.length >= 380 && seats.length <= 600, `Expected 380-600 SPORTS seats, got ${seats.length}`);

  // All seats stay outside central sports pitch zone
  for (const seat of seats) {
    const r = Math.hypot(seat.position[0], seat.position[2]);
    assert.ok(r >= 9.5, `SPORTS seat ${seat.id} encroaches pitch radius: ${r}`);
  }
});

test('STADIUM_CAMERA_PRESETS and POV clamping provide collision-safe eye coordinates', () => {
  const expectedKeys = [
    'OVERVIEW',
    'TOP_VIEW',
    'CENTRAL_STAGE',
    'VIP_PIT',
    'LOWER_BOWL',
    'MIDDLE_BOWL',
    'UPPER_BOWL',
    'OPEN_AIR',
  ];
  for (const key of expectedKeys) {
    assert.ok(STADIUM_CAMERA_PRESETS[key], `Missing camera preset ${key}`);
  }

  const lowPose = clampPovPose(computeSeatPovPose({ x: 12, y: -0.6, z: 4 }, { x: 0, y: 2.2, z: 0 }));
  assert.ok(lowPose.position.y >= 0.85, 'POV Y must clamp above concrete floor plane');

  const upperSeat = buildConcertStadiumSeats().find((s) => s.tierCode === 'GENERAL');
  assert.ok(upperSeat);
  const pov = clampPovPose(
    computeSeatPovPose(
      { x: upperSeat.position[0], y: upperSeat.position[1], z: upperSeat.position[2] },
      upperSeat.viewTarget,
      upperSeat.eyeHeight,
    ),
  );
  assert.equal(Number(pov.position.y.toFixed(3)), Number((upperSeat.position[1] + 1.2).toFixed(3)));
  assert.ok(pov.fov >= 45 && pov.fov <= 85);
});

test('architectural deck metrics preserve monotonic elevation and configurable parameters', () => {
  const defaultMetrics = getStadiumArchitectureMetrics();
  assert.equal(defaultMetrics.decks.length, 4);
  for (let i = 1; i < defaultMetrics.decks.length; i++) {
    assert.ok(
      defaultMetrics.decks[i].baseY > defaultMetrics.decks[i - 1].baseY,
      `Deck ${defaultMetrics.decks[i].code} baseY should rise above ${defaultMetrics.decks[i - 1].code}`,
    );
  }
  for (const deck of defaultMetrics.decks) {
    for (let r = 1; r < deck.rows.length; r++) {
      assert.ok(deck.rows[r].y > deck.rows[r - 1].y, `Row ${deck.rows[r].rowLabel} should rise above prior row`);
      assert.ok(deck.rows[r].radius > deck.rows[r - 1].radius, `Row ${deck.rows[r].rowLabel} radius should expand outward`);
    }
  }

  const customMetrics = getStadiumArchitectureMetrics({
    numSections: 6,
    stageRadius: 5.5,
    aisleWidth: 3.0,
    openAir: true,
  });
  assert.equal(customMetrics.numSections, 6);
  assert.equal(customMetrics.sectorAngles.length, 6);
  assert.equal(customMetrics.stageRadius, 5.5);
  assert.equal(customMetrics.aisleWidth, 3.0);
  const customSeats = buildConcertStadiumSeats({ numSections: 6, numTiers: 2, rowsPerTier: 2, seatsPerSection: 6 });
  assert.ok(customSeats.length > 0 && customSeats.length <= 6 * 4 * 6);
});
