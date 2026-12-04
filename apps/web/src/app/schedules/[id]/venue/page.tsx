"use client";

import { Suspense, useState, useRef, useMemo, useCallback, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html, PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { useSeatMap } from "@/hooks/useApi";
import { useAuthStore } from "@/stores/authStore";
import { useBookingStore } from "@/stores/bookingStore";
import { useVenueStore } from "@/stores/venueStore";
import { ApiError, getAccessToken } from "@/lib/api";
import type { Seat, SeatCategory } from "@/types";

// ═══════════════════════════════════════════════════════════════════
// TYPES & CAMERA PRESETS
// ═══════════════════════════════════════════════════════════════════

interface SeatData {
  id: string;
  section: string;
  sectionName: string;
  seatCategory: SeatCategory;
  row: string;
  number: string;
  position: [number, number, number];
  rotation: [number, number, number];
  eyeHeight: number;
  viewTarget: [number, number, number];
  color: string;
  price: number;
  status: "AVAILABLE" | "SOLD" | "HELD" | "BLOCKED";
  categoryName: string;
  isAccessible: boolean;
}

type CameraMode = "OVERVIEW" | "POV";

interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
}

const SECTION_PRESETS: Record<string, CameraPreset> = {
  OVERVIEW: { position: [0, 15, 14], target: [0, 0, -2] },
  PLATINUM: { position: [0, 5.5, 1.5], target: [0, 0.3, -5.5] },
  GOLD: { position: [0, 7.5, 5.5], target: [0, 1.0, -1.8] },
  SILVER: { position: [0, 9.5, 10.0], target: [0, 1.8, 2.8] },
  GENERAL: { position: [0, 11.5, 13.5], target: [0, 2.6, 6.5] },
};

// ═══════════════════════════════════════════════════════════════════
// DETERMINISTIC FALLBACK LAYOUT (used only when API is unreachable)
// ═══════════════════════════════════════════════════════════════════

function generateFallbackSeats(): SeatData[] {
  const seats: SeatData[] = [];
  const sections: Array<{
    code: string;
    name: string;
    seatCategory: SeatCategory;
    rows: string[];
    seatsPerRow: number[];
    color: string;
    price: number;
    startZ: number;
    baseY: number;
  }> = [
    { code: "PLATINUM", name: "Platinum", seatCategory: "platinum", rows: ["A", "B", "C"], seatsPerRow: [12, 14, 14], color: "#A855F7", price: 5000, startZ: -6, baseY: 0 },
    { code: "GOLD", name: "Gold", seatCategory: "gold", rows: ["D", "E", "F", "G"], seatsPerRow: [14, 14, 14, 14], color: "#D9AA43", price: 3500, startZ: -3, baseY: 0.6 },
    { code: "SILVER", name: "Silver", seatCategory: "silver", rows: ["H", "I", "J", "K"], seatsPerRow: [15, 15, 15, 15], color: "#6B8CFF", price: 2000, startZ: 1.5, baseY: 1.6 },
    { code: "GENERAL", name: "General", seatCategory: "general", rows: ["L", "M", "N"], seatsPerRow: [15, 15, 14], color: "#36B889", price: 800, startZ: 5.5, baseY: 2.4 },
  ];

  sections.forEach((section) => {
    section.rows.forEach((row, rowIdx) => {
      const numSeats = section.seatsPerRow[rowIdx];
      const z = section.startZ + rowIdx * 1.1;
      const y = section.baseY + rowIdx * 0.2;
      const spacing = 0.6;
      const startX = -((numSeats - 1) * spacing) / 2;

      for (let i = 0; i < numSeats; i++) {
        const x = startX + i * spacing;
        const yaw = -Math.atan2(x, Math.max(1, z - -9)) * 0.35;

        seats.push({
          id: `${section.code}-${row}-${i + 1}`,
          section: section.code,
          sectionName: section.name,
          seatCategory: section.seatCategory,
          row,
          number: String(i + 1),
          position: [x, y, z],
          rotation: [0, yaw, 0],
          eyeHeight: 1.2,
          viewTarget: [0, 2.5, -9],
          color: section.color,
          price: section.price,
          status: "AVAILABLE",
          categoryName: section.name,
          isAccessible: i === 0 && (row === "L" || row === "M"),
        });
      }
    });
  });

  return seats;
}

function toSeatCategory(name: string): SeatCategory {
  const lower = name.toLowerCase();
  if (lower.includes("platinum")) return "platinum";
  if (lower.includes("gold")) return "gold";
  if (lower.includes("silver")) return "silver";
  return "general";
}

