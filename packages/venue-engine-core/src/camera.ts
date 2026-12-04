/** Platform-agnostic 3D camera state machine and interpolation utilities. */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type CameraViewState =
  | 'OVERVIEW'
  | 'TOP_VIEW'
  | 'CENTRAL_STAGE'
  | 'SECTION_FOCUS'
  | 'VIP_PIT'
  | 'LOWER_BOWL'
  | 'MIDDLE_BOWL'
  | 'UPPER_BOWL'
  | 'OPEN_AIR'
  | 'SEAT_SELECTED'
  | 'POV_TRANSITION'
  | 'POV_ACTIVE'
  | 'RETURN_TRANSITION';

export interface CameraPose {
  position: Vec3;
  target: Vec3;
  fov: number;
}

export const DEFAULT_OVERVIEW_POSE: CameraPose = {
  position: { x: 0, y: 15, z: 14 },
  target: { x: 0, y: 0, z: -2 },
  fov: 60,
};

export const SECTION_FOCUS_POSES: Record<string, CameraPose> = {
  PLATINUM: { position: { x: 0, y: 6.5, z: 1.5 }, target: { x: 0, y: 0.4, z: -5.5 }, fov: 55 },
  GOLD: { position: { x: 0, y: 8.5, z: 5.5 }, target: { x: 0, y: 1.0, z: -1.8 }, fov: 55 },
  SILVER: { position: { x: 0, y: 10.5, z: 10.0 }, target: { x: 0, y: 1.8, z: 2.8 }, fov: 55 },
  GENERAL: { position: { x: 0, y: 12.0, z: 13.5 }, target: { x: 0, y: 2.6, z: 6.5 }, fov: 58 },
};

export const STADIUM_CAMERA_PRESETS: Record<string, CameraPose> = {
  OVERVIEW: { position: { x: 0, y: 34, z: 32 }, target: { x: 0, y: 2.2, z: 0 }, fov: 56 },
  TOP_VIEW: { position: { x: 0, y: 58, z: 0.01 }, target: { x: 0, y: 0, z: 0 }, fov: 54 },
  CENTRAL_STAGE: { position: { x: 8.5, y: 7.2, z: 10.5 }, target: { x: 0, y: 2.0, z: 0 }, fov: 55 },
  VIP_PIT: { position: { x: 5.5, y: 5.4, z: 11.2 }, target: { x: 0, y: 1.8, z: 0 }, fov: 58 },
  LOWER_BOWL: { position: { x: 14, y: 9.2, z: 16 }, target: { x: 0, y: 2.0, z: 0 }, fov: 56 },
  MIDDLE_BOWL: { position: { x: 18, y: 14.5, z: 20 }, target: { x: 0, y: 2.5, z: 0 }, fov: 56 },
  UPPER_BOWL: { position: { x: 21, y: 21.5, z: 23 }, target: { x: 0, y: 3.0, z: 0 }, fov: 58 },
  OPEN_AIR: { position: { x: -24, y: 30, z: 28 }, target: { x: 0, y: 3.0, z: 0 }, fov: 58 },
};

/** Compute eye-level first-person POV pose for any seat transform. */
export function computeSeatPovPose(
  seatPosition: Vec3,
  viewTarget: Vec3 = { x: 0, y: 2.5, z: -9 },
  eyeHeight = 1.2,
  fov = 72,
): CameraPose {
  return {
    position: {
      x: seatPosition.x,
      y: seatPosition.y + eyeHeight,
      z: seatPosition.z,
    },
    target: { ...viewTarget },
    fov,
  };
}

/**
 * Ensure POV camera coordinates stay cleanly above the stepped concrete floor
 * and clear of stage/balustrade clipping planes.
 */
export function clampPovPose(pose: CameraPose, minFloorY = 0.85): CameraPose {
  return {
    position: {
      x: pose.position.x,
      y: Math.max(minFloorY, pose.position.y),
      z: pose.position.z,
    },
    target: { ...pose.target },
    fov: Math.min(85, Math.max(45, pose.fov)),
  };
}

/** Linear interpolation for scalar values. */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Smoothstep cubic easing for cinematic camera transitions. */
export function smoothstep(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

/** Interpolate between two 3D vectors. */
export function lerpVec3(from: Vec3, to: Vec3, t: number): Vec3 {
  return {
    x: lerp(from.x, to.x, t),
    y: lerp(from.y, to.y, t),
    z: lerp(from.z, to.z, t),
  };
}

/** Euclidean distance between two 3D points. */
export function distanceVec3(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
