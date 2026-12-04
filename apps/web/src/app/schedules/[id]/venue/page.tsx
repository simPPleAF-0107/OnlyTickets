"use client";

import { useState, useRef, useMemo, useCallback, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html, PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";

// ═══════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════

interface SeatData {
  id: string;
  section: string;
  sectionName: string;
  row: string;
  number: string;
  position: [number, number, number];
  rotation: [number, number, number];
  color: string;
  price: number;
  status: "AVAILABLE" | "SOLD" | "HELD";
  categoryName: string;
}

type CameraMode = "OVERVIEW" | "POV";

// ═══════════════════════════════════════════════════════════════════
// DETERMINISTIC PSEUDO-RANDOM (avoids Next.js prerender Math.random error)
// ═══════════════════════════════════════════════════════════════════

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ═══════════════════════════════════════════════════════════════════
// SEAT GENERATION — Procedural cinema with ~200 seats
// ═══════════════════════════════════════════════════════════════════

function generateSeats(): SeatData[] {
  const seats: SeatData[] = [];
  const rng = mulberry32(42); // deterministic seed

  const sections = [
    { code: "PLATINUM", name: "Platinum", rows: ["A", "B", "C"], seatsPerRow: [12, 14, 14], color: "#A855F7", price: 5000, startZ: -6 },
    { code: "GOLD", name: "Gold", rows: ["D", "E", "F", "G"], seatsPerRow: [14, 14, 14, 14], color: "#D9AA43", price: 3500, startZ: -3 },
    { code: "SILVER", name: "Silver", rows: ["H", "I", "J", "K"], seatsPerRow: [15, 15, 15, 15], color: "#6B8CFF", price: 2000, startZ: 1.5 },
    { code: "GENERAL", name: "General", rows: ["L", "M", "N"], seatsPerRow: [15, 15, 14], color: "#36B889", price: 800, startZ: 5.5 },
  ];

  sections.forEach((section) => {
    section.rows.forEach((row, rowIdx) => {
      const numSeats = section.seatsPerRow[rowIdx];
      const z = section.startZ + rowIdx * 1.1;
      const y = rowIdx * 0.2 + (section.code === "PLATINUM" ? 0 : section.code === "GOLD" ? 0.6 : section.code === "SILVER" ? 1.6 : 2.4);
      const spacing = 0.6;
      const startX = -((numSeats - 1) * spacing) / 2;

      for (let i = 0; i < numSeats; i++) {
        const x = startX + i * spacing;
        // Deterministic sold status for demo
        const rand = rng();
        const status: SeatData["status"] = rand < 0.15 ? "SOLD" : rand < 0.2 ? "HELD" : "AVAILABLE";

        seats.push({
          id: `${section.code}-${row}-${i + 1}`,
          section: section.code,
          sectionName: section.name,
          row,
          number: String(i + 1),
          position: [x, y, z],
          rotation: [0, 0, 0],
          color: section.color,
          price: section.price,
          status,
          categoryName: section.name,
        });
      }
    });
  });

  return seats;
}

// ═══════════════════════════════════════════════════════════════════
// 3D COMPONENTS
// ═══════════════════════════════════════════════════════════════════

function Stage() {
  return (
    <group position={[0, 0.5, -9]}>
      {/* Screen */}
      <mesh position={[0, 2.5, 0]}>
        <boxGeometry args={[12, 5, 0.1]} />
        <meshStandardMaterial color="#1a1a2e" emissive="#111128" emissiveIntensity={0.3} />
      </mesh>
      {/* Screen glow */}
      <mesh position={[0, 2.5, 0.06]}>
        <planeGeometry args={[11.5, 4.5]} />
        <meshStandardMaterial color="#16213e" emissive="#0f3460" emissiveIntensity={0.8} />
      </mesh>
      {/* Stage floor */}
      <mesh position={[0, -0.4, 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14, 3]} />
        <meshStandardMaterial color="#1B1E25" />
      </mesh>
      {/* Stage text */}
      <Html position={[0, 2.5, 0.2]} center>
        <div className="text-white/30 text-xs font-bold tracking-widest select-none pointer-events-none">
          SCREEN
        </div>
      </Html>
    </group>
  );
}

function VenueWalls() {
  return (
    <group>
      {/* Floor */}
      <mesh position={[0, -0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[20, 25]} />
        <meshStandardMaterial color="#0d0e12" />
      </mesh>
      {/* Ceiling */}
      <mesh position={[0, 8, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[20, 25]} />
        <meshStandardMaterial color="#0a0b0e" />
      </mesh>
      {/* Left wall */}
      <mesh position={[-10, 3.5, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[25, 9]} />
        <meshStandardMaterial color="#111318" />
      </mesh>
      {/* Right wall */}
      <mesh position={[10, 3.5, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[25, 9]} />
        <meshStandardMaterial color="#111318" />
      </mesh>
      {/* Back wall */}
      <mesh position={[0, 3.5, 10]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[20, 9]} />
        <meshStandardMaterial color="#111318" />
      </mesh>
    </group>
  );
}

function SeatInstances({
  seats,
  selectedSeatId,
  hoveredSeatId,
  onSeatClick,
  onSeatHover,
}: {
  seats: SeatData[];
  selectedSeatId: string | null;
  hoveredSeatId: string | null;
  onSeatClick: (seat: SeatData) => void;
  onSeatHover: (seatId: string | null) => void;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const tempObject = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  useMemo(() => {
    if (!meshRef.current) return;
    const mesh = meshRef.current;

    seats.forEach((seat, i) => {
      tempObject.position.set(...seat.position);
      tempObject.updateMatrix();
      mesh.setMatrixAt(i, tempObject.matrix);

      let color = seat.color;
      if (seat.status === "SOLD") color = "#555861";
      else if (seat.status === "HELD") color = "#E7B451";
      if (seat.id === selectedSeatId) color = "#FF6542";
      else if (seat.id === hoveredSeatId && seat.status === "AVAILABLE") color = "#ffffff";

      tempColor.set(color);
      mesh.setColorAt(i, tempColor);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [seats, selectedSeatId, hoveredSeatId, tempObject, tempColor]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, seats.length]}
      onPointerMove={(e) => {
        e.stopPropagation();
        const idx = e.instanceId;
        if (idx !== undefined && seats[idx]?.status === "AVAILABLE") {
          onSeatHover(seats[idx].id);
          document.body.style.cursor = "pointer";
        }
      }}
      onPointerOut={() => {
        onSeatHover(null);
        document.body.style.cursor = "default";
      }}
      onClick={(e) => {
        e.stopPropagation();
        const idx = e.instanceId;
        if (idx !== undefined && seats[idx]?.status === "AVAILABLE") {
          onSeatClick(seats[idx]);
        }
      }}
    >
      <boxGeometry args={[0.45, 0.35, 0.4]} />
      <meshStandardMaterial />
    </instancedMesh>
  );
}

function CameraController({
  mode,
  targetPosition,
  targetLookAt,
}: {
  mode: CameraMode;
  targetPosition: THREE.Vector3;
  targetLookAt: THREE.Vector3;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);

  useFrame(() => {
    if (mode === "POV") {
      camera.position.lerp(targetPosition, 0.04);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(targetLookAt, 0.04);
        controlsRef.current.update();
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={mode === "OVERVIEW"}
      enableZoom={true}
      enableRotate={true}
      minDistance={mode === "POV" ? 0.1 : 5}
      maxDistance={mode === "POV" ? 3 : 40}
      minPolarAngle={mode === "POV" ? 0.5 : 0.2}
      maxPolarAngle={mode === "POV" ? 2.2 : Math.PI / 2.1}
      target={mode === "OVERVIEW" ? new THREE.Vector3(0, 0, 0) : targetLookAt}
      dampingFactor={0.08}
      enableDamping
    />
  );
}

// ═══════════════════════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════════════════════

export default function VenuePage() {
  const seats = useMemo(() => generateSeats(), []);
  const [selectedSeat, setSelectedSeat] = useState<SeatData | null>(null);
  const [hoveredSeatId, setHoveredSeatId] = useState<string | null>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>("OVERVIEW");
  const [selectedSeats, setSelectedSeats] = useState<SeatData[]>([]);

  const overviewPos = useMemo(() => new THREE.Vector3(0, 15, 14), []);
  const overviewTarget = useMemo(() => new THREE.Vector3(0, 0, -2), []);

  const povPosition = useMemo(() => {
    if (!selectedSeat) return overviewPos;
    const [x, y, z] = selectedSeat.position;
    return new THREE.Vector3(x, y + 1.2, z);
  }, [selectedSeat, overviewPos]);

  const povTarget = useMemo(() => {
    return new THREE.Vector3(0, 2.5, -9);
  }, []);

  const handleSeatClick = useCallback((seat: SeatData) => {
    setSelectedSeat(seat);
    setCameraMode("OVERVIEW");
  }, []);

  const handleViewFromSeat = () => {
    if (selectedSeat) setCameraMode("POV");
  };

  const handleBackToOverview = () => {
    setCameraMode("OVERVIEW");
  };

  const handleAddSeat = () => {
    if (selectedSeat && !selectedSeats.find((s) => s.id === selectedSeat.id)) {
      setSelectedSeats([...selectedSeats, selectedSeat]);
    }
  };

  const handleRemoveSeat = (seatId: string) => {
    setSelectedSeats(selectedSeats.filter((s) => s.id !== seatId));
  };

  const totalPrice = selectedSeats.reduce((sum, s) => sum + s.price, 0);

  return (
    <main className="h-screen flex flex-col bg-bg-primary overflow-hidden">
      {/* Top bar */}
      <div className="glass-strong border-b border-border-subtle px-4 py-3 flex items-center justify-between z-10">
        <div className="flex items-center gap-4">
          <a href="/events" className="text-text-secondary hover:text-text-primary transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </a>
          <div>
            <h1 className="font-bold font-[var(--font-display)] text-sm sm:text-base">VENU Cinema — Bhubaneswar</h1>
            <p className="text-xs text-text-tertiary">AR Rahman Live · Dec 15, 2026 · 7:00 PM</p>
          </div>
        </div>
        {cameraMode === "POV" && (
          <Button size="sm" variant="outline" onClick={handleBackToOverview}>
            ← Back to Overview
          </Button>
        )}
      </div>

      <div className="flex-1 flex relative">
        {/* 3D Canvas */}
        <div className="flex-1 relative">
          <Canvas shadows>
            <PerspectiveCamera
              makeDefault
              position={cameraMode === "OVERVIEW" ? [0, 15, 14] : [povPosition.x, povPosition.y, povPosition.z]}
              fov={cameraMode === "POV" ? 70 : 60}
            />

            <CameraController
              mode={cameraMode}
              targetPosition={cameraMode === "POV" ? povPosition : overviewPos}
              targetLookAt={cameraMode === "POV" ? povTarget : overviewTarget}
            />

            {/* Lighting */}
            <ambientLight intensity={0.3} />
            <directionalLight position={[5, 10, 5]} intensity={0.5} />
            <pointLight position={[0, 6, -8]} intensity={0.8} color="#6B8CFF" distance={20} />
            <pointLight position={[-5, 4, 0]} intensity={0.3} color="#FF6542" distance={15} />
            <pointLight position={[5, 4, 0]} intensity={0.3} color="#A855F7" distance={15} />

            {/* Venue */}
            <VenueWalls />
            <Stage />

            {/* Seats */}
            <SeatInstances
              seats={seats}
              selectedSeatId={selectedSeat?.id ?? null}
              hoveredSeatId={hoveredSeatId}
              onSeatClick={handleSeatClick}
              onSeatHover={setHoveredSeatId}
            />

            {/* Fog */}
            <fog attach="fog" args={["#0B0C0F", 15, 35]} />
          </Canvas>

          {/* Camera mode indicator */}
          {cameraMode === "POV" && selectedSeat && (
            <div className="absolute top-4 left-4 glass rounded-xl px-4 py-3">
              <p className="text-xs text-accent-coral font-semibold">👁️ First-Person View</p>
              <p className="text-sm font-bold mt-1">
                {selectedSeat.sectionName} · Row {selectedSeat.row} · Seat {selectedSeat.number}
              </p>
              <p className="text-xs text-text-tertiary mt-1">Drag to look around</p>
            </div>
          )}

          {/* Seat legend - bottom left */}
          <div className="absolute bottom-4 left-4 glass rounded-xl p-4 space-y-2">
            <p className="text-xs font-semibold text-text-secondary mb-2">SEAT CATEGORIES</p>
            {[
              { name: "Platinum", color: "#A855F7", price: "₹5,000" },
              { name: "Gold", color: "#D9AA43", price: "₹3,500" },
              { name: "Silver", color: "#6B8CFF", price: "₹2,000" },
              { name: "General", color: "#36B889", price: "₹800" },
              { name: "Unavailable", color: "#555861", price: "—" },
            ].map((cat) => (
              <div key={cat.name} className="flex items-center gap-2 text-xs">
                <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: cat.color }} />
                <span className="text-text-secondary flex-1">{cat.name}</span>
                <span className="text-text-tertiary">{cat.price}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right panel — Seat info & selection */}
        <div className="w-80 border-l border-border-subtle bg-bg-surface overflow-y-auto hidden lg:block">
          {/* Selected seat info */}
          {selectedSeat ? (
            <div className="p-6 border-b border-border-subtle">
              <div className="flex items-center justify-between mb-4">
                <Badge variant={selectedSeat.status === "AVAILABLE" ? "success" : "warning"}>
                  {selectedSeat.status}
                </Badge>
                <span className="text-xs text-text-tertiary">{selectedSeat.id}</span>
              </div>

              <h3 className="text-xl font-bold font-[var(--font-display)]">
                {selectedSeat.sectionName}
              </h3>
              <p className="text-text-secondary mt-1">
                Row {selectedSeat.row} · Seat {selectedSeat.number}
              </p>

              <div className="mt-4 p-4 bg-bg-primary rounded-xl">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-text-secondary">Ticket Price</span>
                  <span className="text-xl font-bold text-accent-coral">
                    ₹{selectedSeat.price.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <Button fullWidth variant="secondary" onClick={handleViewFromSeat}>
                  👁️ View from this seat
                </Button>
                <Button fullWidth onClick={handleAddSeat}>
                  + Add to selection
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-text-tertiary">
              <div className="text-4xl mb-3">💺</div>
              <p className="font-medium">Select a seat</p>
              <p className="text-sm mt-1">Click on any available seat to view details</p>
            </div>
          )}

          {/* Selected seats list */}
          {selectedSeats.length > 0 && (
            <div className="p-6">
              <h4 className="text-sm font-semibold text-text-secondary mb-3">
                SELECTED ({selectedSeats.length})
              </h4>
              <div className="space-y-2">
                {selectedSeats.map((seat) => (
                  <div
                    key={seat.id}
                    className="flex items-center justify-between p-3 bg-bg-primary rounded-xl"
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {seat.sectionName} · {seat.row}{seat.number}
                      </p>
                      <p className="text-xs text-text-tertiary">
                        ₹{seat.price.toLocaleString("en-IN")}
                      </p>
                    </div>
                    <button
                      onClick={() => handleRemoveSeat(seat.id)}
                      className="text-text-tertiary hover:text-error transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>

              {/* Total */}
              <div className="mt-4 p-4 bg-accent-coral/10 border border-accent-coral/20 rounded-xl">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-text-secondary">Total</span>
                  <span className="text-2xl font-bold text-accent-coral">
                    ₹{totalPrice.toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="text-xs text-text-tertiary mt-1">
                  {selectedSeats.length} seat{selectedSeats.length > 1 ? "s" : ""} · Excl. fees & taxes
                </p>
              </div>

              <Button fullWidth size="lg" className="mt-4">
                Proceed to Checkout →
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile bottom sheet — selected seat */}
      {selectedSeat && (
        <div className="lg:hidden glass-strong border-t border-border-subtle p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-bold">{selectedSeat.sectionName} · Row {selectedSeat.row} · Seat {selectedSeat.number}</p>
              <p className="text-accent-coral font-bold">₹{selectedSeat.price.toLocaleString("en-IN")}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={handleViewFromSeat}>👁️</Button>
              <Button size="sm" onClick={handleAddSeat}>+ Add</Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
