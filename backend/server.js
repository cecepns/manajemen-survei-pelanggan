require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "survei_lapangan_secret_key_dev_2026";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";
const UPLOAD_DIR = path.join(__dirname, process.env.UPLOAD_DIR || "uploads-survei-lapangan");

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// ============================================================
// Middleware
// ============================================================
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true); // Allow PWA/LAN access during demo/deployment
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use("/uploads", express.static(UPLOAD_DIR));

// ============================================================
// Database Connection Pool
// ============================================================
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "survei_lapangan_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: "+07:00",
});

// ============================================================
// Helpers
// ============================================================
const cleanStr = (val) => (typeof val === "string" ? val.trim() : val == null ? "" : String(val).trim());

const parsePagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const rawLimit = parseInt(query.limit, 10) || 10;
  const limit = [10, 25, 50, 100].includes(rawLimit) ? rawLimit : Math.min(100, Math.max(1, rawLimit));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};

const buildPaginationMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});

const removeUploadedFile = (filename) => {
  if (!filename) return;
  const filePath = path.join(UPLOAD_DIR, path.basename(filename));
  if (fs.existsSync(filePath)) {
    fs.unlink(filePath, () => {});
  }
};

const wilayahCache = new Map();
const fetchWilayahJson = async (urlPath) => {
  if (wilayahCache.has(urlPath)) {
    return wilayahCache.get(urlPath);
  }
  const response = await fetch(`https://wilayah.id/api/${urlPath}`);
  if (!response.ok) {
    throw new Error(`Wilayah API error: ${response.status}`);
  }
  const json = await response.json();
  const list = Array.isArray(json?.data) ? json.data : [];
  wilayahCache.set(urlPath, list);
  return list;
};

const formatWilayahOptions = (list, search) => {
  const q = cleanStr(search).toLowerCase();
  const filtered = q ? list.filter((item) => item.name.toLowerCase().includes(q)) : list;
  return filtered.map((item) => ({
    value: item.code,
    label: item.name,
    code: item.code,
    name: item.name,
  }));
};

// ============================================================
// Multer Configurations
// ============================================================
const imageStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
    cb(null, unique);
  },
});

const uploadSurveyPhotos = multer({
  storage: imageStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (allowed.includes(file.mimetype)) return cb(null, true);
    cb(new Error("Format file harus berupa gambar (JPG, PNG, WEBP)."));
  },
});

// ============================================================
// Auth Middleware
// ============================================================
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ success: false, message: "Sesi tidak valid. Silakan login kembali." });
    }
    const decoded = jwt.verify(token, JWT_SECRET);
    const [rows] = await pool.execute(
      "SELECT id, nama, username, email, role, no_hp, is_active FROM users WHERE id = ? LIMIT 1",
      [decoded.id]
    );
    if (!rows.length || !rows[0].is_active) {
      return res.status(401).json({ success: false, message: "Akun tidak ditemukan atau dinonaktifkan." });
    }
    req.user = rows[0];
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: "Token kadaluarsa atau tidak valid." });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ success: false, message: "Akses ditolak. Khusus Administrator." });
  }
  next();
};

// ============================================================
// Health Check
// ============================================================
app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ success: true, message: "API & Database terhubung", timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ success: false, message: "Database belum terhubung", error: err.message });
  }
});

// ============================================================
// AUTH ROUTES
// ============================================================
app.post("/api/auth/login", async (req, res) => {
  try {
    const username = cleanStr(req.body.username);
    const password = req.body.password || "";

    if (!username || !password) {
      return res.status(400).json({ success: false, message: "Username dan password wajib diisi." });
    }

    const [rows] = await pool.execute(
      "SELECT id, nama, username, email, password, role, no_hp, is_active FROM users WHERE username = ? OR email = ? LIMIT 1",
      [username, username]
    );

    if (!rows.length) {
      return res.status(401).json({ success: false, message: "Username atau password salah." });
    }

    const user = rows[0];
    if (!user.is_active) {
      return res.status(403).json({ success: false, message: "Akun Anda dinonaktifkan. Hubungi Admin." });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ success: false, message: "Username atau password salah." });
    }

    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    delete user.password;

    res.json({
      success: true,
      message: "Login berhasil.",
      data: { token, user },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal melakukan login.", error: err.message });
  }
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const nama = cleanStr(req.body.nama);
    const username = cleanStr(req.body.username).toLowerCase();
    const email = cleanStr(req.body.email) || null;
    const no_hp = cleanStr(req.body.no_hp) || null;
    const password = req.body.password || "";

    if (!nama || !username || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Nama, username, dan password (minimal 6 karakter) wajib diisi.",
      });
    }

    const [exists] = await pool.execute("SELECT id FROM users WHERE username = ? LIMIT 1", [username]);
    if (exists.length) {
      return res.status(409).json({ success: false, message: "Username sudah digunakan." });
    }

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await pool.execute(
      "INSERT INTO users (nama, username, email, password, role, no_hp) VALUES (?, ?, ?, ?, 'petugas', ?)",
      [nama, username, email, hashed, no_hp]
    );

    res.status(201).json({
      success: true,
      message: "Registrasi berhasil.",
      data: { id: result.insertId, nama, username, email, role: "petugas", no_hp },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal registrasi.", error: err.message });
  }
});

app.get("/api/auth/profile", authenticate, (req, res) => {
  res.json({ success: true, data: req.user });
});

