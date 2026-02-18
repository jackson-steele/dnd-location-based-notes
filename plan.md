# D&D DM Map Tool — Build Plan

A local-first webapp for overlaying interactive data points (NPCs, loot, rooms, traps, etc.) onto custom D&D maps. Designed to run entirely on the DM's machine with no cloud dependencies.

---

## Tech Stack

- **Backend:** Node.js + Express
- **Frontend:** React (via Vite), TypeScript
- **Data storage:** Local JSON file (`data/points.json`, `data/maps.json`)
- **Image serving:** Express static middleware from a local `assets/` folder
- **Map interaction:** Leaflet with `CRS.Simple` (image overlay, not geo tiles) — preferred for its mature pan/zoom/coordinate system on custom images
- **Styling:** Tailwind CSS

## Project Structure

```
dm-map-tool/
├── assets/                  # User-managed folder
│   ├── maps/                # Drop map PNGs here
│   └── stat-blocks/         # Drop stat block screenshots here
├── data/
│   ├── maps.json            # Map registry (list of maps + dimensions)
│   └── points.json          # All data points across all maps
├── server/
│   └── index.ts             # Express server + REST API
├── src/                     # React frontend (Vite)
│   ├── components/
│   │   ├── MapView.tsx          # Full-screen Leaflet map
│   │   ├── DataPoint.tsx        # Colored dot marker component
│   │   ├── PointDetailModal.tsx # Popup showing point info + images
│   │   ├── PointForm.tsx        # Add/edit form for data points
│   │   ├── Sidebar.tsx          # Overlay menu for filters, map switching
│   │   └── Toolbar.tsx          # Top toolbar (add mode toggle, search)
│   ├── types.ts
│   ├── api.ts               # Frontend API client (fetch wrappers)
│   ├── App.tsx
│   └── main.tsx
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Data Models

### Map

```typescript
interface MapConfig {
  id: string;               // uuid
  name: string;             // "Level 1 - Archdruid's Lair"
  filename: string;         // "archdruid-lair-l1.png" (in assets/maps/)
  width: number;            // image width in px (for coordinate system)
  height: number;           // image height in px
}
```

### Data Point

```typescript
type PointCategory = "npc" | "loot" | "room" | "trap" | "encounter" | "note" | "custom";

interface DataPoint {
  id: string;               // uuid
  mapId: string;            // which map this point belongs to
  x: number;                // x coordinate on the map image (0 to width)
  y: number;                // y coordinate on the map image (0 to height)
  category: PointCategory;
  color: string;            // hex color, auto-assigned by category but overridable
  title: string;
  notes: string;            // markdown-supported text notes
  images: string[];         // filenames in assets/stat-blocks/, e.g. ["goblin-shaman.png"]
  visible: boolean;         // toggle for hide/reveal during play
  tags: string[];           // optional tags for filtering/search
  createdAt: string;
  updatedAt: string;
}
```

### Default Category Colors

```typescript
const CATEGORY_COLORS: Record<PointCategory, string> = {
  npc: "#3b82f6",       // blue
  loot: "#eab308",      // yellow/gold
  room: "#8b5cf6",      // purple
  trap: "#ef4444",      // red
  encounter: "#f97316", // orange
  note: "#6b7280",      // gray
  custom: "#10b981",    // green
};
```

---

## API Endpoints

All endpoints are prefixed with `/api`.

### Maps

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/maps` | List all registered maps |
| POST | `/api/maps` | Register a new map (auto-detect dimensions from image) |
| PUT | `/api/maps/:id` | Update map name |
| DELETE | `/api/maps/:id` | Remove map (and its points) |

