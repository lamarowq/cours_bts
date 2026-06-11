import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { q } from "../db.js";

export const foldersRouter = Router();
export const tagsRouter = Router();
export const filesRouter = Router();
export const dashboardRouter = Router();
export const revisionsRouter = Router();

/* ---------------- Dossiers & sous-dossiers ---------------- */
foldersRouter.get("/", async (req, res) => {
  const params = [req.userId];
  let where = "user_id = $1";
  if (req.query.subject) { where += " AND subject_id = $2"; params.push(req.query.subject); }
  const { rows } = await q(`SELECT * FROM folders WHERE ${where} ORDER BY name`, params);
  res.json(rows);
});

foldersRouter.post("/", async (req, res) => {
  const { name, subject_id, parent_id = null } = req.body || {};
  if (!name?.trim() || !subject_id)
    return res.status(400).json({ error: "Nom et matière requis" });
  const { rows } = await q(
    "INSERT INTO folders (user_id, subject_id, parent_id, name) VALUES ($1,$2,$3,$4) RETURNING *",
    [req.userId, subject_id, parent_id || null, name.trim()]
  );
  res.status(201).json(rows[0]);
});

foldersRouter.put("/:id", async (req, res) => {
  const { rows } = await q(
    "UPDATE folders SET name = COALESCE($1, name) WHERE id = $2 AND user_id = $3 RETURNING *",
    [req.body?.name, req.params.id, req.userId]
  );
  if (!rows[0]) return res.status(404).json({ error: "Dossier introuvable" });
  res.json(rows[0]);
});

foldersRouter.delete("/:id", async (req, res) => {
  const r = await q("DELETE FROM folders WHERE id = $1 AND user_id = $2", [
    req.params.id, req.userId,
  ]);
  if (r.rowCount === 0) return res.status(404).json({ error: "Dossier introuvable" });
  res.json({ ok: true });
});

/* ---------------- Tags ---------------- */
tagsRouter.get("/", async (req, res) => {
  const { rows } = await q(
    `SELECT t.id, t.name, COUNT(ct.course_id)::int AS usage_count
     FROM tags t LEFT JOIN course_tags ct ON ct.tag_id = t.id
     WHERE t.user_id = $1 GROUP BY t.id ORDER BY t.name`,
    [req.userId]
  );
  res.json(rows);
});