app.put("/api/auth/change-password", authenticate, async (req, res) => {
  try {
    const oldPassword = req.body.old_password || "";
    const newPassword = req.body.new_password || "";

    if (!oldPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password lama wajib diisi dan password baru minimal 6 karakter.",
      });
    }

    const [rows] = await pool.execute("SELECT password FROM users WHERE id = ? LIMIT 1", [req.user.id]);
    const match = await bcrypt.compare(oldPassword, rows[0].password);
    if (!match) {
      return res.status(400).json({ success: false, message: "Password lama tidak sesuai." });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await pool.execute("UPDATE users SET password = ? WHERE id = ?", [hashed, req.user.id]);
    res.json({ success: true, message: "Password berhasil diperbarui." });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal mengubah password.", error: err.message });
  }
});

// ============================================================
// USERS ROUTES (Admin Only)
// ============================================================
app.get("/api/users/options", authenticate, async (req, res) => {
  try {
    const search = cleanStr(req.query.search);
    const role = cleanStr(req.query.role);
    const conditions = ["is_active = 1"];
    const params = [];

    if (role && ["admin", "petugas"].includes(role)) {
      conditions.push("role = ?");
      params.push(role);
    }
    if (search) {
      conditions.push("(nama LIKE ? OR username LIKE ?)");
      params.push(`%${search}%`, `%${search}%`);
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;
    const [rows] = await pool.query(
      `SELECT id, nama, username, role FROM users ${whereClause} ORDER BY nama ASC LIMIT 30`,
      params
    );

    const options = rows.map((u) => ({
      value: u.id,
      label: `${u.nama} (@${u.username})`,
      role: u.role,
    }));

    res.json({ success: true, data: options });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal memuat opsi user.", error: err.message });
  }
});

app.get("/api/users", authenticate, requireAdmin, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = cleanStr(req.query.search);
    const role = cleanStr(req.query.role);
    const isActive = req.query.is_active;

    const sortMap = {
      nama: "nama",
      username: "username",
      role: "role",
      created_at: "created_at",
    };
    const sortBy = sortMap[req.query.sortBy] || "created_at";
    const sortOrder = req.query.sortOrder === "asc" ? "ASC" : "DESC";

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push("(nama LIKE ? OR username LIKE ? OR email LIKE ? OR no_hp LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (role && ["admin", "petugas"].includes(role)) {
      conditions.push("role = ?");
      params.push(role);
    }
    if (isActive === "0" || isActive === "1") {
      conditions.push("is_active = ?");
      params.push(Number(isActive));
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM users ${whereClause}`, params);

    const [rows] = await pool.query(
      `SELECT id, nama, username, email, role, no_hp, is_active, created_at, updated_at
       FROM users ${whereClause}
       ORDER BY ${sortBy} ${sortOrder}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows,
      pagination: buildPaginationMeta(page, limit, total),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal mengambil data user.", error: err.message });
  }
});

app.post("/api/users", authenticate, requireAdmin, async (req, res) => {
  try {
    const nama = cleanStr(req.body.nama);
    const username = cleanStr(req.body.username).toLowerCase();
    const email = cleanStr(req.body.email) || null;
    const no_hp = cleanStr(req.body.no_hp) || null;
    const role = ["admin", "petugas"].includes(req.body.role) ? req.body.role : "petugas";
    const password = req.body.password || "";
    const is_active = req.body.is_active === false || req.body.is_active === 0 ? 0 : 1;

    if (!nama || !username || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Nama, username, dan password (minimal 6 karakter) wajib diisi.",
      });
    }

    const [exists] = await pool.execute("SELECT id FROM users WHERE username = ? LIMIT 1", [username]);
    if (exists.length) {
      return res.status(409).json({ success: false, message: "Username sudah terdaftar." });
    }

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await pool.execute(
      "INSERT INTO users (nama, username, email, password, role, no_hp, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [nama, username, email, hashed, role, no_hp, is_active]
    );

    res.status(201).json({
      success: true,
      message: "User berhasil ditambahkan.",
      data: { id: result.insertId, nama, username, email, role, no_hp, is_active },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal menambahkan user.", error: err.message });
  }
});

app.put("/api/users/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const nama = cleanStr(req.body.nama);
    const username = cleanStr(req.body.username).toLowerCase();
    const email = cleanStr(req.body.email) || null;
    const no_hp = cleanStr(req.body.no_hp) || null;
    const role = ["admin", "petugas"].includes(req.body.role) ? req.body.role : "petugas";
    const is_active = req.body.is_active === false || req.body.is_active === 0 ? 0 : 1;

    if (!nama || !username) {
      return res.status(400).json({ success: false, message: "Nama dan username wajib diisi." });
    }

    const [dup] = await pool.execute("SELECT id FROM users WHERE username = ? AND id != ? LIMIT 1", [username, id]);
    if (dup.length) {
      return res.status(409).json({ success: false, message: "Username sudah digunakan user lain." });
    }

    await pool.execute(
      "UPDATE users SET nama = ?, username = ?, email = ?, role = ?, no_hp = ?, is_active = ? WHERE id = ?",
      [nama, username, email, role, no_hp, is_active, id]
    );

    res.json({ success: true, message: "Data user berhasil diperbarui." });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal memperbarui user.", error: err.message });
  }
});

app.put("/api/users/:id/reset-password", authenticate, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const newPassword = req.body.new_password || "";

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: "Password baru minimal 6 karakter." });
    }

    const [rows] = await pool.execute("SELECT id, username FROM users WHERE id = ? LIMIT 1", [id]);
    if (!rows.length) {
      return res.status(404).json({ success: false, message: "User tidak ditemukan." });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await pool.execute("UPDATE users SET password = ? WHERE id = ?", [hashed, id]);

    res.json({
      success: true,
      message: `Password untuk ${rows[0].username} berhasil direset.`,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal mereset password.", error: err.message });
  }
});

