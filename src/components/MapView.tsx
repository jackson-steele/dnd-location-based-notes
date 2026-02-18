import { useEffect, useRef, useState, useCallback } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { MapConfig, DataPoint } from "../types";
import { CATEGORY_COLORS } from "../types";
import { getAssetUrl } from "../api";

interface Props {
  map: MapConfig;
  points: DataPoint[];
  addMode: boolean;
  dmView: boolean;
  categoryFilters: Set<string>;
  onMapClick: (x: number, y: number) => void;
  onPointClick: (point: DataPoint) => void;
  onPointDrag: (pointId: string, x: number, y: number) => void;
  editingPointId: string | null;
  focusPointId: string | null;
  onFocusHandled: () => void;
}

export default function MapView({
  map,
  points,
  addMode,
  dmView,
  categoryFilters,
  onMapClick,
  onPointClick,
  onPointDrag,
  editingPointId,
  focusPointId,
  onFocusHandled,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.CircleMarker>>(new Map());
  const imageOverlayRef = useRef<L.ImageOverlay | null>(null);

  // Initialize Leaflet map
  useEffect(() => {
    if (!containerRef.current || leafletMap.current) return;

    const lmap = L.map(containerRef.current, {
      crs: L.CRS.Simple,
      minZoom: -3,
      maxZoom: 4,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      attributionControl: false,
    });

    leafletMap.current = lmap;

    return () => {
      lmap.remove();
      leafletMap.current = null;
    };
  }, []);

  // Load map image
  useEffect(() => {
    const lmap = leafletMap.current;
    if (!lmap || !map) return;

    if (imageOverlayRef.current) {
      imageOverlayRef.current.remove();
    }

    const bounds: L.LatLngBoundsExpression = [
      [0, 0],
      [map.height, map.width],
    ];

    const overlay = L.imageOverlay(getAssetUrl(`maps/${map.filename}`), bounds);
    overlay.addTo(lmap);
    imageOverlayRef.current = overlay;

    lmap.fitBounds(bounds);
    lmap.setMaxBounds(L.latLngBounds([-map.height * 0.1, -map.width * 0.1], [map.height * 1.1, map.width * 1.1]));
  }, [map]);

  // Handle map clicks
  useEffect(() => {
    const lmap = leafletMap.current;
    if (!lmap) return;

    const handler = (e: L.LeafletMouseEvent) => {
      if (addMode) {
        onMapClick(Math.round(e.latlng.lng), Math.round(e.latlng.lat));
      }
    };
    lmap.on("click", handler);
    return () => { lmap.off("click", handler); };
  }, [addMode, onMapClick]);

  // Change cursor based on add mode
  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.style.cursor = addMode ? "crosshair" : "";
  }, [addMode]);

  // Render point markers
  useEffect(() => {
    const lmap = leafletMap.current;
    if (!lmap) return;

    // Remove old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    const filteredPoints = points.filter((p) => {
      if (!categoryFilters.has(p.category)) return false;
      if (!dmView && !p.visible) return false;
      return true;
    });

    filteredPoints.forEach((point) => {
      const isEditing = editingPointId === point.id;
      const marker = L.circleMarker([point.y, point.x], {
        radius: 8,
        fillColor: point.color || CATEGORY_COLORS[point.category] || "#10b981",
        color: "#1e293b",
        weight: 2,
        fillOpacity: !point.visible && dmView ? 0.35 : 0.9,
        opacity: !point.visible && dmView ? 0.4 : 1,
        className: isEditing ? "editing-marker" : "",
      });

      // Tooltip on hover
      marker.bindTooltip(point.title, {
        direction: "top",
        offset: [0, -10],
        className: "point-tooltip",
      });

      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        if (!addMode) {
          onPointClick(point);
        }
      });

      marker.addTo(lmap);
      markersRef.current.set(point.id, marker);
    });
  }, [points, addMode, dmView, categoryFilters, editingPointId, onPointClick]);

  // Focus on a specific point
  useEffect(() => {
    if (!focusPointId || !leafletMap.current) return;
    const point = points.find((p) => p.id === focusPointId);
    if (point) {
      leafletMap.current.setView([point.y, point.x], 1, { animate: true });
    }
    onFocusHandled();
  }, [focusPointId, points, onFocusHandled]);

  return <div ref={containerRef} className="map-container" />;
}
