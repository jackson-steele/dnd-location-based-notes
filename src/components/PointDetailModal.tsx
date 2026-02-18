import ReactMarkdown from "react-markdown";
import type { DataPoint } from "../types";
import { CATEGORY_COLORS } from "../types";
import { getAssetUrl } from "../api";

interface Props {
  point: DataPoint;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggleVisibility: () => void;
}

export default function PointDetailModal({ point, onClose, onEdit, onDelete, onToggleVisibility }: Props) {
  const handleDelete = () => {
    if (confirm(`Delete "${point.title}"?`)) {
      onDelete();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal detail-modal" onClick={(e) => e.stopPropagation()}>
        <div className="detail-header">
          <div className="detail-title-row">
            <span
              className="category-badge"
              style={{ backgroundColor: point.color || CATEGORY_COLORS[point.category] }}
            >
              {point.category}
            </span>
            <h2 className="modal-title">{point.title}</h2>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {point.tags.length > 0 && (
          <div className="detail-tags">
            {point.tags.map((tag) => (
              <span key={tag} className="tag">{tag}</span>
            ))}
          </div>
        )}

        {point.notes && (
          <div className="detail-notes">
            <ReactMarkdown>{point.notes}</ReactMarkdown>
          </div>
        )}

        {point.images.length > 0 && (
          <div className="detail-images">
            {point.images.map((img) => (
              <img
                key={img}
                src={getAssetUrl(`stat-blocks/${img}`)}
                alt={img}
                className="detail-image"
              />
            ))}
          </div>
        )}

        <div className="detail-meta">
          <span>Position: ({point.x}, {point.y})</span>
          <span>{point.visible ? "Visible" : "Hidden"}</span>
        </div>

        <div className="form-actions">
          <button className="btn btn-secondary" onClick={onToggleVisibility}>
            {point.visible ? "Hide" : "Reveal"}
          </button>
          <button className="btn btn-secondary" onClick={onEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
    </div>
  );
}
