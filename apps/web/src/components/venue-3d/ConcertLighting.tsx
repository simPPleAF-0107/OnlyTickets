"use client";

import type { StadiumArchitectureMetrics } from "@venu/venue-engine-core";

interface ConcertLightingProps {
  metrics: StadiumArchitectureMetrics;
}

/**
 * Suspended 360-degree lighting truss rig, line-array PA speaker hangs,
 * soft volumetric light cones, and perimeter stadium floodlights for open-air mode.
 */
export default function ConcertLighting({ metrics }: ConcertLightingProps) {
  const { stageRadius, roofHeight, roofInnerRadius, mode, openAir } = metrics;
  const rigY = Math.min(roofHeight - 2.2, 11.2);
  const rigRadius = Math.max(stageRadius * 1.15, 5.2);

  return (
    <group>
      {/* Balanced architectural stadium fill + key lighting */}
      <ambientLight intensity={openAir ? 0.62 : 0.48} color={openAir ? "#c7d8fa" : "#b4c3eb"} />
      <hemisphereLight
        args={[openAir ? "#6f95e6" : "#425596", "#161a26", openAir ? 0.92 : 0.72]}
      />
      <directionalLight
        position={[22, 42, 24]}
        intensity={openAir ? 1.35 : 1.05}
        color="#f8fafc"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-18, 24, -18]} intensity={0.45} color="#93c5fd" />

      {mode === "CONCERT" ? (
        <>
          <pointLight position={[0, rigY - 1.0, 0]} intensity={2.1} color="#a855f7" distance={42} />
          <pointLight position={[0, 4.5, stageRadius + 3]} intensity={1.4} color="#FF6542" distance={30} />

          {/* Suspended central circular truss lighting halo */}
          <group position={[0, rigY, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[rigRadius, 0.16, 10, 36]} />
              <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.22} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.18, 0]}>
              <torusGeometry args={[rigRadius, 0.06, 8, 36]} />
              <meshStandardMaterial color="#FF6542" emissive="#FF6542" emissiveIntensity={1.2} />
            </mesh>
            {/* Upper catenary spider hub ring connecting vertical cables & roof spokes */}
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, roofHeight - rigY, 0]}>
              <torusGeometry args={[rigRadius, 0.08, 8, 36]} />
              <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
            </mesh>

            {/* 4 Speaker line-array clusters + volumetric beam cones */}
            {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((theta, idx) => (
              <group key={`rig-${idx}`} rotation={[0, theta, 0]}>
                {/* Suspension wire up to overhead catenary hub */}
                <mesh position={[0, (roofHeight - rigY) * 0.5, rigRadius]}>
                  <cylinderGeometry args={[0.04, 0.04, Math.max(1, roofHeight - rigY), 6]} />
                  <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.2} />
                </mesh>

                {/* Radial roof tension catenary span from lighting hub out to roof oculus ring */}
                <mesh position={[0, roofHeight - rigY, (rigRadius + roofInnerRadius) * 0.5]}>
                  <boxGeometry args={[0.08, 0.08, Math.max(2, roofInnerRadius - rigRadius)]} />
                  <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
                </mesh>

                {/* Curved PA speaker array */}
                <mesh position={[0, -1.0, rigRadius + 0.6]} rotation={[0.25, 0, 0]}>
                  <boxGeometry args={[1.1, 1.8, 0.75]} />
                  <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.4} />
                </mesh>

                {/* Subtle downward stage light beam cone (non-raycastable so seats remain clickable) */}
                <mesh
                  position={[0, -rigY * 0.42, rigRadius * 0.48]}
                  rotation={[-0.32, 0, 0]}
                  raycast={() => null}
                >
                  <coneGeometry args={[2.8, rigY * 0.78, 16, 1, true]} />
                  <meshBasicMaterial
                    color={idx % 2 === 0 ? "#a855f7" : "#38bdf8"}
                    transparent
                    opacity={0.055}
                    depthWrite={false}
                  />
                </mesh>
              </group>
            ))}
          </group>
        </>
      ) : (
        <pointLight position={[0, 14, 0]} intensity={1.8} color="#e2e8f0" distance={55} />
      )}

      {/* Perimeter stadium floodlight banks around inner tension ring */}
      {[Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75].map((theta, idx) => {
        const r = Math.max(12, roofInnerRadius - 0.5);
        return (
          <group
            key={`flood-${idx}`}
            position={[r * Math.sin(theta), roofHeight - 0.3, r * Math.cos(theta)]}
            rotation={[0.45, theta, 0]}
          >
            <mesh>
              <boxGeometry args={[2.4, 0.9, 0.35]} />
              <meshStandardMaterial
                color="#e2e8f0"
                emissive="#ffffff"
                emissiveIntensity={openAir ? 1.8 : 1.1}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
