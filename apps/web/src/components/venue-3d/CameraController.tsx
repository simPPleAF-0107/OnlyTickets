"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { CameraMode } from "./types";

interface CameraControllerProps {
  mode: CameraMode;
  targetPosition: THREE.Vector3;
  targetLookAt: THREE.Vector3;
  targetFov?: number;
  transitionKey: number;
  maxDistance?: number;
  minFloorY?: number;
  onFpsSample?: (fps: number) => void;
}

/**
 * Smooth camera transition controller + floor-clamped OrbitControls
 * supporting both Cinema and 360-degree Stadium viewports.
 */
export default function CameraController({
  mode,
  targetPosition,
  targetLookAt,
  targetFov = 58,
  transitionKey,
  maxDistance = 80,
  minFloorY = 0.85,
  onFpsSample,
}: CameraControllerProps) {
  const { camera } = useThree();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controlsRef = useRef<any>(null);
  const animatingRef = useRef(true);
  const fpsAccumRef = useRef({ frames: 0, elapsedMs: 0, lastTs: 0 });

  useEffect(() => {
    animatingRef.current = true;
  }, [mode, transitionKey, targetPosition, targetLookAt, targetFov]);

  useFrame((_, delta) => {
    if (onFpsSample) {
      const now = performance.now();
      if (fpsAccumRef.current.lastTs === 0) {
        fpsAccumRef.current.lastTs = now;
      } else {
        fpsAccumRef.current.frames += 1;
        fpsAccumRef.current.elapsedMs = now - fpsAccumRef.current.lastTs;
        if (fpsAccumRef.current.elapsedMs >= 500) {
          const fps = Math.round((fpsAccumRef.current.frames * 1000) / fpsAccumRef.current.elapsedMs);
          onFpsSample(fps);
          fpsAccumRef.current.frames = 0;
          fpsAccumRef.current.lastTs = now;
        }
      }
    }

    if (animatingRef.current) {
      const factor = 1 - Math.exp(-5.2 * delta);
      camera.position.lerp(targetPosition, factor);

      if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, factor);
        camera.updateProjectionMatrix();
      }

      if (controlsRef.current) {
        controlsRef.current.target.lerp(targetLookAt, factor);
        controlsRef.current.update();
      }

      if (camera.position.distanceTo(targetPosition) < 0.08) {
        camera.position.copy(targetPosition);
        if (camera instanceof THREE.PerspectiveCamera) {
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
        }
        if (controlsRef.current) {
          controlsRef.current.target.copy(targetLookAt);
          controlsRef.current.update();
        }
        animatingRef.current = false;
      }
    }

    if (camera.position.y < minFloorY) {
      camera.position.y = minFloorY;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={mode === "OVERVIEW"}
      enableZoom={true}
      enableRotate={true}
      minDistance={mode === "POV" ? 0.05 : 4}
      maxDistance={mode === "POV" ? 2.5 : maxDistance}
      minPolarAngle={mode === "POV" ? 0.45 : 0.12}
      maxPolarAngle={mode === "POV" ? 2.15 : Math.PI / 2.06}
      dampingFactor={0.08}
      enableDamping
    />
  );
}