// ═══════════════════════════════════════════════════════════════════
// 3D COMPONENTS
// ═══════════════════════════════════════════════════════════════════

function Stage() {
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

function VenueWalls() {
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

function SeatInstances({
  seats,
  focusedSeatId,
  selectedSeatIds,
  hoveredSeatId,
  onSeatClick,
  onSeatHover,
}: {
  seats: SeatData[];
  focusedSeatId: string | null;
  selectedSeatIds: Set<string>;
  hoveredSeatId: string | null;
  onSeatClick: (seat: SeatData) => void;
  onSeatHover: (seatId: string | null) => void;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const tempObject = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    seats.forEach((seat, i) => {
      tempObject.position.set(...seat.position);
      tempObject.rotation.set(...seat.rotation);
      const isSelected = selectedSeatIds.has(seat.id) || seat.id === focusedSeatId;
      const scale = isSelected ? 1.12 : seat.id === hoveredSeatId ? 1.08 : 1.0;
      tempObject.scale.set(scale, scale, scale);
      tempObject.updateMatrix();
      mesh.setMatrixAt(i, tempObject.matrix);

      let color = seat.color;
      if (seat.status === "SOLD" || seat.status === "BLOCKED") color = "#555861";
      else if (seat.status === "HELD") color = "#E7B451";
      if (selectedSeatIds.has(seat.id)) color = "#FF6542";
      if (seat.id === focusedSeatId) color = "#FF7D5E";
      else if (seat.id === hoveredSeatId && seat.status === "AVAILABLE" && !selectedSeatIds.has(seat.id)) {
        color = "#FFFFFF";
      }

      tempColor.set(color);
      mesh.setColorAt(i, tempColor);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [seats, focusedSeatId, selectedSeatIds, hoveredSeatId, tempObject, tempColor]);

  const hoveredSeat = useMemo(
    () => (hoveredSeatId ? seats.find((s) => s.id === hoveredSeatId) ?? null : null),
    [seats, hoveredSeatId],
  );

  return (
    <>
      <instancedMesh
        ref={meshRef}
        args={[undefined, undefined, Math.max(1, seats.length)]}
        onPointerMove={(e) => {
          e.stopPropagation();
          const idx = e.instanceId;
          if (idx !== undefined && seats[idx]?.status === "AVAILABLE") {
            onSeatHover(seats[idx].id);
            document.body.style.cursor = "pointer";
          } else {
            onSeatHover(null);
            document.body.style.cursor = "default";
          }
        }}
        onPointerOut={() => {
          onSeatHover(null);
          document.body.style.cursor = "default";
        }}
        onClick={(e) => {
          e.stopPropagation();
          const idx = e.instanceId;
          if (idx !== undefined && seats[idx]) {
            if (seats[idx].status === "AVAILABLE") {
              onSeatClick(seats[idx]);
            } else {
              toast.error(`Seat ${seats[idx].row}${seats[idx].number} is ${seats[idx].status.toLowerCase()}`);
            }
          }
        }}
      >
        <boxGeometry args={[0.45, 0.35, 0.4]} />
        <meshStandardMaterial roughness={0.5} metalness={0.15} />
      </instancedMesh>

      {hoveredSeat && (
        <Html position={[hoveredSeat.position[0], hoveredSeat.position[1] + 0.65, hoveredSeat.position[2]]} center>
          <div className="glass-strong px-2.5 py-1 rounded-lg text-[11px] whitespace-nowrap pointer-events-none shadow-lg">
            <span className="font-semibold text-white">
              {hoveredSeat.sectionName} · {hoveredSeat.row}{hoveredSeat.number}
            </span>
            <span className="text-accent-coral ml-1.5 font-bold">
              ₹{hoveredSeat.price.toLocaleString("en-IN")}
            </span>
          </div>
        </Html>
      )}
    </>
  );
}

function CameraController({
  mode,
  targetPosition,
  targetLookAt,
  transitionKey,
}: {
  mode: CameraMode;
  targetPosition: THREE.Vector3;
  targetLookAt: THREE.Vector3;
  transitionKey: number;
}) {
  const { camera } = useThree();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controlsRef = useRef<any>(null);
  const animatingRef = useRef(true);

  useEffect(() => {
    animatingRef.current = true;
  }, [mode, transitionKey, targetPosition, targetLookAt]);

  useFrame((_, delta) => {
    if (!animatingRef.current) return;

    const factor = 1 - Math.exp(-5 * delta);
    camera.position.lerp(targetPosition, factor);

    if (controlsRef.current) {
      controlsRef.current.target.lerp(targetLookAt, factor);
      controlsRef.current.update();
    }

    if (camera.position.distanceTo(targetPosition) < 0.08) {
      camera.position.copy(targetPosition);
      if (controlsRef.current) {
        controlsRef.current.target.copy(targetLookAt);
        controlsRef.current.update();
      }
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={mode === "OVERVIEW"}
      enableZoom={true}
      enableRotate={true}
      minDistance={mode === "POV" ? 0.05 : 4}
      maxDistance={mode === "POV" ? 2.5 : 38}
      minPolarAngle={mode === "POV" ? 0.45 : 0.2}
      maxPolarAngle={mode === "POV" ? 2.15 : Math.PI / 2.08}
      dampingFactor={0.08}
      enableDamping
    />
  );
}

// ═══════════════════════════════════════════════════════════════════
// MAIN VENUE CONTENT
// ═══════════════════════════════════════════════════════════════════

function VenueViewerContent() {
  const params = useParams();
  const router = useRouter();
  const routeScheduleId = (params?.id as string) || "demo";

  const { data: liveSeatMap, refetch: refetchSeatMap, isError: seatMapError } = useSeatMap(routeScheduleId);
  const { isAuthenticated, isPhoneVerified } = useAuthStore();
  const createHold = useBookingStore((s) => s.createHold);
  const isCreatingHold = useBookingStore((s) => s.isProcessing);
  const venueStore = useVenueStore();

  const isLiveFromApi = Boolean(liveSeatMap && liveSeatMap.seats.length > 0);
  const resolvedScheduleId = liveSeatMap?.schedule_id ?? routeScheduleId;

  const seats: SeatData[] = useMemo(() => {
    if (liveSeatMap && liveSeatMap.seats.length > 0) {
      return liveSeatMap.seats.map((s) => {
        const catName = s.category_name || s.section_name || "General";
        const x = s.position.x;
        const z = s.position.z;
        const target = s.view_target ?? { x: 0, y: 2.5, z: -9 };
        const yaw = s.rotation?.y || -Math.atan2(x, Math.max(1, z - target.z)) * 0.35;
        return {
          id: s.id,
          section: s.section_code || catName.toUpperCase(),
          sectionName: catName,
          seatCategory: toSeatCategory(catName),
          row: s.row,
          number: s.number,
          position: [s.position.x, s.position.y, s.position.z],
          rotation: [s.rotation?.x || 0, yaw, s.rotation?.z || 0],
          eyeHeight: s.eye_height || 1.2,
          viewTarget: [target.x, target.y, target.z],
          color: s.category_color || "#6B8CFF",
          price: Math.round(s.price_minor / 100),
          status: s.status,
          categoryName: catName,
          isAccessible: s.is_accessible,
        };
      });
    }
    return generateFallbackSeats();
  }, [liveSeatMap]);

  const [focusedSeat, setFocusedSeat] = useState<SeatData | null>(null);
  const [hoveredSeatId, setHoveredSeatId] = useState<string | null>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>("OVERVIEW");
  const [selectedSeats, setSelectedSeats] = useState<SeatData[]>([]);
  const [activePreset, setActivePreset] = useState<string>("OVERVIEW");
  const [transitionKey, setTransitionKey] = useState(0);

  const presetPose = SECTION_PRESETS[activePreset] ?? SECTION_PRESETS.OVERVIEW;
  const overviewPos = useMemo(() => new THREE.Vector3(...presetPose.position), [presetPose]);
  const overviewTarget = useMemo(() => new THREE.Vector3(...presetPose.target), [presetPose]);

  const povPosition = useMemo(() => {
    if (!focusedSeat) return overviewPos;
    const [x, y, z] = focusedSeat.position;
    return new THREE.Vector3(x, y + focusedSeat.eyeHeight, z);
  }, [focusedSeat, overviewPos]);

  const povTarget = useMemo(() => {
    if (!focusedSeat) return new THREE.Vector3(0, 2.5, -9);
    return new THREE.Vector3(...focusedSeat.viewTarget);
  }, [focusedSeat]);

  const selectedSeatIds = useMemo(
    () => new Set(selectedSeats.map((s) => s.id)),
    [selectedSeats],
  );

  const handleSeatClick = useCallback((seat: SeatData) => {
    setFocusedSeat(seat);
  }, []);

  const handleViewFromSeat = () => {
    if (!focusedSeat) return;
    setCameraMode("POV");
    setTransitionKey((k) => k + 1);
  };

  const handleBackToOverview = () => {
    setCameraMode("OVERVIEW");
    setTransitionKey((k) => k + 1);
  };

  const handlePresetClick = (sectionKey: string) => {
    setActivePreset(sectionKey);
    setCameraMode("OVERVIEW");
    setTransitionKey((k) => k + 1);
  };

  const handleToggleSeat = (seat: SeatData) => {
    if (selectedSeatIds.has(seat.id)) {
      setSelectedSeats((prev) => prev.filter((s) => s.id !== seat.id));
    } else if (selectedSeats.length < 10) {
      setSelectedSeats((prev) => [...prev, seat]);
    }
  };

  const handleRemoveSeat = (seatId: string) => {
    setSelectedSeats((prev) => prev.filter((s) => s.id !== seatId));
  };

  const handleProceedToCheckout = async () => {
    if (selectedSeats.length === 0) return;

    if (!isLiveFromApi) {
      toast.error("Live booking backend is unavailable. Start FastAPI server to reserve seats.");
      return;
    }

    const hasToken = typeof window !== "undefined" && Boolean(getAccessToken()) && isAuthenticated;
    if (!hasToken) {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("venu_return_to", `/schedules/${resolvedScheduleId}/venue`);
      }
      toast("Sign in to reserve your seats", { icon: "🔒" });
      router.push("/auth/login");
      return;
    }

    if (!isPhoneVerified) {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("venu_return_to", `/schedules/${resolvedScheduleId}/venue`);
      }
      toast("Verify your mobile number before booking tickets", { icon: "📱" });
      router.push("/auth/verify-phone");
      return;
    }

    try {
      const bookingId = await createHold(
        resolvedScheduleId,
        selectedSeats.map((s) => s.id),
      );
      venueStore.clearSeats();
      selectedSeats.forEach((s) => {
        const storeSeat: Seat = {
          id: s.id,
          sectionId: s.section,
          row: Number(s.row.charCodeAt(0) - 64),
          number: Number(s.number),
          category: s.seatCategory,
          status: "selected",
          price: s.price,
          position: { x: s.position[0], y: s.position[1], z: s.position[2] },
        };
        venueStore.addSeat(storeSeat);
      });
      toast.success("Seats held for 10 minutes!");
      router.push(`/checkout/${bookingId}`);
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.message);
        if (err.status === 409) {
          await refetchSeatMap();
          setSelectedSeats([]);
          setFocusedSeat(null);
        }
      } else {
        toast.error("Failed to create seat hold. Please retry.");
      }
    }
  };

  const totalPrice = selectedSeats.reduce((sum, s) => sum + s.price, 0);
  const isFocusedSelected = focusedSeat ? selectedSeatIds.has(focusedSeat.id) : false;

  const legendSections = useMemo(() => {
    if (liveSeatMap && liveSeatMap.sections.length > 0) {
      return liveSeatMap.sections.map((sec) => ({
        name: sec.name,
        color: sec.color,
        price: `₹${Math.round(sec.starting_price_minor / 100).toLocaleString("en-IN")}`,
      }));
    }
    return [
      { name: "Platinum", color: "#A855F7", price: "₹5,000" },
      { name: "Gold", color: "#D9AA43", price: "₹3,500" },
      { name: "Silver", color: "#6B8CFF", price: "₹2,000" },
      { name: "General", color: "#36B889", price: "₹800" },
    ];
  }, [liveSeatMap]);

  return (
    <main className="h-screen flex flex-col bg-bg-primary overflow-hidden">
      {/* Top bar */}
      <div className="glass-strong border-b border-border-subtle px-4 py-3 flex items-center justify-between gap-3 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/events" className="text-text-secondary hover:text-text-primary transition-colors p-1">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-bold font-[var(--font-display)] text-sm sm:text-base truncate">
                {liveSeatMap?.venue_name || "VENU Cinema — Bhubaneswar"}
              </h1>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                  isLiveFromApi
                    ? "bg-success/15 text-success"
                    : "bg-warning/15 text-warning"
                }`}
              >
                {isLiveFromApi ? "Live DB" : seatMapError ? "Offline Preview" : "Loading..."}
              </span>
            </div>
            <p className="text-xs text-text-tertiary truncate">
              {liveSeatMap?.event_title || "Featured Event"} · {seats.filter((s) => s.status === "AVAILABLE").length} seats available
            </p>
          </div>
        </div>

        {/* Section Quick-Jump Camera Bar */}
        <div className="hidden md:flex items-center gap-1.5 bg-bg-primary/60 p-1 rounded-xl border border-border-subtle">
          {[
            { key: "OVERVIEW", label: "Full Venue" },
            { key: "PLATINUM", label: "Platinum" },
            { key: "GOLD", label: "Gold" },
            { key: "SILVER", label: "Silver" },
            { key: "GENERAL", label: "General" },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => handlePresetClick(item.key)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                cameraMode === "OVERVIEW" && activePreset === item.key
                  ? "bg-accent-coral text-white"
                  : "text-text-secondary hover:text-text-primary hover:bg-white/5"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {cameraMode === "POV" && (
          <Button size="sm" variant="outline" onClick={handleBackToOverview}>
            ← Back to Overview
          </Button>
        )}
      </div>

      <div className="flex-1 flex relative min-h-0">
        {/* 3D Canvas */}
        <div className="flex-1 relative">
          <Canvas shadows dpr={[1, 2]}>
            <PerspectiveCamera
              makeDefault
              position={[0, 15, 14]}
              fov={cameraMode === "POV" ? 72 : 60}
            />

            <CameraController
              mode={cameraMode}
              targetPosition={cameraMode === "POV" ? povPosition : overviewPos}
              targetLookAt={cameraMode === "POV" ? povTarget : overviewTarget}
              transitionKey={transitionKey}
            />

            <ambientLight intensity={0.35} />
            <directionalLight position={[5, 10, 5]} intensity={0.55} />
            <pointLight position={[0, 6, -8]} intensity={0.9} color="#6B8CFF" distance={22} />
            <pointLight position={[-5, 4, 0]} intensity={0.35} color="#FF6542" distance={16} />
            <pointLight position={[5, 4, 0]} intensity={0.35} color="#A855F7" distance={16} />

            <VenueWalls />
            <Stage />

            <SeatInstances
              seats={seats}
              focusedSeatId={focusedSeat?.id ?? null}
              selectedSeatIds={selectedSeatIds}
              hoveredSeatId={hoveredSeatId}
              onSeatClick={handleSeatClick}
              onSeatHover={setHoveredSeatId}
            />

            <fog attach="fog" args={["#0B0C0F", 16, 38]} />
          </Canvas>

          {cameraMode === "POV" && focusedSeat && (
            <div className="absolute top-4 left-4 glass-strong rounded-xl px-4 py-3 border border-accent-coral/30">
              <p className="text-xs text-accent-coral font-semibold">👁️ First-Person Seat View</p>
              <p className="text-sm font-bold mt-1">
                {focusedSeat.sectionName} · Row {focusedSeat.row} · Seat {focusedSeat.number}
              </p>
              <p className="text-xs text-text-tertiary mt-1">Drag or swipe to look around the venue</p>
            </div>
          )}

          <div className="hidden sm:block absolute bottom-4 left-4 glass rounded-xl p-4 space-y-2">
            <p className="text-xs font-semibold text-text-secondary mb-2">SEAT CATEGORIES</p>
            {legendSections.map((cat) => (
              <div key={cat.name} className="flex items-center gap-2 text-xs">
                <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: cat.color }} />
                <span className="text-text-secondary flex-1">{cat.name}</span>
                <span className="text-text-tertiary">{cat.price}</span>
              </div>
            ))}
            <div className="flex items-center gap-2 text-xs pt-1 border-t border-border-subtle">
              <div className="w-3 h-3 rounded-sm bg-[#FF6542]" />
              <span className="text-text-secondary flex-1">Selected</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <div className="w-3 h-3 rounded-sm bg-[#E7B451]" />
              <span className="text-text-secondary flex-1">Held</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <div className="w-3 h-3 rounded-sm bg-[#555861]" />
              <span className="text-text-secondary flex-1">Sold</span>
            </div>
          </div>
        </div>

        {/* Right panel */}
        <div className="w-80 border-l border-border-subtle bg-bg-surface overflow-y-auto hidden lg:block">
          {focusedSeat ? (
            <div className="p-6 border-b border-border-subtle">
              <div className="flex items-center justify-between mb-4">
                <Badge variant={focusedSeat.status === "AVAILABLE" ? "success" : "warning"}>
                  {focusedSeat.status}
                </Badge>
                <span className="text-xs text-text-tertiary font-mono">
                  {focusedSeat.section}-{focusedSeat.row}{focusedSeat.number}
                </span>
              </div>

              <h3 className="text-xl font-bold font-[var(--font-display)]">
                {focusedSeat.sectionName}
              </h3>
              <p className="text-text-secondary mt-1">
                Row {focusedSeat.row} · Seat {focusedSeat.number}
              </p>
              {focusedSeat.isAccessible && (
                <p className="text-xs text-accent-blue mt-1.5">♿ Wheelchair accessible seating</p>
              )}

              <div className="mt-4 p-4 bg-bg-primary rounded-xl">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-text-secondary">Ticket Price</span>
                  <span className="text-xl font-bold text-accent-coral">
                    ₹{focusedSeat.price.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <Button
                  fullWidth
                  variant="secondary"
                  onClick={cameraMode === "POV" ? handleBackToOverview : handleViewFromSeat}
                >
                  {cameraMode === "POV" ? "🏟️ Return to Overview" : "👁️ View from this seat"}
                </Button>
                <Button
                  fullWidth
                  variant={isFocusedSelected ? "outline" : "primary"}
                  onClick={() => handleToggleSeat(focusedSeat)}
                >
                  {isFocusedSelected ? "✓ Remove from selection" : "+ Select this seat"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-text-tertiary border-b border-border-subtle">
              <div className="text-4xl mb-3">💺</div>
              <p className="font-medium text-text-primary">Select any seat in 3D</p>
              <p className="text-sm mt-1">Click an available seat to preview its first-person stage view.</p>
            </div>
          )}

          {selectedSeats.length > 0 && (
            <div className="p-6">
              <h4 className="text-sm font-semibold text-text-secondary mb-3">
                SELECTED ({selectedSeats.length}/10)
              </h4>
              <div className="space-y-2">
                {selectedSeats.map((seat) => (
                  <div
                    key={seat.id}
                    className="flex items-center justify-between p-3 bg-bg-primary rounded-xl"
                  >
                    <button
                      onClick={() => setFocusedSeat(seat)}
                      className="text-left hover:text-accent-coral transition-colors"
                    >
                      <p className="text-sm font-medium">
                        {seat.sectionName} · {seat.row}{seat.number}
                      </p>
                      <p className="text-xs text-text-tertiary">
                        ₹{seat.price.toLocaleString("en-IN")}
                      </p>
                    </button>
                    <button
                      onClick={() => handleRemoveSeat(seat.id)}
                      aria-label={`Remove seat ${seat.row}${seat.number}`}
                      className="text-text-tertiary hover:text-error transition-colors p-1"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-4 p-4 bg-accent-coral/10 border border-accent-coral/20 rounded-xl">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-text-secondary">Total</span>
                  <span className="text-2xl font-bold text-accent-coral">
                    ₹{totalPrice.toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="text-xs text-text-tertiary mt-1">
                  {selectedSeats.length} seat{selectedSeats.length > 1 ? "s" : ""} · Excl. fees &amp; taxes
                </p>
              </div>

              <Button
                fullWidth
                size="lg"
                className="mt-4"
                loading={isCreatingHold}
                onClick={handleProceedToCheckout}
              >
                Proceed to Checkout →
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile bottom sheet */}
      {(focusedSeat || selectedSeats.length > 0) && (
        <div className="lg:hidden glass-strong border-t border-border-subtle p-4 space-y-3">
          {focusedSeat && (
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-bold text-sm">
                  {focusedSeat.sectionName} · Row {focusedSeat.row} · Seat {focusedSeat.number}
                </p>
                <p className="text-accent-coral font-bold text-sm">
                  ₹{focusedSeat.price.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={cameraMode === "POV" ? handleBackToOverview : handleViewFromSeat}
                >
                  {cameraMode === "POV" ? "Overview" : "👁️ View"}
                </Button>
                <Button size="sm" onClick={() => handleToggleSeat(focusedSeat)}>
                  {isFocusedSelected ? "Remove" : "+ Add"}
                </Button>
              </div>
            </div>
          )}
          {selectedSeats.length > 0 && (
            <Button
              fullWidth
              size="sm"
              loading={isCreatingHold}
              onClick={handleProceedToCheckout}
            >
              Checkout ({selectedSeats.length} · ₹{totalPrice.toLocaleString("en-IN")}) →
            </Button>
          )}
        </div>
      )}
    </main>
  );
}

export default function VenuePage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen bg-bg-primary flex items-center justify-center text-text-secondary">
          Loading 3D venue...
        </div>
      }
    >
      <VenueViewerContent />
    </Suspense>
  );
}
