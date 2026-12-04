"use client";

import { Suspense, useState, useMemo, useCallback, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Canvas } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import {
  buildAuditoriumSeats,
  buildConcertStadiumSeats,
  clampPovPose,
  DEFAULT_OVERVIEW_POSE,
  SECTION_FOCUS_POSES,
  STADIUM_CAMERA_PRESETS,
  type ConcertStadiumConfig,
  type StadiumStageMode,
} from "@venu/venue-engine-core";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import CinemaScene from "@/components/venue-3d/CinemaScene";
import StadiumScene from "@/components/venue-3d/StadiumScene";
import SeatInstances from "@/components/venue-3d/SeatInstances";
import CameraController from "@/components/venue-3d/CameraController";
import { toSeatCategory, type CameraMode, type CameraPresetPose, type SeatData } from "@/components/venue-3d/types";
import { useSeatMap } from "@/hooks/useApi";
import { useSeatSync, type SeatSyncEventName } from "@/hooks/useSeatSync";
import { useAuthStore } from "@/stores/authStore";
import { useBookingStore } from "@/stores/bookingStore";
import { useVenueStore } from "@/stores/venueStore";
import { ApiError, getAccessToken } from "@/lib/api";
import type { Seat } from "@/types";

const CINEMA_PRESET_ITEMS: CameraPresetPose[] = [
  { key: "OVERVIEW", label: "Full Venue", position: [0, 15, 14], target: [0, 0, -2], fov: 60 },
  {
    key: "PLATINUM",
    label: "Platinum",
    position: [SECTION_FOCUS_POSES.PLATINUM.position.x, SECTION_FOCUS_POSES.PLATINUM.position.y, SECTION_FOCUS_POSES.PLATINUM.position.z],
    target: [SECTION_FOCUS_POSES.PLATINUM.target.x, SECTION_FOCUS_POSES.PLATINUM.target.y, SECTION_FOCUS_POSES.PLATINUM.target.z],
    fov: 55,
  },
  {
    key: "GOLD",
    label: "Gold",
    position: [SECTION_FOCUS_POSES.GOLD.position.x, SECTION_FOCUS_POSES.GOLD.position.y, SECTION_FOCUS_POSES.GOLD.position.z],
    target: [SECTION_FOCUS_POSES.GOLD.target.x, SECTION_FOCUS_POSES.GOLD.target.y, SECTION_FOCUS_POSES.GOLD.target.z],
    fov: 55,
  },
  {
    key: "SILVER",
    label: "Silver",
    position: [SECTION_FOCUS_POSES.SILVER.position.x, SECTION_FOCUS_POSES.SILVER.position.y, SECTION_FOCUS_POSES.SILVER.position.z],
    target: [SECTION_FOCUS_POSES.SILVER.target.x, SECTION_FOCUS_POSES.SILVER.target.y, SECTION_FOCUS_POSES.SILVER.target.z],
    fov: 55,
  },
  {
    key: "GENERAL",
    label: "General",
    position: [SECTION_FOCUS_POSES.GENERAL.position.x, SECTION_FOCUS_POSES.GENERAL.position.y, SECTION_FOCUS_POSES.GENERAL.position.z],
    target: [SECTION_FOCUS_POSES.GENERAL.target.x, SECTION_FOCUS_POSES.GENERAL.target.y, SECTION_FOCUS_POSES.GENERAL.target.z],
    fov: 58,
  },
];

