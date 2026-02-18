import type { MapConfig, DataPoint } from "./types";

// --- Maps ---

export async function fetchMaps(): Promise<MapConfig[]> {
  const res = await fetch(`/api/maps`);
  return res.json();
}

export async function createMap(name: string, filename: string): Promise<MapConfig> {
  const res = await fetch(`/api/maps`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, filename }),
  });
  return res.json();
}

export async function updateMap(id: string, data: Partial<MapConfig>): Promise<MapConfig> {
  const res = await fetch(`/api/maps/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function deleteMap(id: string): Promise<void> {
  await fetch(`/api/maps/${id}`, { method: "DELETE" });
}

// --- Points ---

export async function fetchPoints(mapId: string): Promise<DataPoint[]> {
  const res = await fetch(`/api/maps/${mapId}/points`);
  return res.json();
}

export async function createPoint(mapId: string, data: Partial<DataPoint>): Promise<DataPoint> {
  const res = await fetch(`/api/maps/${mapId}/points`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function updatePoint(id: string, data: Partial<DataPoint>): Promise<DataPoint> {
  const res = await fetch(`/api/points/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function deletePoint(id: string): Promise<void> {
  await fetch(`/api/points/${id}`, { method: "DELETE" });
}

export async function togglePointVisibility(id: string): Promise<DataPoint> {
  const res = await fetch(`/api/points/${id}/visibility`, { method: "PATCH" });
  return res.json();
}

// --- Assets ---

export async function fetchMapFiles(): Promise<string[]> {
  const res = await fetch(`/api/assets/maps`);
  return res.json();
}

export async function fetchStatBlockFiles(): Promise<string[]> {
  const res = await fetch(`/api/assets/stat-blocks`);
  return res.json();
}

export async function uploadStatBlock(file: File): Promise<{ filename: string }> {
  const form = new FormData();
  form.append("image", file);
  const res = await fetch(`/api/assets/stat-blocks`, { method: "POST", body: form });
  return res.json();
}

export async function uploadMapImage(file: File): Promise<{ filename: string }> {
  const form = new FormData();
  form.append("image", file);
  const res = await fetch(`/api/assets/maps`, { method: "POST", body: form });
  return res.json();
}

export function getAssetUrl(path: string): string {
  return `/assets/${path}`;
}
