"use client";

import { Html } from "@react-three/drei";
import type { StadiumStageMode } from "@venu/venue-engine-core";

interface StageGeometryProps {
  mode: StadiumStageMode;
  stageRadius: number;
  catwalkLength: number;
}

/**
 * Modular 3D stage architecture:
 * - CONCERT: Central 360-degree elevated circular stage, catwalk thrust,
 *   360-degree overhead LED screens, access stairs & monitor stations.
 * - SPORTS: Open-air turf pitch, white field markings, perimeter LED ribbon,
 *   and North (-Z) end-zone ceremonial/concert stage.
 */
export default function StageGeometry({
  mode,
  stageRadius,
  catwalkLength,
}: StageGeometryProps) {
  if (mode === "SPORTS") {
    return (
      <group>
        {/* Emerald pitch oval */}
        <mesh position={[0, -0.02, 0]} receiveShadow>
          <cylinderGeometry args={[9.4, 9.4, 0.16, 48]} />
          <meshStandardMaterial color="#154728" roughness={0.85} metalness={0.05} />
        </mesh>

        {/* Subtle mowed turf stripes */}
        {[-6, -3, 0, 3, 6].map((zOffset) => (
          <mesh key={zOffset} position={[0, 0.065, zOffset]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[12.5, 1.35]} />
            <meshStandardMaterial color="#1a5632" roughness={0.9} />
          </mesh>
        ))}

        {/* Field touchline ring & center pitch circle */}
        <mesh position={[0, 0.075, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[8.4, 8.56, 64]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.075, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.1, 2.24, 48]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
        </mesh>

        {/* Perimeter LED sponsor wall */}
        <mesh position={[0, 0.42, 0]}>
          <cylinderGeometry args={[9.55, 9.55, 0.55, 48, 1, true]} />
          <meshStandardMaterial
            color="#10182b"
            emissive="#1d4ed8"
            emissiveIntensity={0.75}
            roughness={0.35}
          />
        </mesh>

        {/* North (-Z) end-zone presentation/concert stage */}
        <group position={[0, 0.48, -6.2]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[8.8, 0.9, 3.2]} />
            <meshStandardMaterial color="#181b26" roughness={0.5} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.48, 1.62]}>
            <boxGeometry args={[8.8, 0.08, 0.08]} />
            <meshStandardMaterial color="#FF6542" emissive="#FF6542" emissiveIntensity={1.6} />
          </mesh>
          {/* Main end-zone LED backdrop */}
          <mesh position={[0, 2.7, -1.25]}>
            <boxGeometry args={[8.4, 3.6, 0.22]} />
            <meshStandardMaterial color="#111827" emissive="#2563eb" emissiveIntensity={1.0} roughness={0.35} />
          </mesh>
          <Html position={[0, 2.7, -1.0]} center distanceFactor={28}>
            <div className="px-3 py-1 rounded-full bg-black/70 border border-white/20 text-[10px] font-bold tracking-[0.28em] text-white/90 select-none pointer-events-none whitespace-nowrap">
              OPEN-AIR ARENA STAGE
            </div>
          </Html>
        </group>
      </group>
    );
  }

  return (
    <group>
      {/* Main circular substructure & acoustic stage deck */}
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[stageRadius, stageRadius + 0.35, 1.04, 48]} />
        <meshStandardMaterial color="#171a24" roughness={0.48} metalness={0.42} />
      </mesh>

      {/* Stepped inner center performance platform */}
      <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[stageRadius * 0.62, stageRadius * 0.66, 0.24, 40]} />
        <meshStandardMaterial color="#202536" roughness={0.35} metalness={0.55} />
      </mesh>

      {/* Glowing perimeter stage edge accent rings */}
      <mesh position={[0, 1.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[stageRadius - 0.14, stageRadius, 48]} />
        <meshStandardMaterial color="#FF6542" emissive="#FF6542" emissiveIntensity={1.8} />
      </mesh>
      <mesh position={[0, 1.28, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[stageRadius * 0.59, stageRadius * 0.62, 40]} />
        <meshStandardMaterial color="#A855F7" emissive="#A855F7" emissiveIntensity={1.6} />
      </mesh>

      {/* Front +Z Catwalk / Thrust Extension + B-Stage Head */}
      <group>
        <mesh position={[0, 0.52, stageRadius + catwalkLength * 0.45]} castShadow receiveShadow>
          <boxGeometry args={[2.0, 1.0, catwalkLength * 0.92]} />
          <meshStandardMaterial color="#181b26" roughness={0.45} metalness={0.45} />
        </mesh>
        {/* Runway glowing side rails */}
        <mesh position={[-0.96, 1.04, stageRadius + catwalkLength * 0.45]}>
          <boxGeometry args={[0.07, 0.06, catwalkLength * 0.9]} />
          <meshStandardMaterial color="#FF6542" emissive="#FF6542" emissiveIntensity={1.5} />
        </mesh>
        <mesh position={[0.96, 1.04, stageRadius + catwalkLength * 0.45]}>
          <boxGeometry args={[0.07, 0.06, catwalkLength * 0.9]} />
          <meshStandardMaterial color="#FF6542" emissive="#FF6542" emissiveIntensity={1.5} />
        </mesh>
        {/* Thrust circular mini-stage */}
        <mesh position={[0, 0.54, stageRadius + catwalkLength * 0.94]} castShadow receiveShadow>
          <cylinderGeometry args={[1.65, 1.75, 1.04, 24]} />
          <meshStandardMaterial color="#1e2230" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.07, stageRadius + catwalkLength * 0.94]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.52, 1.65, 24]} />
          <meshStandardMaterial color="#6B8CFF" emissive="#6B8CFF" emissiveIntensity={1.7} />
        </mesh>
      </group>

      {/* Stage monitor speakers & production console islands on deck */}
      {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((ang, idx) => (
        <group key={idx} rotation={[0, ang, 0]}>
          {/* Monitor wedge speaker */}
          <mesh position={[0, 1.18, stageRadius * 0.84]} rotation={[-0.45, 0, 0]}>
            <boxGeometry args={[0.9, 0.28, 0.45]} />
            <meshStandardMaterial color="#0d0f15" roughness={0.7} metalness={0.3} />
          </mesh>
          {/* Stage access steps on West/East flanks */}
          {idx % 2 === 1 && (
            <group position={[0, 0.25, stageRadius + 0.55]}>
              <mesh position={[0, 0.42, -0.2]}>
                <boxGeometry args={[1.4, 0.28, 0.4]} />
                <meshStandardMaterial color="#232836" roughness={0.75} />
              </mesh>
              <mesh position={[0, 0.14, 0.2]}>
                <boxGeometry args={[1.4, 0.28, 0.4]} />
                <meshStandardMaterial color="#232836" roughness={0.75} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* 360-degree overhead central LED screen halo */}
      <group position={[0, 6.8, 0]} raycast={() => null}>
        <mesh raycast={() => null}>
          <cylinderGeometry args={[stageRadius * 0.72, stageRadius * 0.72, 1.45, 8, 1, true]} />
          <meshStandardMaterial
            color="#0f172a"
            emissive="#1e3a8a"
            emissiveIntensity={0.85}
            roughness={0.32}
            metalness={0.25}
          />
        </mesh>
        {/* Top & bottom screen frame bevels */}
        <mesh position={[0, 0.75, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
          <torusGeometry args={[stageRadius * 0.72, 0.09, 10, 32]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0, -0.75, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
          <torusGeometry args={[stageRadius * 0.72, 0.09, 10, 32]} />
          <meshStandardMaterial color="#FF6542" emissive="#FF6542" emissiveIntensity={1.1} />
        </mesh>
        <Html position={[0, 0, stageRadius * 0.78]} center distanceFactor={28}>
          <div className="px-3 py-1 rounded-full bg-black/75 border border-accent-coral/40 text-[10px] font-bold tracking-[0.26em] text-white select-none pointer-events-none whitespace-nowrap">
            360° MAIN STAGE
          </div>
        </Html>
      </group>
    </group>
  );
}