### Points

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/maps/:mapId/points` | Get all points for a map |
| POST | `/api/maps/:mapId/points` | Create a new point |
| PUT | `/api/points/:id` | Update a point |
| DELETE | `/api/points/:id` | Delete a point |
| PATCH | `/api/points/:id/visibility` | Toggle visibility |

### Assets

| Method | Path | Description |
|--------|------|-------------|
| GET | `/assets/maps/:filename` | Serve a map image |
| GET | `/assets/stat-blocks/:filename` | Serve a stat block image |
| GET | `/api/assets/maps` | List available files in assets/maps/ |
| GET | `/api/assets/stat-blocks` | List available files in assets/stat-blocks/ |
| POST | `/api/assets/stat-blocks` | Upload a stat block image via the UI |

---

## Build Phases

### Phase 1 — Project Scaffolding & Full-Screen Map

**Goal:** Display a user-provided map PNG full-screen with pan and zoom.

**Steps:**

1. Initialize the project with Vite (React + TypeScript). Add Express as the backend.
2. Set up the Express server (`server/index.ts`):
   - Serve the Vite-built frontend in production, proxy in dev.
   - Serve `assets/` as a static directory.
   - Create `data/` directory and seed empty `maps.json` / `points.json` if they don't exist.
3. Implement the `GET /api/maps` and `POST /api/maps` endpoints. When a map is registered via POST, read the image file from `assets/maps/` to auto-detect width/height (use `image-size` npm package).
4. Implement `GET /api/assets/maps` to list PNG/JPG files available in the maps folder.
5. Build `MapView.tsx` using Leaflet with `CRS.Simple`:
   - Load the map image as an `ImageOverlay` bounded to `[[0, 0], [height, width]]`.
   - Full-screen the map (no page chrome — the map IS the app).
   - Pan and zoom should work smoothly. Set reasonable min/max zoom.
6. On first load, if no map is registered, show a simple dialog to pick from available map files in `assets/maps/` and register it.
7. Add a click handler on the map that logs `[x, y]` to the console (this validates the coordinate system for Phase 2).
8. Set up a dev script: `concurrently` to run Vite dev server + Express with `tsx --watch`.

**Acceptance criteria:**
- `npm run dev` starts both servers.
- A map PNG placed in `assets/maps/` can be selected and displayed full-screen.
- Map can be panned and zoomed.
- Clicking the map logs correct coordinates.

---

### Phase 2 — Data Points & Add Flow

**Goal:** Click the map to place colored dots. Dots persist across reloads.

**Steps:**

1. Implement the points CRUD API endpoints (see API table above). Data is read/written to `data/points.json`.
2. Build `DataPoint.tsx`: a Leaflet `CircleMarker` (or custom `DivIcon`) rendered at the point's `[x, y]` position. Color is determined by category.
3. Fetch and render all points for the current map on `MapView`.
4. Implement "Add Mode":
   - A button in a minimal top `Toolbar.tsx` toggles add mode on/off.
   - When add mode is active, clicking the map opens `PointForm.tsx` (a modal/drawer) pre-filled with the clicked coordinates.
   - The form has fields: title, category (dropdown), notes (textarea), tags (comma-separated input), images (multi-select from available stat block files via `GET /api/assets/stat-blocks`), and an image upload option.
   - Submitting the form POSTs to the API and the new dot appears immediately.
5. When add mode is off, clicking the map does nothing (or pans). Clicking a dot opens the detail view (Phase 3).
6. Dots should scale reasonably with zoom level — not too big when zoomed in, not invisible when zoomed out.

**Acceptance criteria:**
- Can place points on the map via the add flow.
- Points persist after page reload.
- Dots are colored by category.
- Points are associated with the correct map.

---

### Phase 3 — Detail Popups & Editing

**Goal:** Click a dot to see its full details. Edit and delete points.

**Steps:**

1. Build `PointDetailModal.tsx`:
   - Opens when clicking a data point dot (only when NOT in add mode).
   - Displays: title, category badge, notes (rendered as markdown — use `react-markdown`), and images.
   - Images are `<img>` tags pointing at `/assets/stat-blocks/{filename}` — they load directly from the local server.
   - Include Edit and Delete buttons.
2. Edit mode reuses `PointForm.tsx` pre-filled with existing data. On save, PUTs to the API.
3. Delete prompts for confirmation, then DELETEs via the API.
4. Add a drag handle or repositioning option: allow the user to update a point's x/y by dragging the dot (Leaflet marker dragging) while in edit mode.
5. Implement `POST /api/assets/stat-blocks` for uploading images directly through the UI (multer middleware, saves to `assets/stat-blocks/`).

**Acceptance criteria:**
- Clicking a dot shows its full detail popup with rendered notes and images.
- Can edit all fields of an existing point.
- Can delete a point.
- Can upload stat block images through the app.

---

### Phase 4 — Sidebar, Filtering & DM Tools

**Goal:** Add a sidebar for filtering, search, and session management.

**Steps:**

1. Build `Sidebar.tsx` — a collapsible panel on the left side, overlaying the map:
   - **Map switcher:** Dropdown or list of registered maps. Selecting one loads that map and its points.
   - **Category filters:** Checkboxes for each category. Unchecking hides those dots.
   - **Visibility toggle:** A "DM view" toggle. When on, all points are shown (hidden ones rendered as semi-transparent). When off, only `visible: true` points are shown. This is for during-session use — prep with DM view on, play with it off, revealing points as needed.
   - **Point list:** A scrollable list of all points on the current map, grouped by category. Clicking a point in the list pans the map to it and opens its detail popup.
   - **Search:** A text input that filters the point list by title, notes content, and tags.
2. Add a keyboard shortcut (`Tab` or `\``) to toggle the sidebar.
3. Add right-click context menu on dots: quick actions for toggle visibility, edit, delete.
4. Add a "Reveal" button on hidden points (in DM view) that sets `visible: true` — for dramatic mid-session reveals.