app.delete("/api/users/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (id === req.user.id) {
      return res.status(400).json({ success: false, message: "Tidak dapat menghapus akun yang sedang digunakan." });
    }

    await pool.execute("DELETE FROM users WHERE id = ?", [id]);
    res.json({ success: true, message: "User berhasil dihapus." });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal menghapus user.", error: err.message });
  }
});

// ============================================================
// WILAYAH.ID PROXY ROUTES
// ============================================================
app.get("/api/wilayah/provinces", authenticate, async (req, res) => {
  try {
    const list = await fetchWilayahJson("provinces.json");
    res.json({ success: true, data: formatWilayahOptions(list, req.query.search) });
  } catch (err) {
    res.status(502).json({ success: false, message: "Gagal mengambil data provinsi.", error: err.message });
  }
});

app.get("/api/wilayah/regencies/:provinceCode", authenticate, async (req, res) => {
  try {
    const code = cleanStr(req.params.provinceCode).replace(/[^0-9.]/g, "");
    if (!code) return res.status(400).json({ success: false, message: "Kode provinsi tidak valid." });
    const list = await fetchWilayahJson(`regencies/${code}.json`);
    res.json({ success: true, data: formatWilayahOptions(list, req.query.search) });
  } catch (err) {
    res.status(502).json({ success: false, message: "Gagal mengambil data kabupaten/kota.", error: err.message });
  }
});

app.get("/api/wilayah/districts/:regencyCode", authenticate, async (req, res) => {
  try {
    const code = cleanStr(req.params.regencyCode).replace(/[^0-9.]/g, "");
    if (!code) return res.status(400).json({ success: false, message: "Kode kabupaten/kota tidak valid." });
    const list = await fetchWilayahJson(`districts/${code}.json`);
    res.json({ success: true, data: formatWilayahOptions(list, req.query.search) });
  } catch (err) {
    res.status(502).json({ success: false, message: "Gagal mengambil data kecamatan.", error: err.message });
  }
});

app.get("/api/wilayah/villages/:districtCode", authenticate, async (req, res) => {
  try {
    const code = cleanStr(req.params.districtCode).replace(/[^0-9.]/g, "");
    if (!code) return res.status(400).json({ success: false, message: "Kode kecamatan tidak valid." });
    const list = await fetchWilayahJson(`villages/${code}.json`);
    res.json({ success: true, data: formatWilayahOptions(list, req.query.search) });
  } catch (err) {
    res.status(502).json({ success: false, message: "Gagal mengambil data desa/kelurahan.", error: err.message });
  }
});

