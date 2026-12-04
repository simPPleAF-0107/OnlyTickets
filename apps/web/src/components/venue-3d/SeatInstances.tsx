"use client";

import { useEffect, useMemo, useRef } from "react";
import { Html } from "@react-three/drei";
import toast from "react-hot-toast";
import * as THREE from "three";
import type { SeatData } from "./types";

interface SeatInstancesProps {
  seats: SeatData[];
  focusedSeatId: string | null;
  selectedSeatIds: Set<string>;
  hoveredSeatId: string | null;
  onSeatClick: (seat: SeatData) => void;
  onSeatHover: (seatId: string | null) => void;
}

/**
 * Instanced 3D auditorium/stadium seats with cushioned base + sloped backrest
 * oriented toward the stage (-Z local forward) for minimal draw calls.
 */
export default function SeatInstances({
  seats,
  focusedSeatId,
  selectedSeatIds,
  hoveredSeatId,
  onSeatClick,
  onSeatHover,
}: SeatInstancesProps) {
  const cushionRef = useRef<THREE.InstancedMesh>(null);
  const backrestRef = useRef<THREE.InstancedMesh>(null);
  const tempObject = useMemo(() => new THREE.Object3D(), []);
  const backOffset = useMemo(() => new THREE.Vector3(), []);
  const backPos = useMemo(() => new THREE.Vector3(), []);
  const quat = useMemo(() => new THREE.Quaternion(), []);
  const euler = useMemo(() => new THREE.Euler(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const cushionMesh = cushionRef.current;
    const backrestMesh = backrestRef.current;
    if (!cushionMesh || !backrestMesh) return;

    seats.forEach((seat, i) => {
      const isSelected = selectedSeatIds.has(seat.id) || seat.id === focusedSeatId;
      const scale = isSelected ? 1.12 : seat.id === hoveredSeatId ? 1.08 : 1.0;

      // Base seat cushion slightly raised off deck riser
      tempObject.position.set(seat.position[0], seat.position[1] + 0.14 * scale, seat.position[2]);
      tempObject.rotation.set(...seat.rotation);
      tempObject.scale.set(scale, scale, scale);
      tempObject.updateMatrix();
      cushionMesh.setMatrixAt(i, tempObject.matrix);

      // Sloped backrest behind seat (+Z in local seat space -> outward from stage)
      euler.set(...seat.rotation);
      quat.setFromEuler(euler);
      backOffset.set(0, 0.34 * scale, 0.16 * scale).applyQuaternion(quat);
      backPos.set(seat.position[0], seat.position[1], seat.position[2]).add(backOffset);

      tempObject.position.copy(backPos);
      tempObject.rotation.set(seat.rotation[0] - 0.12, seat.rotation[1], seat.rotation[2]);
      tempObject.scale.set(scale, scale, scale);
      tempObject.updateMatrix();
      backrestMesh.setMatrixAt(i, tempObject.matrix);

      let color = seat.color;
      if (seat.status === "SOLD" || seat.status === "BLOCKED") color = "#4B4E58";
      else if (seat.status === "HELD") color = "#E7B451";
      if (selectedSeatIds.has(seat.id)) color = "#FF6542";
      if (seat.id === focusedSeatId) color = "#FF8669";
      else if (seat.id === hoveredSeatId && seat.status === "AVAILABLE" && !selectedSeatIds.has(seat.id)) {
        color = "#FFFFFF";
      }

      tempColor.set(color);
      cushionMesh.setColorAt(i, tempColor);
      backrestMesh.setColorAt(i, tempColor.clone().multiplyScalar(0.86));
    });

    cushionMesh.instanceMatrix.needsUpdate = true;
    backrestMesh.instanceMatrix.needsUpdate = true;
    if (cushionMesh.instanceColor) cushionMesh.instanceColor.needsUpdate = true;
    if (backrestMesh.instanceColor) backrestMesh.instanceColor.needsUpdate = true;
  }, [seats, focusedSeatId, selectedSeatIds, hoveredSeatId, tempObject, backOffset, backPos, quat, euler, tempColor]);

  const hoveredSeat = useMemo(
    () => (hoveredSeatId ? seats.find((s) => s.id === hoveredSeatId) ?? null : null),
    [seats, hoveredSeatId],
  );

  const handlePointerMove = (e: { stopPropagation: () => void; instanceId?: number }) => {
    e.stopPropagation();
    const idx = e.instanceId;
    if (idx !== undefined && seats[idx]?.status === "AVAILABLE") {
      onSeatHover(seats[idx].id);
      document.body.style.cursor = "pointer";
    } else {
      onSeatHover(null);
      document.body.style.cursor = "default";
    }
  };

  const handlePointerOut = () => {
    onSeatHover(null);
    document.body.style.cursor = "default";
  };

  const handleClick = (e: { stopPropagation: () => void; instanceId?: number }) => {
    e.stopPropagation();
    const idx = e.instanceId;
    if (idx !== undefined && seats[idx]) {
      const clicked = seats[idx];
      if (clicked.status === "AVAILABLE") {
        onSeatClick(clicked);
      } else {
        toast.error(`Seat ${clicked.row}${clicked.number} is ${clicked.status.toLowerCase()}`);
      }
    }
  };

  const count = Math.max(1, seats.length);

  return (
    <>
      <instancedMesh
        ref={cushionRef}
        args={[undefined, undefined, count]}
        castShadow
        receiveShadow
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <boxGeometry args={[0.44, 0.14, 0.38]} />
        <meshStandardMaterial roughness={0.42} metalness={0.22} />
      </instancedMesh>

      <instancedMesh
        ref={backrestRef}
        args={[undefined, undefined, count]}
        castShadow
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <boxGeometry args={[0.42, 0.36, 0.1]} />
        <meshStandardMaterial roughness={0.45} metalness={0.25} />
      </instancedMesh>

      {hoveredSeat && (
        <Html position={[hoveredSeat.position[0], hoveredSeat.position[1] + 0.72, hoveredSeat.position[2]]} center>
          <div className="glass-strong px-2.5 py-1 rounded-lg text-[11px] whitespace-nowrap pointer-events-none shadow-lg border border-white/10">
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