**Acceptance criteria:**
- Can switch between multiple maps.
- Can filter dots by category.
- DM view toggle works — hidden points show as ghost dots in DM view, invisible otherwise.
- Search filters the point list.
- Sidebar is collapsible and doesn't obstruct the map when closed.

---

### Phase 5 — Polish & Quality of Life

**Goal:** Make it feel smooth for actual game sessions.

**Steps:**

1. **Keyboard shortcuts:**
   - `Escape` — close any open modal/form, exit add mode.
   - `A` — toggle add mode.
   - `F` — toggle fullscreen (browser fullscreen API).
   - `S` — toggle sidebar.
   - `/` — focus search.
2. **Multiple map registration:** A settings/manage view where you can add new maps, rename them, reorder them, delete them.
3. **Data export/import:** Buttons in the sidebar to export all data (maps + points) as a single JSON file, and import from a JSON file. This is the backup/portability mechanism.
4. **Notes formatting:** Support basic markdown in the notes field (headers, bold, italic, lists, blockquotes). Preview the rendered markdown in the detail popup.
5. **Tooltips on hover:** Hovering over a dot shows a small tooltip with the point title (not the full popup).
6. **Map image drag-and-drop:** Allow dragging a new map image onto the app window to register it (copies to `assets/maps/`).
7. **Visual polish:**
   - Dark theme (dark gray/slate backgrounds — easy on the eyes at the table).
   - Smooth transitions on modals and sidebar.
   - A subtle drop shadow or glow on dots for readability against busy map art.
   - Dot pulse animation when first placed or revealed.

**Acceptance criteria:**
- All keyboard shortcuts work.
- Data can be exported and re-imported cleanly.
- Tooltips appear on hover.
- App looks good in a dark room at a D&D table.

---

## Development Notes

### Running the App

```bash
# Install dependencies
npm install

# Development (hot reload for both frontend and backend)
npm run dev

# Production build
npm run build
npm start
```

### Adding Content

1. **Maps:** Drop PNG or JPG files into `assets/maps/`, then register them through the app UI.
2. **Stat blocks:** Drop screenshot PNGs into `assets/stat-blocks/`, or upload through the app. Reference them by filename when creating/editing points.

### Data Safety

All data lives in `data/*.json`. Back these up along with your `assets/` folder. The export feature (Phase 5) bundles everything into a portable JSON file.

### Notes on Leaflet + CRS.Simple

Using Leaflet with `CRS.Simple` treats the image as a flat coordinate plane rather than a geographic map. Key configuration:

- Bounds: `[[0, 0], [imageHeight, imageWidth]]` — origin at top-left.
- The `ImageOverlay` fills these bounds.
- Point coordinates are stored as `[x, y]` in pixel space relative to the original image dimensions.
- Zoom levels should be configured so that zoom 0 fits the whole image, and max zoom allows close inspection.

### Concurrency

This is a single-user local tool. No need for authentication, websockets, or conflict resolution. Simple file read/write with `fs` is fine for the data layer. If JSON file corruption is a concern, write to a temp file and rename (atomic write).
