"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { StadiumDeckMetrics, StadiumSectorMetrics } from "@venu/venue-engine-core";

interface SeatingTierProps {
  deck: StadiumDeckMetrics;
  deckIndex: number;
  sectors: StadiumSectorMetrics[];
  aisleWidth: number;
  mode: "CONCERT" | "SPORTS";
}

/**
 * Renders stepped architectural concrete seating decks split across radial aisles
 * with front retaining walls and subtle tier-coded parapet accent rails.
 */
export default function SeatingTier({
  deck,
  deckIndex,
  sectors,
  aisleWidth,
  mode,
}: SeatingTierProps) {
  const avgRadius = Math.max(4, (deck.innerRadius + deck.outerRadius) * 0.5);
  const halfAisleAngle = Math.min(0.3, (aisleWidth * 0.5) / avgRadius);

  const profilePoints = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    const bottomY = Math.max(0, deck.baseY - deck.retainingWallHeight);

    // Front vertical retaining wall base -> deck front lip
    pts.push(new THREE.Vector2(deck.innerRadius, bottomY));
    pts.push(new THREE.Vector2(deck.innerRadius, deck.baseY));

    // Stepped row treads & risers matching exact seat Y/radius
    deck.rows.forEach((row, idx) => {
      const treadStart = Math.max(deck.innerRadius, row.radius - deck.rowSpacing * 0.45);
      const treadEnd = Math.min(deck.outerRadius, row.radius + deck.rowSpacing * 0.55);
      pts.push(new THREE.Vector2(treadStart, row.y));
      pts.push(new THREE.Vector2(treadEnd, row.y));
      if (idx === deck.rows.length - 1) {
        // Rear parapet curb at outer deck edge
        pts.push(new THREE.Vector2(deck.outerRadius, row.y + 0.55));
        pts.push(new THREE.Vector2(deck.outerRadius + 0.25, row.y + 0.55));
        pts.push(new THREE.Vector2(deck.outerRadius + 0.25, bottomY));
        pts.push(new THREE.Vector2(deck.innerRadius, bottomY));
      }
    });

    return pts;
  }, [deck]);

  const deckColors = ["#272d3d", "#2f364a", "#363e54", "#3d465e"];
  const deckColor = deckColors[deckIndex] ?? "#333b4f";

  return (
    <group>
      {sectors.map((sector) => {
        if (mode === "SPORTS" && sector.code === "N" && deckIndex === 0) {
          return null;
        }
        const phiStart = sector.startAngle + halfAisleAngle;
        const phiLength = Math.max(0.18, sector.endAngle - sector.startAngle - halfAisleAngle * 2);

        return (
          <group key={`${deck.code}-${sector.code}`}>
            {/* Concrete stepped bowl wedge */}
            <mesh receiveShadow castShadow>
              <latheGeometry args={[profilePoints, 16, phiStart, phiLength]} />
              <meshStandardMaterial
                color={deckColor}
                roughness={0.86}
                metalness={0.1}
                side={THREE.DoubleSide}
              />
            </mesh>

            {/* Front tier retaining-wall architectural light strip */}
            {!deck.isVipFloor && (
              <mesh position={[0, deck.baseY + 0.04, 0]}>
                <cylinderGeometry
                  args={[
                    deck.innerRadius - 0.02,
                    deck.innerRadius - 0.02,
                    0.08,
                    16,
                    1,
                    true,
                    phiStart,
                    phiLength,
                  ]}
                />
                <meshStandardMaterial
                  color={deck.color}
                  emissive={deck.color}
                  emissiveIntensity={0.45}
                  roughness={0.4}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}
