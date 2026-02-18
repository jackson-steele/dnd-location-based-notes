import { useState, useEffect } from "react";
import type { DataPoint, PointCategory } from "../types";
import { CATEGORIES, CATEGORY_COLORS } from "../types";
import { fetchStatBlockFiles, uploadStatBlock } from "../api";

interface Props {
  x: number;
  y: number;
  existingPoint?: DataPoint | null;
  onSubmit: (data: Partial<DataPoint>) => void;
  onCancel: () => void;
}

export default function PointForm({ x, y, existingPoint, onSubmit, onCancel }: Props) {
  const [title, setTitle] = useState(existingPoint?.title || "");
  const [category, setCategory] = useState<PointCategory>(existingPoint?.category || "note");
  const [color, setColor] = useState(existingPoint?.color || CATEGORY_COLORS["note"]);
  const [notes, setNotes] = useState(existingPoint?.notes || "");
  const [tags, setTags] = useState(existingPoint?.tags?.join(", ") || "");
  const [images, setImages] = useState<string[]>(existingPoint?.images || []);
  const [visible, setVisible] = useState(existingPoint?.visible ?? true);
  const [availableImages, setAvailableImages] = useState<string[]>([]);

  useEffect(() => {
    fetchStatBlockFiles().then(setAvailableImages);
  }, []);

  useEffect(() => {
    if (!existingPoint) {
      setColor(CATEGORY_COLORS[category]);
    }
  }, [category, existingPoint]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      x,
      y,
      title,
      category,
      color,
      notes,
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      images,
      visible,
    });
  };

  const handleImageToggle = (filename: string) => {
    setImages((prev) =>
      prev.includes(filename)
        ? prev.filter((f) => f !== filename)
        : [...prev, filename]
    );
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const result = await uploadStatBlock(file);
    setAvailableImages((prev) => [...prev, result.filename]);
    setImages((prev) => [...prev, result.filename]);
  };

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">{existingPoint ? "Edit Point" : "Add Point"}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              autoFocus
              placeholder="e.g. Goblin Guard Post"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value as PointCategory)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Color</label>
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="checkbox-label">
                <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
                Visible
              </label>
            </div>
          </div>

          <div className="form-group">
            <label>Notes (Markdown)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={5}
              placeholder="Describe this location, NPC, trap, etc..."
            />
          </div>

          <div className="form-group">
            <label>Tags (comma-separated)</label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="e.g. hostile, level-3, boss"
            />
          </div>

          {availableImages.length > 0 && (
            <div className="form-group">
              <label>Stat Block Images</label>
              <div className="image-select-grid">
                {availableImages.map((img) => (
                  <label key={img} className={`image-select-item ${images.includes(img) ? "selected" : ""}`}>
                    <input
                      type="checkbox"
                      checked={images.includes(img)}
                      onChange={() => handleImageToggle(img)}
                    />
                    <span>{img}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="form-group">
            <label>Upload New Image</label>
            <input type="file" accept="image/*" onChange={handleUpload} />
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
            <button type="submit" className="btn btn-primary">{existingPoint ? "Save" : "Add Point"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
