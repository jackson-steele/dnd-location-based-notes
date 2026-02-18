import { useState, useEffect, useCallback } from "react";
import type { MapConfig, DataPoint } from "./types";
import { CATEGORIES } from "./types";
import {
  fetchMaps,
  fetchPoints,
  createPoint,
  updatePoint,
  deletePoint,
  togglePointVisibility,
} from "./api";
import MapView from "./components/MapView";
import Toolbar from "./components/Toolbar";
import PointForm from "./components/PointForm";
import PointDetailModal from "./components/PointDetailModal";
import Sidebar from "./components/Sidebar";
import MapSetupDialog from "./components/MapSetupDialog";
import ManageMapsDialog from "./components/ManageMapsDialog";
import "./App.css";

export default function App() {
  const [maps, setMaps] = useState<MapConfig[]>([]);
  const [currentMapId, setCurrentMapId] = useState<string>("");
  const [points, setPoints] = useState<DataPoint[]>([]);
  const [addMode, setAddMode] = useState(false);
  const [dmView, setDmView] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [categoryFilters, setCategoryFilters] = useState<Set<string>>(new Set(CATEGORIES));

  // Modal states
  const [showPointForm, setShowPointForm] = useState(false);
  const [formCoords, setFormCoords] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [editingPoint, setEditingPoint] = useState<DataPoint | null>(null);
  const [selectedPoint, setSelectedPoint] = useState<DataPoint | null>(null);
  const [showManageMaps, setShowManageMaps] = useState(false);
  const [focusPointId, setFocusPointId] = useState<string | null>(null);

  const currentMap = maps.find((m) => m.id === currentMapId);

  // Load maps on mount
  useEffect(() => {
    fetchMaps().then((m) => {
      setMaps(m);
      if (m.length > 0) setCurrentMapId(m[0].id);
    });
  }, []);

  // Load points when map changes
  useEffect(() => {
    if (currentMapId) {
      fetchPoints(currentMapId).then(setPoints);
    }
  }, [currentMapId]);

  const refreshMaps = useCallback(async () => {
    const m = await fetchMaps();
    setMaps(m);
    if (m.length > 0 && !m.find((mm) => mm.id === currentMapId)) {
      setCurrentMapId(m[0].id);
    }
  }, [currentMapId]);

  const refreshPoints = useCallback(async () => {
    if (currentMapId) {
      const pts = await fetchPoints(currentMapId);
      setPoints(pts);
    }
  }, [currentMapId]);

  // Map click handler (add mode)
  const handleMapClick = useCallback((x: number, y: number) => {
    setFormCoords({ x, y });
    setEditingPoint(null);
    setShowPointForm(true);
  }, []);

  // Point click handler
  const handlePointClick = useCallback((point: DataPoint) => {
    setSelectedPoint(point);
  }, []);

  // Create or update point
  const handlePointSubmit = async (data: Partial<DataPoint>) => {
    if (editingPoint) {
      await updatePoint(editingPoint.id, data);
    } else {
      await createPoint(currentMapId, data);
    }
    setShowPointForm(false);
    setEditingPoint(null);
    setAddMode(false);
    refreshPoints();
  };

  // Delete point
  const handleDeletePoint = async () => {
    if (selectedPoint) {
      await deletePoint(selectedPoint.id);
      setSelectedPoint(null);
      refreshPoints();
    }
  };

  // Toggle visibility
  const handleToggleVisibility = async () => {
    if (selectedPoint) {
      const updated = await togglePointVisibility(selectedPoint.id);
      setSelectedPoint(updated);
      refreshPoints();
    }
  };

  // Edit from detail modal
  const handleEditPoint = () => {
    if (selectedPoint) {
      setEditingPoint(selectedPoint);
      setFormCoords({ x: selectedPoint.x, y: selectedPoint.y });
      setSelectedPoint(null);
      setShowPointForm(true);
    }
  };

  // Category filter toggle
  const handleToggleCategory = (cat: string) => {
    setCategoryFilters((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  // Sidebar point click: focus on map + open detail
  const handleSidebarPointClick = (point: DataPoint) => {
    setFocusPointId(point.id);
    setSelectedPoint(point);
  };

  // Export data
  const handleExport = () => {
    const data = JSON.stringify({ maps, points }, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dm-map-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import data
  const handleImport = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const text = await file.text();
      try {
        const data = JSON.parse(text);
        if (data.maps && data.points) {
          for (const map of data.maps) {
            try {
              await fetch("/api/maps", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: map.name, filename: map.filename }),
              });
            } catch { /* map may already exist */ }
          }
          alert("Maps imported. Points import requires matching map IDs - use the same assets folder.");
          refreshMaps();
        }
      } catch {
        alert("Invalid JSON file");
      }
    };
    input.click();
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      switch (e.key) {
        case "Escape":
          setShowPointForm(false);
          setSelectedPoint(null);
          setShowManageMaps(false);
          setAddMode(false);
          break;
        case "a":
        case "A":
          setAddMode((prev) => !prev);
          break;
        case "s":
        case "S":
          setSidebarOpen((prev) => !prev);
          break;
        case "f":
        case "F":
          if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
          } else {
            document.exitFullscreen();
          }
          break;
        case "/":
          e.preventDefault();
          setSidebarOpen(true);
          setTimeout(() => document.getElementById("sidebar-search")?.focus(), 100);
          break;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // No maps registered yet
  if (maps.length === 0) {
    return (
      <MapSetupDialog
        onMapCreated={(map) => {
          setMaps([map]);
          setCurrentMapId(map.id);
        }}
      />
    );
  }

  return (
    <div className="app">
      <Toolbar
        addMode={addMode}
        onToggleAddMode={() => setAddMode((prev) => !prev)}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        sidebarOpen={sidebarOpen}
        mapName={currentMap?.name || ""}
      />

      <Sidebar
        open={sidebarOpen}
        maps={maps}
        currentMapId={currentMapId}
        points={points}
        dmView={dmView}
        categoryFilters={categoryFilters}
        onSelectMap={(id) => { setCurrentMapId(id); setSidebarOpen(false); }}
        onToggleDmView={() => setDmView((prev) => !prev)}
        onToggleCategory={handleToggleCategory}
        onPointClick={handleSidebarPointClick}
        onExport={handleExport}
        onImport={handleImport}
        onManageMaps={() => setShowManageMaps(true)}
      />

      {currentMap && (
        <MapView
          map={currentMap}
          points={points}
          addMode={addMode}
          dmView={dmView}
          categoryFilters={categoryFilters}
          onMapClick={handleMapClick}
          onPointClick={handlePointClick}
          onPointDrag={async (id, x, y) => {
            await updatePoint(id, { x, y });
            refreshPoints();
          }}
          editingPointId={editingPoint?.id || null}
          focusPointId={focusPointId}
          onFocusHandled={() => setFocusPointId(null)}
        />
      )}

      {showPointForm && (
        <PointForm
          x={formCoords.x}
          y={formCoords.y}
          existingPoint={editingPoint}
          onSubmit={handlePointSubmit}
          onCancel={() => { setShowPointForm(false); setEditingPoint(null); }}
        />
      )}

      {selectedPoint && (
        <PointDetailModal
          point={selectedPoint}
          onClose={() => setSelectedPoint(null)}
          onEdit={handleEditPoint}
          onDelete={handleDeletePoint}
          onToggleVisibility={handleToggleVisibility}
        />
      )}

      {showManageMaps && (
        <ManageMapsDialog
          maps={maps}
          onClose={() => setShowManageMaps(false)}
          onRefresh={refreshMaps}
        />
      )}
    </div>
  );
}