const reverseGeoCache = new Map();
app.get("/api/wilayah/reverse", authenticate, async (req, res) => {
  try {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      return res.status(400).json({ success: false, message: "Koordinat lat dan lon tidak valid." });
    }
    const cacheKey = `${lat.toFixed(5)},${lon.toFixed(5)}`;
    if (reverseGeoCache.has(cacheKey)) {
      return res.json({ success: true, data: { alamat_tikor: reverseGeoCache.get(cacheKey) } });
    }

    const arcgisUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode?f=json&langCode=id&location=${lon},${lat}`;
    const nominatimUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&addressdetails=1&zoom=18&accept-language=id`;
    const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=id`;

    const [arcResult, nomResult, bdcResult] = await Promise.allSettled([
      fetch(arcgisUrl).then((r) => (r.ok ? r.json() : null)),
      fetch(nominatimUrl, { headers: { "User-Agent": "ManajemenSurveiLapangan/1.0" } }).then((r) =>
        r.ok ? r.json() : null
      ),
      fetch(bdcUrl).then((r) => (r.ok ? r.json() : null)),
    ]);

    const arc = arcResult.status === "fulfilled" ? arcResult.value?.address || {} : {};
    const nom = nomResult.status === "fulfilled" ? nomResult.value : null;
    const bdc = bdcResult.status === "fulfilled" ? bdcResult.value : null;
    const addr = nom?.address || {};

    const road = cleanStr(addr.road || addr.pedestrian || addr.path || addr.residential || arc.Address);
    const hamlet = cleanStr(addr.hamlet || addr.neighbourhood || addr.quarter);
    const village = cleanStr(addr.village || addr.suburb || arc.Neighborhood);
    const district = cleanStr(
      addr.city_district ||
        addr.district ||
        arc.City ||
        bdc?.localityInfo?.administrative?.find((a) => a.adminLevel === 6 || a.adminLevel === 7)?.name ||
        bdc?.locality
    );
    const regency = cleanStr(addr.county || addr.city || addr.town || arc.Subregion || bdc?.city);
    const province = cleanStr(addr.state || arc.Region || bdc?.principalSubdivision);
    const postcode = cleanStr(addr.postcode || arc.Postal || bdc?.postcode);

    const parts = [];
    for (const part of [road, hamlet, village, district, regency, province, postcode]) {
      if (part && !parts.some((p) => p.toLowerCase() === part.toLowerCase())) {
        parts.push(part);
      }
    }

    const alamatTikor = parts.length > 0 ? parts.join(", ") : cleanStr(nom?.display_name) || "";
    if (alamatTikor) {
      reverseGeoCache.set(cacheKey, alamatTikor);
    }

    res.json({ success: true, data: { alamat_tikor: alamatTikor } });
  } catch (err) {
    res.status(502).json({ success: false, message: "Gagal mengambil alamat dari koordinat.", error: err.message });
  }
});

// ============================================================
// PELANGGAN ROUTES (Master Database)
// ============================================================
app.get("/api/pelanggan/options", authenticate, async (req, res) => {
  try {
    const search = cleanStr(req.query.search);
    const conditions = [];
    const params = [];

    if (search) {
      conditions.push("(idpel LIKE ? OR no_meter LIKE ? OR nama LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [rows] = await pool.query(
      `SELECT id, idpel, no_meter, nama,
              provinsi_kode, provinsi_nama, kabupaten_kode, kabupaten_nama,
              kecamatan_kode, kecamatan_nama, desa_kode, desa_nama,
              alamat, tarif, daya
       FROM pelanggan ${whereClause}
       ORDER BY idpel ASC LIMIT 30`,
      params
    );

    const options = rows.map((p) => ({
      value: p.id,
      label: `${p.idpel} — ${p.nama}${p.no_meter ? ` (Meter: ${p.no_meter})` : ""}`,
      pelanggan: p,
    }));

    res.json({ success: true, data: options });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal mencari pelanggan.", error: err.message });
  }
});

app.get("/api/pelanggan/download", authenticate, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const rawLimit = parseInt(req.query.limit, 10) || 500;
    const limit = Math.min(1000, Math.max(1, rawLimit));
    const offset = (page - 1) * limit;

    const search = cleanStr(req.query.search);
    const tarif = cleanStr(req.query.tarif);
    const daya = cleanStr(req.query.daya);

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push("(idpel LIKE ? OR no_meter LIKE ? OR nama LIKE ? OR alamat LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (tarif) {
      conditions.push("tarif = ?");
      params.push(tarif);
    }
    if (daya) {
      conditions.push("daya = ?");
      params.push(Number(daya));
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM pelanggan ${whereClause}`, params);

    const [rows] = await pool.query(
      `SELECT id, idpel, no_meter, nama,
              provinsi_kode, provinsi_nama, kabupaten_kode, kabupaten_nama,
              kecamatan_kode, kecamatan_nama, desa_kode, desa_nama,
              alamat, tarif, daya, updated_at
       FROM pelanggan ${whereClause}
       ORDER BY idpel ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows,
      pagination: buildPaginationMeta(page, limit, total),
      meta: {
        total,
        downloaded_at: new Date().toISOString(),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal mengunduh database pelanggan.", error: err.message });
  }
});

app.get("/api/pelanggan", authenticate, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = cleanStr(req.query.search);
    const tarif = cleanStr(req.query.tarif);
    const daya = cleanStr(req.query.daya);

    const sortMap = {
      idpel: "idpel",
      no_meter: "no_meter",
      nama: "nama",
      tarif: "tarif",
      daya: "daya",
      created_at: "created_at",
    };
    const sortBy = sortMap[req.query.sortBy] || "idpel";
    const sortOrder = req.query.sortOrder === "desc" ? "DESC" : "ASC";

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push("(idpel LIKE ? OR no_meter LIKE ? OR nama LIKE ? OR alamat LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (tarif) {
      conditions.push("tarif = ?");
      params.push(tarif);
    }
    if (daya) {
      conditions.push("daya = ?");
      params.push(Number(daya));
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM pelanggan ${whereClause}`, params);

    const [rows] = await pool.query(
      `SELECT id, idpel, no_meter, nama,
              provinsi_kode, provinsi_nama, kabupaten_kode, kabupaten_nama,
              kecamatan_kode, kecamatan_nama, desa_kode, desa_nama,
              alamat, tarif, daya, created_at, updated_at
       FROM pelanggan ${whereClause}
       ORDER BY ${sortBy} ${sortOrder}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows,
      pagination: buildPaginationMeta(page, limit, total),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal mengambil data pelanggan.", error: err.message });
  }
});

app.post("/api/pelanggan", authenticate, requireAdmin, async (req, res) => {
  try {
    const idpel = cleanStr(req.body.idpel);
    const no_meter = cleanStr(req.body.no_meter) || null;
    const nama = cleanStr(req.body.nama);
    const provinsi_kode = cleanStr(req.body.provinsi_kode) || null;
    const provinsi_nama = cleanStr(req.body.provinsi_nama) || null;
    const kabupaten_kode = cleanStr(req.body.kabupaten_kode) || null;
    const kabupaten_nama = cleanStr(req.body.kabupaten_nama) || null;
    const kecamatan_kode = cleanStr(req.body.kecamatan_kode) || null;
    const kecamatan_nama = cleanStr(req.body.kecamatan_nama) || null;
    const desa_kode = cleanStr(req.body.desa_kode) || null;
    const desa_nama = cleanStr(req.body.desa_nama) || null;
    const alamat = cleanStr(req.body.alamat);
    const tarif = cleanStr(req.body.tarif) || "R1";
    const daya = Math.max(0, parseInt(req.body.daya, 10) || 0);

    if (!idpel || !nama || !alamat) {
      return res.status(400).json({ success: false, message: "IDPEL, Nama, dan Alamat wajib diisi." });
    }

    const [exists] = await pool.execute("SELECT id FROM pelanggan WHERE idpel = ? LIMIT 1", [idpel]);
    if (exists.length) {
      return res.status(409).json({ success: false, message: "IDPEL sudah terdaftar di database." });
    }

    const [result] = await pool.execute(
      `INSERT INTO pelanggan (
        idpel, no_meter, nama,
        provinsi_kode, provinsi_nama, kabupaten_kode, kabupaten_nama,
        kecamatan_kode, kecamatan_nama, desa_kode, desa_nama,
        alamat, tarif, daya
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        idpel, no_meter, nama,
        provinsi_kode, provinsi_nama, kabupaten_kode, kabupaten_nama,
        kecamatan_kode, kecamatan_nama, desa_kode, desa_nama,
        alamat, tarif, daya,
      ]
    );

    res.status(201).json({
      success: true,
      message: "Data pelanggan berhasil ditambahkan.",
      data: {
        id: result.insertId,
        idpel,
        no_meter,
        nama,
        provinsi_kode,
        provinsi_nama,
        kabupaten_kode,
        kabupaten_nama,
        kecamatan_kode,
        kecamatan_nama,
        desa_kode,
        desa_nama,
        alamat,
        tarif,
        daya,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal menambahkan pelanggan.", error: err.message });
  }
});

app.put("/api/pelanggan/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const idpel = cleanStr(req.body.idpel);
    const no_meter = cleanStr(req.body.no_meter) || null;
    const nama = cleanStr(req.body.nama);
    const provinsi_kode = cleanStr(req.body.provinsi_kode) || null;
    const provinsi_nama = cleanStr(req.body.provinsi_nama) || null;
    const kabupaten_kode = cleanStr(req.body.kabupaten_kode) || null;
    const kabupaten_nama = cleanStr(req.body.kabupaten_nama) || null;
    const kecamatan_kode = cleanStr(req.body.kecamatan_kode) || null;
    const kecamatan_nama = cleanStr(req.body.kecamatan_nama) || null;
    const desa_kode = cleanStr(req.body.desa_kode) || null;
    const desa_nama = cleanStr(req.body.desa_nama) || null;
    const alamat = cleanStr(req.body.alamat);
    const tarif = cleanStr(req.body.tarif) || "R1";
    const daya = Math.max(0, parseInt(req.body.daya, 10) || 0);

    if (!idpel || !nama || !alamat) {
      return res.status(400).json({ success: false, message: "IDPEL, Nama, dan Alamat wajib diisi." });
    }

    const [dup] = await pool.execute("SELECT id FROM pelanggan WHERE idpel = ? AND id != ? LIMIT 1", [idpel, id]);
    if (dup.length) {
      return res.status(409).json({ success: false, message: "IDPEL sudah digunakan pelanggan lain." });
    }

    await pool.execute(
      `UPDATE pelanggan SET
        idpel = ?, no_meter = ?, nama = ?,
        provinsi_kode = ?, provinsi_nama = ?, kabupaten_kode = ?, kabupaten_nama = ?,
        kecamatan_kode = ?, kecamatan_nama = ?, desa_kode = ?, desa_nama = ?,
        alamat = ?, tarif = ?, daya = ?
       WHERE id = ?`,
      [
        idpel, no_meter, nama,
        provinsi_kode, provinsi_nama, kabupaten_kode, kabupaten_nama,
        kecamatan_kode, kecamatan_nama, desa_kode, desa_nama,
        alamat, tarif, daya, id,
      ]
    );

    res.json({ success: true, message: "Data pelanggan berhasil diperbarui." });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal memperbarui pelanggan.", error: err.message });
  }
});

