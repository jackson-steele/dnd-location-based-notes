export type PointCategory = "npc" | "loot" | "room" | "trap" | "encounter" | "note" | "custom";

export interface MapConfig {
  id: string;
  name: string;
  filename: string;
  width: number;
  height: number;
}

export interface DataPoint {
  id: string;
  mapId: string;
  x: number;
  y: number;
  category: PointCategory;
  color: string;
  title: string;
  notes: string;
  images: string[];
  visible: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export const CATEGORY_COLORS: Record<PointCategory, string> = {
  npc: "#3b82f6",
  loot: "#eab308",
  room: "#8b5cf6",
  trap: "#ef4444",
  encounter: "#f97316",
  note: "#6b7280",
  custom: "#10b981",
};

export const CATEGORIES: PointCategory[] = ["npc", "loot", "room", "trap", "encounter", "note", "custom"];
