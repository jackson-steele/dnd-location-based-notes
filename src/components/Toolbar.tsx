interface Props {
  addMode: boolean;
  onToggleAddMode: () => void;
  onToggleSidebar: () => void;
  sidebarOpen: boolean;
  mapName: string;
}

export default function Toolbar({ addMode, onToggleAddMode, onToggleSidebar, sidebarOpen, mapName }: Props) {
  return (
    <div className="toolbar">
      <div className="toolbar-left">
        <button
          className="toolbar-btn"
          onClick={onToggleSidebar}
          title="Toggle sidebar (S)"
        >
          {sidebarOpen ? "✕" : "☰"}
        </button>
        <span className="toolbar-map-name">{mapName}</span>
      </div>
      <div className="toolbar-right">
        <button
          className={`toolbar-btn ${addMode ? "toolbar-btn-active" : ""}`}
          onClick={onToggleAddMode}
          title="Toggle add mode (A)"
        >
          {addMode ? "✕ Cancel" : "+ Add Point"}
        </button>
      </div>
    </div>
  );
}