app.delete("/api/pelanggan/all", authenticate, requireAdmin, async (_req, res) => {
  try {
    const [result] = await pool.execute("DELETE FROM pelanggan");
    res.json({
      success: true,
      message: `Seluruh database pelanggan (${result.affectedRows} data) berhasil dihapus.`,
      data: { deletedCount: result.affectedRows },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal menghapus seluruh database pelanggan.", error: err.message });
  }
});

app.delete("/api/pelanggan/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await pool.execute("DELETE FROM pelanggan WHERE id = ?", [id]);
    res.json({ success: true, message: "Data pelanggan berhasil dihapus." });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal menghapus pelanggan.", error: err.message });
  }
});

app.post("/api/pelanggan/import", authenticate, requireAdmin, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (!rows.length) {
      return res.status(400).json({ success: false, message: "Data pelanggan kosong." });
    }

    let inserted = 0;
    let updated = 0;
    let skipped = 0;

    await conn.beginTransaction();

    for (const row of rows) {
      const idpel = cleanStr(row.idpel);
      const no_meter = cleanStr(row.no_meter) || null;
      const nama = cleanStr(row.nama);
      const alamat = cleanStr(row.alamat);
      const tarif = cleanStr(row.tarif) || "R1";
      const daya = Math.max(0, parseInt(row.daya, 10) || 0);

      if (!idpel || !nama) {
        skipped += 1;
        continue;
      }

      const [result] = await conn.execute(
        `INSERT INTO pelanggan (idpel, no_meter, nama, alamat, tarif, daya)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           no_meter = VALUES(no_meter),
           nama = VALUES(nama),
           alamat = VALUES(alamat),
           tarif = VALUES(tarif),
           daya = VALUES(daya)`,
        [idpel, no_meter, nama, alamat || "-", tarif, daya]
      );

      if (result.affectedRows === 1) inserted += 1;
      else if (result.affectedRows === 2) updated += 1;
    }

    await conn.commit();

    res.json({
      success: true,
      message: `Import selesai: ${inserted} ditambahkan, ${updated} diperbarui, ${skipped} dilewati.`,
      data: { totalRows: rows.length, inserted, updated, skipped },
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: "Gagal mengimpor database pelanggan.", error: err.message });
  } finally {
    conn.release();
  }
});

