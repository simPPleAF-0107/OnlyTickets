import type { SeatCategory } from "@/types";

export interface SeatData {
  id: string;
  section: string;
  sectionName: string;
  tierCode?: string;
  sectorCode?: string;
  sectorName?: string;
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

export type CameraMode = "OVERVIEW" | "POV";

export interface CameraPresetPose {
  key: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov?: number;
}

export function toSeatCategory(name: string): SeatCategory {
  const lower = name.toLowerCase();
  if (lower.includes("platinum") || lower.includes("vip")) return "platinum";
  if (lower.includes("gold")) return "gold";
  if (lower.includes("silver")) return "silver";
  return "general";
}
