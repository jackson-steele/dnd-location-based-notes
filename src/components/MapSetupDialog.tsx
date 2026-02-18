import { useState, useEffect } from "react";
import { fetchMapFiles, createMap, uploadMapImage } from "../api";
import type { MapConfig } from "../types";

interface Props {
  onMapCreated: (map: MapConfig) => void;
}

export default function MapSetupDialog({ onMapCreated }: Props) {
  const [files, setFiles] = useState<string[]>([]);
  const [selected, setSelected] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchMapFiles().then((f) => {
      setFiles(f);
      if (f.length > 0) setSelected(f[0]);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setLoading(true);
    const map = await createMap(name || selected.replace(/\.[^.]+$/, ""), selected);
    onMapCreated(map);
    setLoading(false);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const result = await uploadMapImage(file);
    setFiles((prev) => [...prev, result.filename]);
    setSelected(result.filename);
  };

  return (
    <div className="setup-overlay">
      <div className="modal">
        <h2 className="modal-title">Welcome! Set Up Your First Map</h2>
        <p className="setup-desc">
          Place map images in <code>assets/maps/</code> or upload one below, then register it.
        </p>
        <form onSubmit={handleSubmit}>
          {files.length > 0 ? (
            <div className="form-group">
              <label>Select a map file</label>
              <select value={selected} onChange={(e) => setSelected(e.target.value)}>
                {files.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
          ) : (
            <p className="setup-empty">No map files found in assets/maps/</p>
          )}

          <div className="form-group">
            <label>Or upload a map image</label>
            <input type="file" accept="image/*" onChange={handleUpload} />
          </div>

          <div className="form-group">
            <label>Map name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={selected ? selected.replace(/\.[^.]+$/, "") : "My Map"}
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={!selected || loading}>
              {loading ? "Creating..." : "Create Map"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
