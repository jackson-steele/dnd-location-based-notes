import { useState } from "react";
import type { MapConfig, DataPoint, PointCategory } from "../types";
import { CATEGORIES, CATEGORY_COLORS } from "../types";

interface Props {
  open: boolean;
  maps: MapConfig[];
  currentMapId: string;
  points: DataPoint[];
  dmView: boolean;
  categoryFilters: Set<string>;
  onSelectMap: (id: string) => void;
  onToggleDmView: () => void;
  onToggleCategory: (cat: string) => void;
  onPointClick: (point: DataPoint) => void;
  onExport: () => void;
  onImport: () => void;
  onManageMaps: () => void;
}

export default function Sidebar({
  open,
  maps,
  currentMapId,
  points,
  dmView,
  categoryFilters,
  onSelectMap,
  onToggleDmView,
  onToggleCategory,
  onPointClick,
  onExport,
  onImport,
  onManageMaps,
}: Props) {
  const [search, setSearch] = useState("");

  const filtered = points.filter((p) => {
    if (!categoryFilters.has(p.category)) return false;
    if (!dmView && !p.visible) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.notes.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const grouped = CATEGORIES.reduce((acc, cat) => {
    const pts = filtered.filter((p) => p.category === cat);
    if (pts.length > 0) acc[cat] = pts;
    return acc;
  }, {} as Record<string, DataPoint[]>);

  return (
    <div className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="sidebar-content">
        <div className="sidebar-section">
          <h3>Maps</h3>
          <div className="map-list">
            {maps.map((m) => (
              <button
                key={m.id}
                className={`map-list-item ${m.id === currentMapId ? "active" : ""}`}
                onClick={() => onSelectMap(m.id)}
              >
                {m.name}
              </button>
            ))}
          </div>
          <button className="btn btn-secondary btn-sm" onClick={onManageMaps}>Manage Maps</button>
        </div>

        <div className="sidebar-section">
          <h3>Filters</h3>
          <div className="filter-list">
            {CATEGORIES.map((cat) => (
              <label key={cat} className="filter-item">
                <input
                  type="checkbox"
                  checked={categoryFilters.has(cat)}
                  onChange={() => onToggleCategory(cat)}
                />
                <span className="filter-dot" style={{ backgroundColor: CATEGORY_COLORS[cat] }} />
                <span>{cat.charAt(0).toUpperCase() + cat.slice(1)}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="sidebar-section">
          <label className="filter-item">
            <input type="checkbox" checked={dmView} onChange={onToggleDmView} />
            <span>DM View (show hidden)</span>
          </label>
        </div>

        <div className="sidebar-section">
          <h3>Search</h3>
          <input
            type="text"
            className="sidebar-search"
            placeholder="Search points..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            id="sidebar-search"
          />
        </div>

        <div className="sidebar-section sidebar-points">
          <h3>Points ({filtered.length})</h3>
          {Object.entries(grouped).map(([cat, pts]) => (
            <div key={cat} className="point-group">
              <h4 className="point-group-title">
                <span className="filter-dot" style={{ backgroundColor: CATEGORY_COLORS[cat as PointCategory] }} />
                {cat.charAt(0).toUpperCase() + cat.slice(1)} ({pts.length})
              </h4>
              {pts.map((p) => (
                <button
                  key={p.id}
                  className={`point-list-item ${!p.visible ? "point-hidden" : ""}`}
                  onClick={() => onPointClick(p)}
                >
                  {p.title}
                  {!p.visible && <span className="hidden-badge">hidden</span>}
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="sidebar-section sidebar-footer">
          <button className="btn btn-secondary btn-sm" onClick={onExport}>Export Data</button>
          <button className="btn btn-secondary btn-sm" onClick={onImport}>Import Data</button>
        </div>
      </div>
    </div>
  );
}