/* ---------------- Pièces jointes ---------------- */
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.resolve("uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "image/png", "image/jpeg", "image/gif", "image/webp",
  "text/plain", "application/zip",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (_req, file, cb) =>
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${path.extname(file.originalname)}`),
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    ALLOWED_MIME.has(file.mimetype)
      ? cb(null, true)
      : cb(new Error("Type de fichier non autorisé (PDF, DOCX, images, ZIP…)")),
});

filesRouter.post("/courses/:courseId", upload.array("files", 10), async (req, res) => {
  const course = await q("SELECT id FROM courses WHERE id = $1 AND user_id = $2", [
    req.params.courseId, req.userId,
  ]);
  if (!course.rows[0]) return res.status(404).json({ error: "Cours introuvable" });
  const created = [];
  for (const f of req.files || []) {
    const { rows } = await q(
      `INSERT INTO attachments (course_id, user_id, stored_name, original_name, mime_type, size_bytes)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING id, original_name, mime_type, size_bytes`,
      [req.params.courseId, req.userId, f.filename, f.originalname, f.mimetype, f.size]
    );
    created.push(rows[0]);
  }
  res.status(201).json(created);
});

filesRouter.get("/:id", async (req, res) => {
  const { rows } = await q(
    "SELECT * FROM attachments WHERE id = $1 AND user_id = $2",
    [req.params.id, req.userId]
  );
  const att = rows[0];
  if (!att) return res.status(404).json({ error: "Fichier introuvable" });
  res.setHeader("Content-Type", att.mime_type);
  res.setHeader("Content-Disposition",
    `inline; filename*=UTF-8''${encodeURIComponent(att.original_name)}`);
  res.sendFile(path.join(UPLOAD_DIR, att.stored_name));
});

filesRouter.delete("/:id", async (req, res) => {
  const { rows } = await q(
    "DELETE FROM attachments WHERE id = $1 AND user_id = $2 RETURNING stored_name",
    [req.params.id, req.userId]
  );
  if (!rows[0]) return res.status(404).json({ error: "Fichier introuvable" });
  fs.promises.unlink(path.join(UPLOAD_DIR, rows[0].stored_name)).catch(() => {});
  res.json({ ok: true });
});

/* ---------------- Tableau de bord ---------------- */
dashboardRouter.get("/", async (req, res) => {
  const uid = [req.userId];
  const [totals, bySubject, recent, upcoming, byType, weekly] = await Promise.all([
    q(`SELECT
         COUNT(*) FILTER (WHERE NOT archived)::int                AS total,
         COUNT(*) FILTER (WHERE favorite AND NOT archived)::int   AS favorites,
         COUNT(*) FILTER (WHERE revised AND NOT archived)::int    AS revised,
         COUNT(*) FILTER (WHERE archived)::int                    AS archived
       FROM courses WHERE user_id = $1`, uid),
    q(`SELECT s.id, s.name, s.color, s.icon,
         COUNT(c.id) FILTER (WHERE NOT c.archived)::int               AS count,
         COUNT(c.id) FILTER (WHERE c.revised AND NOT c.archived)::int AS revised
       FROM subjects s LEFT JOIN courses c ON c.subject_id = s.id
       WHERE s.user_id = $1 GROUP BY s.id ORDER BY count DESC, s.name`, uid),
    q(`SELECT c.id, c.title, c.type, c.date, c.created_at,
              s.name AS subject_name, s.color AS subject_color
       FROM courses c JOIN subjects s ON s.id = c.subject_id
       WHERE c.user_id = $1 AND NOT c.archived
       ORDER BY c.created_at DESC LIMIT 6`, uid),
    q(`SELECT c.id, c.title, c.type, c.due_date,
              s.name AS subject_name, s.color AS subject_color
       FROM courses c JOIN subjects s ON s.id = c.subject_id
       WHERE c.user_id = $1 AND NOT c.archived
         AND c.due_date IS NOT NULL AND c.due_date >= CURRENT_DATE
       ORDER BY c.due_date ASC LIMIT 6`, uid),
    q(`SELECT type, COUNT(*)::int AS count FROM courses
       WHERE user_id = $1 AND NOT archived GROUP BY type`, uid),
    q(`SELECT date_trunc('week', created_at)::date AS week, COUNT(*)::int AS count
       FROM courses WHERE user_id = $1
         AND created_at >= now() - interval '8 weeks'
       GROUP BY week ORDER BY week`, uid),
  ]);
  res.json({
    totals: totals.rows[0],
    by_subject: bySubject.rows,
    recent: recent.rows,
    upcoming: upcoming.rows,
    by_type: byType.rows,
    weekly: weekly.rows,
  });
});

/* ---------------- Calendrier de révision ---------------- */
revisionsRouter.get("/", async (req, res) => {
  const params = [req.userId];
  let where = "r.user_id = $1";
  if (req.query.from) { params.push(req.query.from); where += ` AND r.date >= $${params.length}`; }
  if (req.query.to) { params.push(req.query.to); where += ` AND r.date <= $${params.length}`; }
  const { rows } = await q(
    `SELECT r.*, s.name AS subject_name, s.color AS subject_color, c.title AS course_title
     FROM revision_events r
     LEFT JOIN subjects s ON s.id = r.subject_id
     LEFT JOIN courses c ON c.id = r.course_id
     WHERE ${where} ORDER BY r.date, r.id`,
    params
  );
  res.json(rows);
});

revisionsRouter.post("/", async (req, res) => {
  const { title, date, course_id = null, subject_id = null } = req.body || {};
  if (!title?.trim() || !date)
    return res.status(400).json({ error: "Titre et date requis" });
  const { rows } = await q(
    `INSERT INTO revision_events (user_id, course_id, subject_id, title, date)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [req.userId, course_id || null, subject_id || null, title.trim(), date]
  );
  res.status(201).json(rows[0]);
});

revisionsRouter.patch("/:id", async (req, res) => {
  const { rows } = await q(
    `UPDATE revision_events SET done = COALESCE($1, done), date = COALESCE($2, date)
     WHERE id = $3 AND user_id = $4 RETURNING *`,
    [req.body?.done, req.body?.date, req.params.id, req.userId]
  );
  if (!rows[0]) return res.status(404).json({ error: "Événement introuvable" });
  res.json(rows[0]);
});

revisionsRouter.delete("/:id", async (req, res) => {
  const r = await q("DELETE FROM revision_events WHERE id = $1 AND user_id = $2", [
    req.params.id, req.userId,
  ]);
  if (r.rowCount === 0) return res.status(404).json({ error: "Événement introuvable" });
  res.json({ ok: true });
});
