"use client";

import * as THREE from "three";
import type { StadiumArchitectureMetrics } from "@venu/venue-engine-core";

interface StadiumStructureProps {
  metrics: StadiumArchitectureMetrics;
}

/**
 * Stadium architectural shell: floor slab, concourse walkways, radial staircases,
 * vomitory entrance portals, low-profile guardrails, and perimeter structural buttresses.
 */
export default function StadiumStructure({ metrics }: StadiumStructureProps) {
  const { stadiumRadius, roofHeight, decks, aisleCenterAngles } = metrics;
  const topDeck = decks[decks.length - 1];
  const outerWallHeight = (topDeck?.topY ?? 10.5) + 1.8;
  const numButtresses = 16;

  return (
    <group>
      {/* Main arena floor slab */}
      <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[stadiumRadius + 5.5, 64]} />
        <meshStandardMaterial color="#141822" roughness={0.9} metalness={0.06} />
      </mesh>

      {/* Architectural outer structural facade bowl wall */}
      <mesh position={[0, outerWallHeight * 0.5, 0]} receiveShadow raycast={() => null}>
        <cylinderGeometry args={[stadiumRadius + 0.8, stadiumRadius + 1.2, outerWallHeight, 48, 1, true]} />
        <meshStandardMaterial color="#23293a" roughness={0.78} metalness={0.22} side={THREE.DoubleSide} />
      </mesh>

      {/* Perimeter upper concourse ring cap */}
      <mesh position={[0, outerWallHeight, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow raycast={() => null}>
        <ringGeometry args={[stadiumRadius - 0.6, stadiumRadius + 1.2, 48]} />
        <meshStandardMaterial color="#2f374c" roughness={0.68} metalness={0.25} side={THREE.DoubleSide} />
      </mesh>

      {/* 16 vertical architectural steel/concrete buttress columns */}
      {Array.from({ length: numButtresses }).map((_, idx) => {
        const theta = (idx / numButtresses) * Math.PI * 2 + Math.PI / numButtresses;
        const r = stadiumRadius + 1.05;
        const x = r * Math.sin(theta);
        const z = r * Math.cos(theta);
        return (
          <mesh
            key={`buttress-${idx}`}
            position={[x, roofHeight * 0.5, z]}
            rotation={[0, theta, 0]}
            castShadow
            receiveShadow
            raycast={() => null}
          >
            <boxGeometry args={[0.7, roofHeight, 0.95]} />
            <meshStandardMaterial color="#353e54" roughness={0.55} metalness={0.45} />
          </mesh>
        );
      })}

      {/* Concourse rings & low safety guardrails between decks */}
      {decks.map((deck, idx) => {
        if (idx === 0) return null;
        const prevOuter = decks[idx - 1]?.outerRadius ?? deck.innerRadius - 1.5;
        const walkwayInner = Math.max(4, prevOuter + 0.05);
        const walkwayOuter = Math.max(walkwayInner + 0.3, deck.innerRadius);
        return (
          <group key={`concourse-${deck.code}`}>
            {/* Intermediate concrete concourse deck */}
            <mesh position={[0, deck.baseY - 0.55, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <ringGeometry args={[walkwayInner, walkwayOuter + 0.15, 48]} />
              <meshStandardMaterial color="#242a3b" roughness={0.84} side={THREE.DoubleSide} />
            </mesh>
            {/* Low glass + brushed steel guardrail keeping seat POV unobstructed */}
            <mesh position={[0, deck.baseY + 0.32, 0]} raycast={() => null}>
              <cylinderGeometry
                args={[deck.innerRadius + 0.05, deck.innerRadius + 0.05, 0.42, 48, 1, true]}
              />
              <meshStandardMaterial
                color="#cbd5e1"
                transparent
                opacity={0.22}
                roughness={0.2}
                metalness={0.7}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        );
      })}

      {/* Radial staircases, physical aisle walkways & vomitory entrance portals */}
      {aisleCenterAngles.map((theta, idx) => {
        const portalRadius = decks[1]?.outerRadius ? decks[1].outerRadius + 0.8 : 16.5;
        const portalY = decks[2]?.baseY ? decks[2].baseY - 0.15 : 4.1;
        const upperPortalRadius = decks[2]?.outerRadius ? decks[2].outerRadius + 0.8 : 22.8;
        const upperPortalY = decks[3]?.baseY ? decks[3].baseY - 0.15 : 7.6;

        return (
          <group key={`aisle-${idx}`} rotation={[0, theta, 0]}>
            {/* Stepped radial aisle stairs per non-floor deck */}
            {decks.map((deck) =>
              deck.rows.map((row, rIdx) => (
                <mesh
                  key={`step-${deck.code}-${rIdx}`}
                  position={[0, row.y - 0.12, row.radius]}
                  receiveShadow
                >
                  <boxGeometry args={[metrics.aisleWidth * 0.62, 0.16, deck.rowSpacing * 0.92]} />
                  <meshStandardMaterial color="#2a3040" roughness={0.82} />
                </mesh>
              )),
            )}

            {/* Vomitory lower concourse entrance portal */}
            <group position={[0, portalY, portalRadius]}>
              <mesh>
                <boxGeometry args={[2.2, 2.2, 1.4]} />
                <meshStandardMaterial color="#0b0c12" roughness={0.95} />
              </mesh>
              <mesh position={[0, 1.15, -0.72]}>
                <boxGeometry args={[2.35, 0.12, 0.18]} />
                <meshStandardMaterial color="#FF6542" emissive="#FF6542" emissiveIntensity={1.2} />
              </mesh>
            </group>

            {/* Vomitory upper concourse entrance portal */}
            <group position={[0, upperPortalY, upperPortalRadius]}>
              <mesh>
                <boxGeometry args={[2.2, 2.2, 1.4]} />
                <meshStandardMaterial color="#0b0c12" roughness={0.95} />
              </mesh>
              <mesh position={[0, 1.15, -0.72]}>
                <boxGeometry args={[2.35, 0.12, 0.18]} />
                <meshStandardMaterial color="#6B8CFF" emissive="#6B8CFF" emissiveIntensity={1.1} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}