const STADIUM_PRESET_ITEMS: CameraPresetPose[] = [
  {
    key: "OVERVIEW",
    label: "Overview",
    position: [STADIUM_CAMERA_PRESETS.OVERVIEW.position.x, STADIUM_CAMERA_PRESETS.OVERVIEW.position.y, STADIUM_CAMERA_PRESETS.OVERVIEW.position.z],
    target: [STADIUM_CAMERA_PRESETS.OVERVIEW.target.x, STADIUM_CAMERA_PRESETS.OVERVIEW.target.y, STADIUM_CAMERA_PRESETS.OVERVIEW.target.z],
    fov: STADIUM_CAMERA_PRESETS.OVERVIEW.fov,
  },
  {
    key: "TOP_VIEW",
    label: "Top View",
    position: [STADIUM_CAMERA_PRESETS.TOP_VIEW.position.x, STADIUM_CAMERA_PRESETS.TOP_VIEW.position.y, STADIUM_CAMERA_PRESETS.TOP_VIEW.position.z],
    target: [STADIUM_CAMERA_PRESETS.TOP_VIEW.target.x, STADIUM_CAMERA_PRESETS.TOP_VIEW.target.y, STADIUM_CAMERA_PRESETS.TOP_VIEW.target.z],
    fov: STADIUM_CAMERA_PRESETS.TOP_VIEW.fov,
  },
  {
    key: "CENTRAL_STAGE",
    label: "Central Stage",
    position: [STADIUM_CAMERA_PRESETS.CENTRAL_STAGE.position.x, STADIUM_CAMERA_PRESETS.CENTRAL_STAGE.position.y, STADIUM_CAMERA_PRESETS.CENTRAL_STAGE.position.z],
    target: [STADIUM_CAMERA_PRESETS.CENTRAL_STAGE.target.x, STADIUM_CAMERA_PRESETS.CENTRAL_STAGE.target.y, STADIUM_CAMERA_PRESETS.CENTRAL_STAGE.target.z],
    fov: STADIUM_CAMERA_PRESETS.CENTRAL_STAGE.fov,
  },
  {
    key: "VIP_PIT",
    label: "VIP Pit",
    position: [STADIUM_CAMERA_PRESETS.VIP_PIT.position.x, STADIUM_CAMERA_PRESETS.VIP_PIT.position.y, STADIUM_CAMERA_PRESETS.VIP_PIT.position.z],
    target: [STADIUM_CAMERA_PRESETS.VIP_PIT.target.x, STADIUM_CAMERA_PRESETS.VIP_PIT.target.y, STADIUM_CAMERA_PRESETS.VIP_PIT.target.z],
    fov: STADIUM_CAMERA_PRESETS.VIP_PIT.fov,
  },
  {
    key: "LOWER_BOWL",
    label: "Lower Bowl",
    position: [STADIUM_CAMERA_PRESETS.LOWER_BOWL.position.x, STADIUM_CAMERA_PRESETS.LOWER_BOWL.position.y, STADIUM_CAMERA_PRESETS.LOWER_BOWL.position.z],
    target: [STADIUM_CAMERA_PRESETS.LOWER_BOWL.target.x, STADIUM_CAMERA_PRESETS.LOWER_BOWL.target.y, STADIUM_CAMERA_PRESETS.LOWER_BOWL.target.z],
    fov: STADIUM_CAMERA_PRESETS.LOWER_BOWL.fov,
  },
  {
    key: "MIDDLE_BOWL",
    label: "Middle Bowl",
    position: [STADIUM_CAMERA_PRESETS.MIDDLE_BOWL.position.x, STADIUM_CAMERA_PRESETS.MIDDLE_BOWL.position.y, STADIUM_CAMERA_PRESETS.MIDDLE_BOWL.position.z],
    target: [STADIUM_CAMERA_PRESETS.MIDDLE_BOWL.target.x, STADIUM_CAMERA_PRESETS.MIDDLE_BOWL.target.y, STADIUM_CAMERA_PRESETS.MIDDLE_BOWL.target.z],
    fov: STADIUM_CAMERA_PRESETS.MIDDLE_BOWL.fov,
  },
  {
    key: "UPPER_BOWL",
    label: "Upper Bowl",
    position: [STADIUM_CAMERA_PRESETS.UPPER_BOWL.position.x, STADIUM_CAMERA_PRESETS.UPPER_BOWL.position.y, STADIUM_CAMERA_PRESETS.UPPER_BOWL.position.z],
    target: [STADIUM_CAMERA_PRESETS.UPPER_BOWL.target.x, STADIUM_CAMERA_PRESETS.UPPER_BOWL.target.y, STADIUM_CAMERA_PRESETS.UPPER_BOWL.target.z],
    fov: STADIUM_CAMERA_PRESETS.UPPER_BOWL.fov,
  },
  {
    key: "OPEN_AIR",
    label: "Open-Air",
    position: [STADIUM_CAMERA_PRESETS.OPEN_AIR.position.x, STADIUM_CAMERA_PRESETS.OPEN_AIR.position.y, STADIUM_CAMERA_PRESETS.OPEN_AIR.position.z],
    target: [STADIUM_CAMERA_PRESETS.OPEN_AIR.target.x, STADIUM_CAMERA_PRESETS.OPEN_AIR.target.y, STADIUM_CAMERA_PRESETS.OPEN_AIR.target.z],
    fov: STADIUM_CAMERA_PRESETS.OPEN_AIR.fov,
  },
];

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

  const isStadium = useMemo(() => {
    const vType = liveSeatMap?.venue_type;
    if (vType) {
      return vType === "STADIUM" || vType === "ARENA" || vType === "OUTDOOR";
    }
    return routeScheduleId.toLowerCase().includes("stadium");
  }, [liveSeatMap?.venue_type, routeScheduleId]);

  const stageModeFromConfig: StadiumStageMode = useMemo(() => {
    const cfgMode = liveSeatMap?.stage_configuration?.mode;
    if (cfgMode === "SPORTS") return "SPORTS";
    if (routeScheduleId.toLowerCase().includes("sports")) return "SPORTS";
    return "CONCERT";
  }, [liveSeatMap?.stage_configuration, routeScheduleId]);

  const defaultOpenAir = useMemo(() => {
    if (typeof liveSeatMap?.environment_settings?.open_air === "boolean") {
      return liveSeatMap.environment_settings.open_air;
    }
    return stageModeFromConfig === "SPORTS" || routeScheduleId.toLowerCase().includes("open");
  }, [liveSeatMap?.environment_settings, stageModeFromConfig, routeScheduleId]);

  const [openAirMode, setOpenAirMode] = useState(false);
  useEffect(() => {
    setOpenAirMode(defaultOpenAir);
  }, [defaultOpenAir]);

  const stadiumConfig = useMemo<Partial<ConcertStadiumConfig>>(
    () => ({
      mode: stageModeFromConfig,
      openAir: openAirMode,
    }),
    [stageModeFromConfig, openAirMode],
  );

  const seats: SeatData[] = useMemo(() => {
    if (liveSeatMap && liveSeatMap.seats.length > 0) {
      return liveSeatMap.seats.map((s) => {
        const catName = s.category_name || s.section_name || "General";
        const target = s.view_target ?? (isStadium ? { x: 0, y: 2.2, z: 0 } : { x: 0, y: 2.5, z: -9 });
        const yaw =
          typeof s.rotation?.y === "number" && s.rotation.y !== 0
            ? s.rotation.y
            : isStadium
              ? Math.atan2(s.position.x - target.x, s.position.z - target.z)
              : -Math.atan2(s.position.x, Math.max(1, s.position.z - target.z)) * 0.35;

        return {
          id: s.id,
          section: s.section_code || catName.toUpperCase(),
          sectionName: s.section_name || catName,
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

    if (isStadium) {
      return buildConcertStadiumSeats(stadiumConfig).map((node) => ({
        id: node.id,
        section: node.section,
        sectionName: node.sectionName,
        tierCode: node.tierCode,
        sectorCode: node.sectorCode,
        sectorName: node.sectorName,
        seatCategory: toSeatCategory(node.categoryName),
        row: node.row,
        number: node.number,
        position: node.position,
        rotation: node.rotation,
        eyeHeight: node.eyeHeight,
        viewTarget: [node.viewTarget.x, node.viewTarget.y, node.viewTarget.z],
        color: node.color,
        price: node.price,
        status: node.status,
        categoryName: node.categoryName,
        isAccessible: node.isAccessible,
      }));
    }

    return buildAuditoriumSeats().map((node) => ({
      id: node.id,
      section: node.section,
      sectionName: node.sectionName,
      seatCategory: toSeatCategory(node.categoryName),
      row: node.row,
      number: node.number,
      position: node.position,
      rotation: node.rotation,
      eyeHeight: node.eyeHeight,
      viewTarget: [node.viewTarget.x, node.viewTarget.y, node.viewTarget.z],
      color: node.color,
      price: node.price,
      status: node.status,
      categoryName: node.categoryName,
      isAccessible: node.isAccessible,
    }));
  }, [liveSeatMap, isStadium, stadiumConfig]);

  const [focusedSeat, setFocusedSeat] = useState<SeatData | null>(null);
  const [hoveredSeatId, setHoveredSeatId] = useState<string | null>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>("OVERVIEW");
  const [selectedSeats, setSelectedSeats] = useState<SeatData[]>([]);
  const [activePreset, setActivePreset] = useState<string>("OVERVIEW");
  const [transitionKey, setTransitionKey] = useState(0);
  const [liveFps, setLiveFps] = useState<number | null>(null);

  const hoveredSeat = useMemo(
    () => (hoveredSeatId ? seats.find((s) => s.id === hoveredSeatId) ?? null : null),
    [seats, hoveredSeatId],
  );

  const { connectionState } = useSeatSync({
    routeScheduleId,
    canonicalScheduleId: liveSeatMap?.schedule_id,
    enabled: isLiveFromApi,
    onSeatsChanged: useCallback((event: SeatSyncEventName, changedIds: string[]) => {
      if (event === "SEAT_HELD" || event === "SEAT_SOLD") {
        const changedSet = new Set(changedIds);
        setSelectedSeats((prev) => {
          const filtered = prev.filter((s) => !changedSet.has(s.id));
          if (filtered.length < prev.length) {
            toast.error("One or more seats in your selection were just claimed by another fan.");
          }
          return filtered;
        });
        setFocusedSeat((prev) =>
          prev && changedSet.has(prev.id)
            ? { ...prev, status: event === "SEAT_HELD" ? "HELD" : "SOLD" }
            : prev,
        );
      } else if (event === "SEAT_RELEASED") {
        const changedSet = new Set(changedIds);
        setFocusedSeat((prev) =>
          prev && changedSet.has(prev.id) ? { ...prev, status: "AVAILABLE" } : prev,
        );
      }
    }, []),
  });

  const presetItems = isStadium ? STADIUM_PRESET_ITEMS : CINEMA_PRESET_ITEMS;

  const currentPreset = useMemo(() => {
    return presetItems.find((p) => p.key === activePreset) ?? presetItems[0];
  }, [presetItems, activePreset]);

  const overviewPos = useMemo(
    () => new THREE.Vector3(...currentPreset.position),
    [currentPreset],
  );
  const overviewTarget = useMemo(
    () => new THREE.Vector3(...currentPreset.target),
    [currentPreset],
  );
  const overviewFov = currentPreset.fov ?? (isStadium ? 56 : DEFAULT_OVERVIEW_POSE.fov);

  const clampedPov = useMemo(() => {
    if (!focusedSeat) return null;
    const rawPose = {
      position: {
        x: focusedSeat.position[0],
        y: focusedSeat.position[1] + focusedSeat.eyeHeight,
        z: focusedSeat.position[2],
      },
      target: {
        x: focusedSeat.viewTarget[0],
        y: focusedSeat.viewTarget[1],
        z: focusedSeat.viewTarget[2],
      },
      fov: isStadium ? 70 : 72,
    };
    return clampPovPose(rawPose, Math.max(0.85, focusedSeat.position[1] + 0.9));
  }, [focusedSeat, isStadium]);

  const povPosition = useMemo(
    () =>
      clampedPov
        ? new THREE.Vector3(clampedPov.position.x, clampedPov.position.y, clampedPov.position.z)
        : overviewPos,
    [clampedPov, overviewPos],
  );

  const povTarget = useMemo(
    () =>
      clampedPov
        ? new THREE.Vector3(clampedPov.target.x, clampedPov.target.y, clampedPov.target.z)
        : new THREE.Vector3(0, isStadium ? 2.2 : 2.5, isStadium ? 0 : -9),
    [clampedPov, isStadium],
  );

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
    if (isStadium && sectionKey === "OPEN_AIR") {
      setOpenAirMode(true);
    }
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
        const numericSeat = Number.parseInt(s.number.replace(/\D+/g, ""), 10) || 1;
        const storeSeat: Seat = {
          id: s.id,
          sectionId: s.section,
          row: Math.max(1, s.row.charCodeAt(0) - 64),
          number: numericSeat,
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
      const byTier = new Map<string, { name: string; color: string; price: string }>();
      liveSeatMap.sections.forEach((sec) => {
        const key = sec.name.split(" · ")[0] || sec.name;
        if (!byTier.has(key)) {
          byTier.set(key, {
            name: key,
            color: sec.color,
            price: `₹${Math.round(sec.starting_price_minor / 100).toLocaleString("en-IN")}`,
          });
        }
      });
      return Array.from(byTier.values());
    }
    return isStadium
      ? [
          { name: "VIP Pit", color: "#A855F7", price: "₹5,000" },
          { name: "Gold Lower Bowl", color: "#D9AA43", price: "₹3,500" },
          { name: "Silver Middle Bowl", color: "#6B8CFF", price: "₹2,000" },
          { name: "General Upper Bowl", color: "#36B889", price: "₹800" },
        ]
      : [
          { name: "Platinum", color: "#A855F7", price: "₹5,000" },
          { name: "Gold", color: "#D9AA43", price: "₹3,500" },
          { name: "Silver", color: "#6B8CFF", price: "₹2,000" },
          { name: "General", color: "#36B889", price: "₹800" },
        ];
  }, [liveSeatMap, isStadium]);

  const initialCameraPos: [number, number, number] = isStadium
    ? [STADIUM_CAMERA_PRESETS.OVERVIEW.position.x, STADIUM_CAMERA_PRESETS.OVERVIEW.position.y, STADIUM_CAMERA_PRESETS.OVERVIEW.position.z]
    : [0, 15, 14];

  return (
    <main className="h-screen flex flex-col bg-bg-primary overflow-hidden">
      {/* Top bar */}
      <div className="glass-strong border-b border-border-subtle px-4 py-2.5 flex items-center justify-between gap-3 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/events" className="text-text-secondary hover:text-text-primary transition-colors p-1">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-bold font-[var(--font-display)] text-sm sm:text-base truncate">
                {liveSeatMap?.venue_name ||
                  (isStadium ? "Kalinga Arena — Concert Stadium" : "VENU Cinema — Bhubaneswar")}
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
              {isLiveFromApi && (
                <span
                  data-testid="ws-sync-badge"
                  className={`hidden sm:inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                    connectionState === "live"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-amber-500/15 text-amber-300"
                  }`}
                >
                  ● {connectionState === "live" ? "Live Sync" : connectionState === "reconnecting" ? "Syncing..." : "Connecting"}
                </span>
              )}
              {isStadium && (
                <button
                  data-testid="toggle-open-air"
                  onClick={() => setOpenAirMode((v) => !v)}
                  className={`hidden sm:inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-semibold border transition-colors ${
                    openAirMode
                      ? "bg-accent-blue/20 text-accent-blue border-accent-blue/40"
                      : "bg-white/5 text-text-secondary border-white/10 hover:text-white"
                  }`}
                >
                  {openAirMode ? "🌌 Open-Air Roof" : "🏟️ Arena Roof"}
                </button>
              )}
            </div>
            <p className="text-xs text-text-tertiary truncate">
              {liveSeatMap?.event_title || (isStadium ? "360° Concert Arena" : "Featured Event")} ·{" "}
              {seats.filter((s) => s.status === "AVAILABLE").length} / {seats.length} seats available
            </p>
          </div>
        </div>

        {/* Camera Presets Quick-Jump Bar */}
        <div className="hidden lg:flex items-center gap-1 bg-bg-primary/60 p-1 rounded-xl border border-border-subtle overflow-x-auto max-w-[54vw]">
          {presetItems.map((item) => (
            <button
              key={item.key}
              data-testid={`preset-${item.key}`}
              onClick={() => handlePresetClick(item.key)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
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

      {/* Compact mobile camera preset strip */}
      <div className="lg:hidden flex items-center gap-1.5 px-3 py-1.5 bg-bg-surface/80 border-b border-border-subtle overflow-x-auto">
        {presetItems.map((item) => (
          <button
            key={item.key}
            onClick={() => handlePresetClick(item.key)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
              cameraMode === "OVERVIEW" && activePreset === item.key
                ? "bg-accent-coral text-white"
                : "bg-bg-primary/50 text-text-secondary"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex-1 flex relative min-h-0">
        {/* 3D Canvas */}
        <div className="flex-1 relative">
          <Canvas shadows dpr={[1, 1.5]}>
            <PerspectiveCamera
              makeDefault
              position={initialCameraPos}
              fov={cameraMode === "POV" ? (clampedPov?.fov ?? 70) : overviewFov}
            />

            <CameraController
              mode={cameraMode}
              targetPosition={cameraMode === "POV" ? povPosition : overviewPos}
              targetLookAt={cameraMode === "POV" ? povTarget : overviewTarget}
              targetFov={cameraMode === "POV" ? (clampedPov?.fov ?? 70) : overviewFov}
              transitionKey={transitionKey}
              maxDistance={isStadium ? 82 : 38}
              minFloorY={focusedSeat && cameraMode === "POV" ? Math.max(0.85, focusedSeat.position[1] + 0.9) : 0.85}
              onFpsSample={setLiveFps}
            />

            {isStadium ? <StadiumScene config={stadiumConfig} /> : <CinemaScene />}

            <SeatInstances
              seats={seats}
              focusedSeatId={focusedSeat?.id ?? null}
              selectedSeatIds={selectedSeatIds}
              hoveredSeatId={hoveredSeatId}
              onSeatClick={handleSeatClick}
              onSeatHover={setHoveredSeatId}
            />
          </Canvas>

          {hoveredSeat && (
            <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 glass-strong px-3 py-1.5 rounded-xl text-xs whitespace-nowrap shadow-lg border border-white/10">
              <span className="font-semibold text-white">
                {hoveredSeat.sectionName} · {hoveredSeat.row}{hoveredSeat.number}
              </span>
              <span className="text-accent-coral ml-2 font-bold">
                ₹{hoveredSeat.price.toLocaleString("en-IN")}
              </span>
            </div>
          )}

          {cameraMode === "POV" && focusedSeat && (
            <div className="absolute top-4 left-4 glass-strong rounded-xl px-4 py-3 border border-accent-coral/30">
              <p className="text-xs text-accent-coral font-semibold">👁️ First-Person Seat View</p>
              <p className="text-sm font-bold mt-1">
                {focusedSeat.sectionName} · Row {focusedSeat.row} · Seat {focusedSeat.number}
              </p>
              <p className="text-xs text-text-tertiary mt-1">Drag or swipe to look around the venue</p>
            </div>
          )}

          {/* Legend & Performance HUD */}
          <div className="hidden sm:block absolute bottom-4 left-4 glass rounded-xl p-4 space-y-2 min-w-[205px]">
            <div className="flex items-center justify-between gap-2 mb-2">
              <p className="text-xs font-semibold text-text-secondary">SEAT CATEGORIES</p>
              {liveFps !== null && (
                <span
                  data-testid="venue-fps-badge"
                  className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-text-tertiary"
                >
                  {liveFps} FPS
                </span>
              )}
            </div>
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
              <div className="w-3 h-3 rounded-sm bg-[#4B4E58]" />
              <span className="text-text-secondary flex-1">Sold</span>
            </div>
          </div>
        </div>

        {/* Right inspector & checkout panel */}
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
              <div className="text-4xl mb-3">{isStadium ? "🏟️" : "💺"}</div>
              <p className="font-medium text-text-primary">Select any seat in 3D</p>
              <p className="text-sm mt-1">
                {isStadium
                  ? "Use the tier camera buttons or orbit 360° around the stadium to inspect any seat view."
                  : "Click an available seat to preview its first-person stage view."}
              </p>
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
