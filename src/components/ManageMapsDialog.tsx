import { useState, useEffect } from "react";
import type { MapConfig } from "../types";
import { fetchMapFiles, createMap, updateMap, deleteMap, uploadMapImage } from "../api";

interface Props {
  maps: MapConfig[];
  onClose: () => void;
  onRefresh: () => void;
}

export default function ManageMapsDialog({ maps, onClose, onRefresh }: Props) {
  const [files, setFiles] = useState<string[]>([]);
  const [newFile, setNewFile] = useState("");
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  useEffect(() => {
    fetchMapFiles().then(setFiles);
  }, []);

  const registeredFilenames = new Set(maps.map((m) => m.filename));
  const unregistered = files.filter((f) => !registeredFilenames.has(f));

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFile) return;
    await createMap(newName || newFile.replace(/\.[^.]+$/, ""), newFile);
    setNewFile("");
    setNewName("");
    onRefresh();
  };

  const handleRename = async (id: string) => {
    await updateMap(id, { name: editName });
    setEditingId(null);
    onRefresh();
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete map "${name}" and all its points?`)) return;
    await deleteMap(id);
    onRefresh();
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const result = await uploadMapImage(file);
    setFiles((prev) => [...prev, result.filename]);
    setNewFile(result.filename);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">Manage Maps</h2>

        <div className="manage-maps-list">
          {maps.map((m) => (
            <div key={m.id} className="manage-map-item">
              {editingId === m.id ? (
                <div className="manage-map-edit">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleRename(m.id)}
                  />
                  <button className="btn btn-primary btn-sm" onClick={() => handleRename(m.id)}>Save</button>
                  <button className="btn btn-secondary btn-sm" onClick={() => setEditingId(null)}>Cancel</button>
                </div>
              ) : (
                <>
                  <span className="manage-map-name">{m.name}</span>
                  <span className="manage-map-file">({m.filename})</span>
                  <div className="manage-map-actions">
                    <button className="btn btn-secondary btn-sm" onClick={() => { setEditingId(m.id); setEditName(m.name); }}>Rename</button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(m.id, m.name)}>Delete</button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        {unregistered.length > 0 && (
          <form onSubmit={handleAdd} className="manage-maps-add">
            <h3>Add New Map</h3>
            <select value={newFile} onChange={(e) => setNewFile(e.target.value)}>
              <option value="">Select file...</option>
              {unregistered.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Map name"
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={!newFile}>Add</button>
          </form>
        )}

        <div className="form-group">
          <label>Upload map image</label>
          <input type="file" accept="image/*" onChange={handleUpload} />
        </div>

        <div className="form-actions">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