// ============================================================
// SURVEI ROUTES (Petugas & Admin)
// ============================================================
const buildSurveiFilters = (req) => {
  const search = cleanStr(req.query.search);
  const petugasId = req.query.petugas_id ? Number(req.query.petugas_id) : null;
  const isNew = req.query.is_new_customer;
  const startDate = cleanStr(req.query.start_date);
  const endDate = cleanStr(req.query.end_date);

  const conditions = [];
  const params = [];

  if (req.user.role !== "admin") {
    conditions.push("s.petugas_id = ?");
    params.push(req.user.id);
  } else if (petugasId) {
    conditions.push("s.petugas_id = ?");
    params.push(petugasId);
  }

  if (search) {
    conditions.push("(s.idpel LIKE ? OR s.no_meter LIKE ? OR s.nama LIKE ? OR s.alamat LIKE ? OR s.keterangan LIKE ?)");
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  if (isNew === "0" || isNew === "1") {
    conditions.push("s.is_new_customer = ?");
    params.push(Number(isNew));
  }

  if (startDate) {
    conditions.push("DATE(s.surveyed_at) >= ?");
    params.push(startDate);
  }

  if (endDate) {
    conditions.push("DATE(s.surveyed_at) <= ?");
    params.push(endDate);
  }

  return {
    whereClause: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "",
    params,
  };
};

app.get("/api/survei/stats", authenticate, async (req, res) => {
  try {
    const isAdmin = req.user.role === "admin";
    const petugasCondition = isAdmin ? "" : "WHERE petugas_id = ?";
    const petugasParams = isAdmin ? [] : [req.user.id];

    const [[{ total_pelanggan }]] = await pool.query("SELECT COUNT(*) AS total_pelanggan FROM pelanggan");
    const [[{ total_survei }]] = await pool.query(`SELECT COUNT(*) AS total_survei FROM survei ${petugasCondition}`, petugasParams);
    const [[{ survei_hari_ini }]] = await pool.query(
      `SELECT COUNT(*) AS survei_hari_ini FROM survei ${
        isAdmin ? "WHERE DATE(surveyed_at) = CURDATE()" : "WHERE petugas_id = ? AND DATE(surveyed_at) = CURDATE()"
      }`,
      petugasParams
    );
    const [[{ pelanggan_baru }]] = await pool.query(
      `SELECT COUNT(*) AS pelanggan_baru FROM survei ${
        isAdmin ? "WHERE is_new_customer = 1" : "WHERE petugas_id = ? AND is_new_customer = 1"
      }`,
      petugasParams
    );
    const [[{ total_petugas }]] = await pool.query(
      "SELECT COUNT(*) AS total_petugas FROM users WHERE role = 'petugas' AND is_active = 1"
    );

    res.json({
      success: true,
      data: {
        total_pelanggan,
        total_survei,
        survei_hari_ini,
        pelanggan_baru,
        total_petugas,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal memuat statistik.", error: err.message });
  }
});

app.get("/api/survei/map", authenticate, async (req, res) => {
  try {
    const { whereClause, params } = buildSurveiFilters(req);
    const [rows] = await pool.query(
      `SELECT s.id, s.idpel, s.no_meter, s.nama, s.alamat, s.tarif, s.daya,
              s.is_new_customer, s.latitude, s.longitude, s.akurasi_gps, s.alamat_tikor,
              s.foto_meter, s.foto_rumah, s.foto_tambahan, s.keterangan, s.surveyed_at,
              u.nama AS petugas_nama
       FROM survei s
       LEFT JOIN users u ON u.id = s.petugas_id
       ${whereClause}
       ORDER BY s.surveyed_at DESC
       LIMIT 1000`,
      params
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal memuat data peta survei.", error: err.message });
  }
});

app.get("/api/survei/export", authenticate, requireAdmin, async (req, res) => {
  try {
    const { whereClause, params } = buildSurveiFilters(req);
    const [rows] = await pool.query(
      `SELECT s.*, u.nama AS petugas_nama, u.username AS petugas_username,
              v.nama AS verified_by_nama
       FROM survei s
       LEFT JOIN users u ON u.id = s.petugas_id
       LEFT JOIN users v ON v.id = s.verified_by
       ${whereClause}
       ORDER BY s.surveyed_at DESC`,
      params
    );

    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal mengambil data export survei.", error: err.message });
  }
});

app.get("/api/survei", authenticate, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const { whereClause, params } = buildSurveiFilters(req);

    const sortMap = {
      surveyed_at: "s.surveyed_at",
      idpel: "s.idpel",
      nama: "s.nama",
      petugas_nama: "u.nama",
    };
    const sortBy = sortMap[req.query.sortBy] || "s.surveyed_at";
    const sortOrder = req.query.sortOrder === "asc" ? "ASC" : "DESC";

    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM survei s ${whereClause}`, params);

    const [rows] = await pool.query(
      `SELECT s.*, u.nama AS petugas_nama, u.username AS petugas_username,
              v.nama AS verified_by_nama
       FROM survei s
       LEFT JOIN users u ON u.id = s.petugas_id
       LEFT JOIN users v ON v.id = s.verified_by
       ${whereClause}
       ORDER BY ${sortBy} ${sortOrder}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows,
      pagination: buildPaginationMeta(page, limit, total),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal mengambil data survei.", error: err.message });
  }
});

app.post(
  "/api/survei",
  authenticate,
  uploadSurveyPhotos.fields([
    { name: "foto_meter", maxCount: 1 },
    { name: "foto_rumah", maxCount: 1 },
    { name: "foto_tambahan", maxCount: 1 },
  ]),
  async (req, res) => {
    const files = req.files || {};
    const foto_meter = files.foto_meter?.[0]?.filename || null;
    const foto_rumah = files.foto_rumah?.[0]?.filename || null;
    const foto_tambahan = files.foto_tambahan?.[0]?.filename || null;

    try {
      const client_uid = cleanStr(req.body.client_uid) || null;
      if (client_uid) {
        const [existing] = await pool.execute("SELECT * FROM survei WHERE client_uid = ? LIMIT 1", [client_uid]);
        if (existing.length) {
          removeUploadedFile(foto_meter);
          removeUploadedFile(foto_rumah);
          removeUploadedFile(foto_tambahan);
          return res.status(200).json({
            success: true,
            message: "Survei sudah tersinkronisasi sebelumnya.",
            data: existing[0],
          });
        }
      }

      const pelanggan_id = req.body.pelanggan_id ? Number(req.body.pelanggan_id) : null;
      const is_new_customer = req.body.is_new_customer === "1" || req.body.is_new_customer === true || !pelanggan_id ? 1 : 0;

      let idpel = cleanStr(req.body.idpel);
      let no_meter = cleanStr(req.body.no_meter) || null;
      let nama = cleanStr(req.body.nama);
      let provinsi_kode = cleanStr(req.body.provinsi_kode) || null;
      let provinsi_nama = cleanStr(req.body.provinsi_nama) || null;
      let kabupaten_kode = cleanStr(req.body.kabupaten_kode) || null;
      let kabupaten_nama = cleanStr(req.body.kabupaten_nama) || null;
      let kecamatan_kode = cleanStr(req.body.kecamatan_kode) || null;
      let kecamatan_nama = cleanStr(req.body.kecamatan_nama) || null;
      let desa_kode = cleanStr(req.body.desa_kode) || null;
      let desa_nama = cleanStr(req.body.desa_nama) || null;
      let alamat = cleanStr(req.body.alamat);
      let tarif = cleanStr(req.body.tarif) || null;
      let daya = req.body.daya ? parseInt(req.body.daya, 10) : null;

      // If linked to master pelanggan, read authoritative data from DB (petugas cannot alter master DB)
      if (pelanggan_id && !is_new_customer) {
        const [custRows] = await pool.execute("SELECT * FROM pelanggan WHERE id = ? LIMIT 1", [pelanggan_id]);
        if (custRows.length) {
          const c = custRows[0];
          idpel = c.idpel;
          no_meter = c.no_meter;
          nama = c.nama;
          provinsi_kode = c.provinsi_kode;
          provinsi_nama = c.provinsi_nama;
          kabupaten_kode = c.kabupaten_kode;
          kabupaten_nama = c.kabupaten_nama;
          kecamatan_kode = c.kecamatan_kode;
          kecamatan_nama = c.kecamatan_nama;
          desa_kode = c.desa_kode;
          desa_nama = c.desa_nama;
          alamat = c.alamat;
          tarif = c.tarif;
          daya = c.daya;
        }
      }

      const latitude = Number(req.body.latitude);
      const longitude = Number(req.body.longitude);
      const akurasi_gps = req.body.akurasi_gps ? Number(req.body.akurasi_gps) : null;
      const alamat_tikor = cleanStr(req.body.alamat_tikor) || null;
      const keterangan = cleanStr(req.body.keterangan) || null;
      const surveyed_at = req.body.surveyed_at ? new Date(req.body.surveyed_at) : new Date();

      if (!idpel || !nama || !alamat) {
        throw new Error("IDPEL, Nama, dan Alamat pelanggan wajib diisi.");
      }
      if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
        throw new Error("Titik koordinat (Latitude & Longitude) wajib valid.");
      }

      const [result] = await pool.execute(
        `INSERT INTO survei (
          pelanggan_id, petugas_id, is_new_customer, idpel, no_meter, nama,
          provinsi_kode, provinsi_nama, kabupaten_kode, kabupaten_nama,
          kecamatan_kode, kecamatan_nama, desa_kode, desa_nama,
          alamat, tarif, daya,
          latitude, longitude, akurasi_gps, alamat_tikor, foto_meter, foto_rumah, foto_tambahan, keterangan, client_uid, surveyed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          is_new_customer ? null : pelanggan_id,
          req.user.id,
          is_new_customer,
          idpel,
          no_meter,
          nama,
          provinsi_kode,
          provinsi_nama,
          kabupaten_kode,
          kabupaten_nama,
          kecamatan_kode,
          kecamatan_nama,
          desa_kode,
          desa_nama,
          alamat,
          tarif,
          daya,
          latitude,
          longitude,
          akurasi_gps,
          alamat_tikor,
          foto_meter,
          foto_rumah,
          foto_tambahan,
          keterangan,
          client_uid,
          Number.isNaN(surveyed_at.getTime()) ? new Date() : surveyed_at,
        ]
      );

      res.status(201).json({
        success: true,
        message: "Data survei berhasil disimpan.",
        data: { id: result.insertId, idpel, nama, is_new_customer },
      });
    } catch (err) {
      removeUploadedFile(foto_meter);
      removeUploadedFile(foto_rumah);
      removeUploadedFile(foto_tambahan);
      res.status(400).json({ success: false, message: err.message || "Gagal menyimpan survei." });
    }
  }
);

app.put(
  "/api/survei/:id",
  authenticate,
  requireAdmin,
  uploadSurveyPhotos.fields([
    { name: "foto_meter", maxCount: 1 },
    { name: "foto_rumah", maxCount: 1 },
    { name: "foto_tambahan", maxCount: 1 },
  ]),
  async (req, res) => {
    const files = req.files || {};
    const newFotoMeter = files.foto_meter?.[0]?.filename || null;
    const newFotoRumah = files.foto_rumah?.[0]?.filename || null;
    const newFotoTambahan = files.foto_tambahan?.[0]?.filename || null;

    try {
      const id = Number(req.params.id);
      const [existingRows] = await pool.execute("SELECT * FROM survei WHERE id = ? LIMIT 1", [id]);
      if (!existingRows.length) {
        removeUploadedFile(newFotoMeter);
        removeUploadedFile(newFotoRumah);
        removeUploadedFile(newFotoTambahan);
        return res.status(404).json({ success: false, message: "Data survei tidak ditemukan." });
      }
      const existing = existingRows[0];

      const idpel = cleanStr(req.body.idpel);
      const no_meter = cleanStr(req.body.no_meter) || null;
      const nama = cleanStr(req.body.nama);
      const provinsi_kode = cleanStr(req.body.provinsi_kode) || null;
      const provinsi_nama = cleanStr(req.body.provinsi_nama) || null;
      const kabupaten_kode = cleanStr(req.body.kabupaten_kode) || null;
      const kabupaten_nama = cleanStr(req.body.kabupaten_nama) || null;
      const kecamatan_kode = cleanStr(req.body.kecamatan_kode) || null;
      const kecamatan_nama = cleanStr(req.body.kecamatan_nama) || null;
      const desa_kode = cleanStr(req.body.desa_kode) || null;
      const desa_nama = cleanStr(req.body.desa_nama) || null;
      const alamat = cleanStr(req.body.alamat);
      const tarif = cleanStr(req.body.tarif) || null;
      const daya = req.body.daya ? parseInt(req.body.daya, 10) : null;
      const latitude = Number(req.body.latitude);
      const longitude = Number(req.body.longitude);
      const alamat_tikor = cleanStr(req.body.alamat_tikor) || null;
      const keterangan = cleanStr(req.body.keterangan) || null;

      if (!idpel || !nama || !alamat) {
        throw new Error("IDPEL, Nama, dan Alamat wajib diisi.");
      }
      if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
        throw new Error("Titik koordinat (Latitude & Longitude) wajib valid.");
      }

      const foto_meter = newFotoMeter || existing.foto_meter;
      const foto_rumah = newFotoRumah || existing.foto_rumah;
      const foto_tambahan = newFotoTambahan || existing.foto_tambahan;

      await pool.execute(
        `UPDATE survei SET
          idpel = ?, no_meter = ?, nama = ?,
          provinsi_kode = ?, provinsi_nama = ?, kabupaten_kode = ?, kabupaten_nama = ?,
          kecamatan_kode = ?, kecamatan_nama = ?, desa_kode = ?, desa_nama = ?,
          alamat = ?, tarif = ?, daya = ?,
          latitude = ?, longitude = ?, alamat_tikor = ?,
          foto_meter = ?, foto_rumah = ?, foto_tambahan = ?, keterangan = ?
         WHERE id = ?`,
        [
          idpel, no_meter, nama,
          provinsi_kode, provinsi_nama, kabupaten_kode, kabupaten_nama,
          kecamatan_kode, kecamatan_nama, desa_kode, desa_nama,
          alamat, tarif, daya,
          latitude, longitude, alamat_tikor,
          foto_meter, foto_rumah, foto_tambahan, keterangan, id,
        ]
      );

      if (newFotoMeter && existing.foto_meter) removeUploadedFile(existing.foto_meter);
      if (newFotoRumah && existing.foto_rumah) removeUploadedFile(existing.foto_rumah);
      if (newFotoTambahan && existing.foto_tambahan) removeUploadedFile(existing.foto_tambahan);

      res.json({ success: true, message: "Hasil survei berhasil diperbarui." });
    } catch (err) {
      removeUploadedFile(newFotoMeter);
      removeUploadedFile(newFotoRumah);
      removeUploadedFile(newFotoTambahan);
      res.status(400).json({ success: false, message: err.message || "Gagal memperbarui hasil survei." });
    }
  }
);

app.put("/api/survei/:id/verify", authenticate, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const is_verified = req.body.is_verified ? 1 : 0;
    const keterangan_admin = cleanStr(req.body.keterangan_admin) || null;

    const [rows] = await pool.execute("SELECT id FROM survei WHERE id = ? LIMIT 1", [id]);
    if (!rows.length) {
      return res.status(404).json({ success: false, message: "Data survei tidak ditemukan." });
    }

    await pool.execute(
      `UPDATE survei
       SET is_verified = ?,
           keterangan_admin = ?,
           verified_by = ?,
           verified_at = ?
       WHERE id = ?`,
      [is_verified, keterangan_admin, is_verified ? req.user.id : null, is_verified ? new Date() : null, id]
    );

    res.json({
      success: true,
      message: is_verified ? "Hasil survei berhasil diverifikasi." : "Verifikasi survei dibatalkan.",
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal memverifikasi survei.", error: err.message });
  }
});

app.delete("/api/survei/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.execute("SELECT foto_meter, foto_rumah, foto_tambahan FROM survei WHERE id = ? LIMIT 1", [id]);
    if (!rows.length) {
      return res.status(404).json({ success: false, message: "Data survei tidak ditemukan." });
    }

    await pool.execute("DELETE FROM survei WHERE id = ?", [id]);
    removeUploadedFile(rows[0].foto_meter);
    removeUploadedFile(rows[0].foto_rumah);
    removeUploadedFile(rows[0].foto_tambahan);

    res.json({ success: true, message: "Data survei berhasil dihapus." });
  } catch (err) {
    res.status(500).json({ success: false, message: "Gagal menghapus survei.", error: err.message });
  }
});

// ============================================================
// Global Error Handler
// ============================================================
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ success: false, message: `Upload gagal: ${err.message}` });
  }
  res.status(500).json({ success: false, message: err.message || "Terjadi kesalahan pada server." });
});

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
