import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { v4 as uuidv4 } from "uuid";
import imageSize from "image-size";
import multer from "multer";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

const DATA_DIR = path.join(__dirname, "..", "data");
const ASSETS_DIR = path.join(__dirname, "..", "assets");
const MAPS_FILE = path.join(DATA_DIR, "maps.json");
const POINTS_FILE = path.join(DATA_DIR, "points.json");

// Ensure data files exist
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(MAPS_FILE)) fs.writeFileSync(MAPS_FILE, "[]");
if (!fs.existsSync(POINTS_FILE)) fs.writeFileSync(POINTS_FILE, "[]");
if (!fs.existsSync(path.join(ASSETS_DIR, "maps"))) fs.mkdirSync(path.join(ASSETS_DIR, "maps"), { recursive: true });
if (!fs.existsSync(path.join(ASSETS_DIR, "stat-blocks"))) fs.mkdirSync(path.join(ASSETS_DIR, "stat-blocks"), { recursive: true });

// Helpers for atomic JSON read/write
function readJSON<T>(filepath: string): T {
  return JSON.parse(fs.readFileSync(filepath, "utf-8"));
}

function writeJSON(filepath: string, data: unknown) {
  const tmp = filepath + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, filepath);
}

app.use(express.json());

// Serve static assets
app.use("/assets", express.static(ASSETS_DIR));

// --- Maps API ---

app.get("/api/maps", (_req, res) => {
  res.json(readJSON(MAPS_FILE));
});

app.post("/api/maps", (req, res) => {
  try {
    const { name, filename } = req.body;
    const filepath = path.join(ASSETS_DIR, "maps", filename);
    if (!fs.existsSync(filepath)) {
      res.status(400).json({ error: "File not found in assets/maps/" });
      return;
    }
    const buffer = fs.readFileSync(filepath);
    const dimensions = imageSize(buffer);
    const map = {
      id: uuidv4(),
      name: name || filename.replace(/\.[^.]+$/, ""),
      filename,
      width: dimensions.width || 0,
      height: dimensions.height || 0,
    };
    const maps = readJSON<any[]>(MAPS_FILE);
    maps.push(map);
    writeJSON(MAPS_FILE, maps);
    res.status(201).json(map);
  } catch (err) {
    console.error("POST /api/maps error:", err);
    res.status(500).json({ error: String(err) });
  }
});

app.put("/api/maps/:id", (req, res) => {
  const maps = readJSON<any[]>(MAPS_FILE);
  const idx = maps.findIndex((m) => m.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Map not found" });
  maps[idx] = { ...maps[idx], ...req.body, id: req.params.id };
  writeJSON(MAPS_FILE, maps);
  res.json(maps[idx]);
});

app.delete("/api/maps/:id", (req, res) => {
  let maps = readJSON<any[]>(MAPS_FILE);
  maps = maps.filter((m) => m.id !== req.params.id);
  writeJSON(MAPS_FILE, maps);
  // Also delete associated points
  let points = readJSON<any[]>(POINTS_FILE);
  points = points.filter((p) => p.mapId !== req.params.id);
  writeJSON(POINTS_FILE, points);
  res.json({ ok: true });
});

// --- Points API ---

app.get("/api/maps/:mapId/points", (req, res) => {
  const points = readJSON<any[]>(POINTS_FILE);
  res.json(points.filter((p) => p.mapId === req.params.mapId));
});

app.post("/api/maps/:mapId/points", (req, res) => {
  const now = new Date().toISOString();
  const point = {
    id: uuidv4(),
    mapId: req.params.mapId,
    ...req.body,
    createdAt: now,
    updatedAt: now,
  };
  const points = readJSON<any[]>(POINTS_FILE);
  points.push(point);
  writeJSON(POINTS_FILE, points);
  res.status(201).json(point);
});

app.put("/api/points/:id", (req, res) => {
  const points = readJSON<any[]>(POINTS_FILE);
  const idx = points.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Point not found" });
  points[idx] = { ...points[idx], ...req.body, id: req.params.id, updatedAt: new Date().toISOString() };
  writeJSON(POINTS_FILE, points);
  res.json(points[idx]);
});

app.delete("/api/points/:id", (req, res) => {
  let points = readJSON<any[]>(POINTS_FILE);
  points = points.filter((p) => p.id !== req.params.id);
  writeJSON(POINTS_FILE, points);
  res.json({ ok: true });
});

app.patch("/api/points/:id/visibility", (req, res) => {
  const points = readJSON<any[]>(POINTS_FILE);
  const idx = points.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Point not found" });
  points[idx].visible = !points[idx].visible;
  points[idx].updatedAt = new Date().toISOString();
  writeJSON(POINTS_FILE, points);
  res.json(points[idx]);
});

// --- Assets API ---

app.get("/api/assets/maps", (_req, res) => {
  const dir = path.join(ASSETS_DIR, "maps");
  const files = fs.readdirSync(dir).filter((f) => /\.(png|jpg|jpeg|webp)$/i.test(f));
  res.json(files);
});

app.get("/api/assets/stat-blocks", (_req, res) => {
  const dir = path.join(ASSETS_DIR, "stat-blocks");
  const files = fs.readdirSync(dir).filter((f) => /\.(png|jpg|jpeg|webp)$/i.test(f));
  res.json(files);
});

// Upload stat block images
const upload = multer({ dest: path.join(ASSETS_DIR, "stat-blocks") });
app.post("/api/assets/stat-blocks", upload.single("image"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const ext = path.extname(req.file.originalname);
  const dest = path.join(ASSETS_DIR, "stat-blocks", req.file.originalname);
  fs.renameSync(req.file.path, dest);
  res.json({ filename: req.file.originalname });
});

// Upload map images
const mapUpload = multer({ dest: path.join(ASSETS_DIR, "maps") });
app.post("/api/assets/maps", mapUpload.single("image"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const dest = path.join(ASSETS_DIR, "maps", req.file.originalname);
  fs.renameSync(req.file.path, dest);
  res.json({ filename: req.file.originalname });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
