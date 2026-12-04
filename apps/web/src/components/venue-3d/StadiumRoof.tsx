"use client";

import * as THREE from "three";
import type { StadiumArchitectureMetrics } from "@venu/venue-engine-core";

interface StadiumRoofProps {
  metrics: StadiumArchitectureMetrics;
}

/**
 * Radial steel cantilever roof trusses, compression/tension ring beams,
 * and retractable translucent canopy with open-air center aperture control.
 */
export default function StadiumRoof({ metrics }: StadiumRoofProps) {
  const { roofInnerRadius, roofOuterRadius, roofHeight, openAir } = metrics;
  const numTrusses = 16;
  const spanLength = Math.max(2, roofOuterRadius - roofInnerRadius);
  const midRadius = (roofInnerRadius + roofOuterRadius) * 0.5;

  return (
    <group position={[0, roofHeight, 0]}>
      {/* Outer steel compression ring beam */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[roofOuterRadius, 0.36, 10, 48]} />
        <meshStandardMaterial color="#2a3142" metalness={0.78} roughness={0.32} />
      </mesh>

      {/* Inner steel tension ring around oculus */}
      <mesh position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[roofInnerRadius, 0.24, 10, 48]} />
        <meshStandardMaterial color="#374151" metalness={0.82} roughness={0.28} />
      </mesh>

      {/* Semi-translucent architectural PTFE roof canopy */}
      <mesh position={[0, 0.55, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <ringGeometry args={[roofInnerRadius, roofOuterRadius, 48]} />
        <meshStandardMaterial
          color={openAir ? "#2a384e" : "#252f44"}
          transparent
          opacity={openAir ? 0.36 : 0.56}
          roughness={0.45}
          metalness={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Radial cantilever roof trusses */}
      {Array.from({ length: numTrusses }).map((_, idx) => {
        const theta = (idx / numTrusses) * Math.PI * 2;
        return (
          <group key={`truss-${idx}`} rotation={[0, theta, 0]} raycast={() => null}>
            <mesh position={[0, 0.45, midRadius]} rotation={[-0.08, 0, 0]} raycast={() => null}>
              <boxGeometry args={[0.32, 0.56, spanLength]} />
              <meshStandardMaterial color="#404c66" metalness={0.75} roughness={0.35} />
            </mesh>
            {/* Truss underside tie chord */}
            <mesh position={[0, -0.05, midRadius]} rotation={[0.04, 0, 0]} raycast={() => null}>
              <boxGeometry args={[0.16, 0.18, spanLength]} />
              <meshStandardMaterial color="#313b52" metalness={0.8} roughness={0.3} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
