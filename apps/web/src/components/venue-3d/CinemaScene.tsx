"use client";

import { Html } from "@react-three/drei";

function CinemaStage() {
  return (
    <group position={[0, 0.5, -9]}>
      <mesh position={[0, 2.5, 0]}>
        <boxGeometry args={[12, 5, 0.12]} />
        <meshStandardMaterial color="#181b28" emissive="#101324" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, 2.5, 0.08]}>
        <planeGeometry args={[11.4, 4.4]} />
        <meshStandardMaterial color="#16213e" emissive="#2b458f" emissiveIntensity={0.9} roughness={0.4} />
      </mesh>
      <mesh position={[0, -0.4, 0.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14, 3.2]} />
        <meshStandardMaterial color="#1B1E25" roughness={0.6} />
      </mesh>
      <mesh position={[0, -0.38, 2.38]}>
        <boxGeometry args={[13.6, 0.06, 0.08]} />
        <meshStandardMaterial color="#FF6542" emissive="#FF6542" emissiveIntensity={1.5} />
      </mesh>
      <Html position={[0, 2.5, 0.2]} center>
        <div className="text-white/40 text-xs font-bold tracking-[0.35em] select-none pointer-events-none">
          STAGE / SCREEN
        </div>
      </Html>
    </group>
  );
}

function CinemaWalls() {
  return (
    <group>
      <mesh position={[0, -0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[22, 26]} />
        <meshStandardMaterial color="#0d0e12" roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.1, -1.5]}>
        <boxGeometry args={[13, 0.5, 4.4]} />
        <meshStandardMaterial color="#13151c" />
      </mesh>
      <mesh position={[0, 0.85, 3.2]}>
        <boxGeometry args={[13, 0.7, 4.4]} />
        <meshStandardMaterial color="#141720" />
      </mesh>
      <mesh position={[0, 1.85, 6.7]}>
        <boxGeometry args={[13, 0.7, 3.5]} />
        <meshStandardMaterial color="#161923" />
      </mesh>
      <mesh position={[0, 8.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[22, 26]} />
        <meshStandardMaterial color="#0a0b0e" />
      </mesh>
      <mesh position={[-10.5, 3.8, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[26, 9.2]} />
        <meshStandardMaterial color="#111318" />
      </mesh>
      <mesh position={[10.5, 3.8, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[26, 9.2]} />
        <meshStandardMaterial color="#111318" />
      </mesh>
      <mesh position={[0, 3.8, 10.5]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[22, 9.2]} />
        <meshStandardMaterial color="#111318" />
      </mesh>
    </group>
  );
}

/** Preserved 200-seat auditorium/cinema 3D architecture and lighting. */
export default function CinemaScene() {
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[5, 10, 5]} intensity={0.55} />
      <pointLight position={[0, 6, -8]} intensity={0.9} color="#6B8CFF" distance={22} />
      <pointLight position={[-5, 4, 0]} intensity={0.35} color="#FF6542" distance={16} />
      <pointLight position={[5, 4, 0]} intensity={0.35} color="#A855F7" distance={16} />
      <CinemaWalls />
      <CinemaStage />
      <fog attach="fog" args={["#0B0C0F", 16, 38]} />
    </>
  );
}
