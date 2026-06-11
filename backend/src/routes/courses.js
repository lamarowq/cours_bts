import { Router } from "express";
import { q, pool } from "../db.js";

const router = Router();

const COURSE_SELECT = `
  SELECT c.*, s.name AS subject_name, s.color AS subject_color, s.icon AS subject_icon,
    COALESCE(
      (SELECT json_agg(json_build_object('id', t.id, 'name', t.name) ORDER BY t.name)
       FROM course_tags ct JOIN tags t ON t.id = ct.tag_id WHERE ct.course_id = c.id),
      '[]'
    ) AS tags,
    COALESCE(
      (SELECT json_agg(json_build_object(
         'id', a.id, 'original_name', a.original_name,
         'mime_type', a.mime_type, 'size_bytes', a.size_bytes))
       FROM attachments a WHERE a.course_id = c.id),
      '[]'
    ) AS attachments
  FROM courses c
  JOIN subjects s ON s.id = c.subject_id`;

async function setTags(client, userId, courseId, tagNames) {
  await client.query("DELETE FROM course_tags WHERE course_id = $1", [courseId]);
  for (const raw of tagNames || []) {
    const name = String(raw).trim().toLowerCase();
    if (!name) continue;
    const t = await client.query(
      `INSERT INTO tags (user_id, name) VALUES ($1,$2)
       ON CONFLICT (user_id, name) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [userId, name]
    );
    await client.query(
      "INSERT INTO course_tags (course_id, tag_id) VALUES ($1,$2) ON CONFLICT DO NOTHING",
      [courseId, t.rows[0].id]
    );
  }
}

// Liste avec recherche et filtres
router.get("/", async (req, res) => {
  const { search, subject, type, tag, favorite, archived, folder, from, to, sort } = req.query;
  const where = ["c.user_id = $1"];
  const params = [req.userId];
  let i = 2;

  where.push(archived === "true" ? "c.archived = TRUE" : "c.archived = FALSE");
  if (subject) { where.push(`c.subject_id = $${i++}`); params.push(subject); }
  if (type) { where.push(`c.type = $${i++}`); params.push(type); }
  if (favorite === "true") where.push("c.favorite = TRUE");
  if (folder) { where.push(`c.folder_id = $${i++}`); params.push(folder); }
  if (from) { where.push(`c.date >= $${i++}`); params.push(from); }
  if (to) { where.push(`c.date <= $${i++}`); params.push(to); }
  if (tag) {
    where.push(`EXISTS (SELECT 1 FROM course_tags ct JOIN tags t ON t.id = ct.tag_id
                WHERE ct.course_id = c.id AND t.name = $${i++})`);
    params.push(String(tag).toLowerCase());
  }
  if (search) {
    where.push(`(c.title ILIKE $${i} OR c.description ILIKE $${i} OR c.content ILIKE $${i})`);
    params.push(`%${search}%`);
    i++;
  }

  const order =
    sort === "oldest" ? "c.date ASC, c.id ASC"
    : sort === "title" ? "c.title ASC"
    : "c.date DESC, c.id DESC";

  const { rows } = await q(`${COURSE_SELECT} WHERE ${where.join(" AND ")} ORDER BY ${order}`, params);
  res.json(rows);
});

router.get("/:id", async (req, res) => {
  const { rows } = await q(`${COURSE_SELECT} WHERE c.id = $1 AND c.user_id = $2`, [
    req.params.id,
    req.userId,
  ]);
  if (!rows[0]) return res.status(404).json({ error: "Cours introuvable" });
  res.json(rows[0]);
});

router.post("/", async (req, res) => {
  const { title, description = "", content = "", subject_id, folder_id = null,
          type = "cours", date, due_date = null, tags = [] } = req.body || {};
  if (!title?.trim()) return res.status(400).json({ error: "Le titre est requis" });
  if (!subject_id) return res.status(400).json({ error: "La matière est requise" });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `INSERT INTO courses (user_id, subject_id, folder_id, title, description, content, type, date, due_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,COALESCE($8, CURRENT_DATE),$9) RETURNING id`,
      [req.userId, subject_id, folder_id || null, title.trim(), description, content, type, date || null, due_date || null]
    );
    await setTags(client, req.userId, rows[0].id, tags);
    await client.query("COMMIT");
    const full = await q(`${COURSE_SELECT} WHERE c.id = $1`, [rows[0].id]);
    res.status(201).json(full.rows[0]);
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
});

router.put("/:id", async (req, res) => {
  const { title, description, content, subject_id, folder_id,
          type, date, due_date, tags } = req.body || {};
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `UPDATE courses SET
         title       = COALESCE($1, title),
         description = COALESCE($2, description),
         content     = COALESCE($3, content),
         subject_id  = COALESCE($4, subject_id),
         folder_id   = $5,
         type        = COALESCE($6, type),
         date        = COALESCE($7, date),
         due_date    = $8,
         updated_at  = now()
       WHERE id = $9 AND user_id = $10 RETURNING id`,
      [title, description, content, subject_id,
       folder_id === undefined ? null : folder_id,
       type, date,
       due_date === undefined ? null : due_date,
       req.params.id, req.userId]
    );
    if (!rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Cours introuvable" });
    }
    if (tags !== undefined) await setTags(client, req.userId, rows[0].id, tags);
    await client.query("COMMIT");
    const full = await q(`${COURSE_SELECT} WHERE c.id = $1`, [rows[0].id]);
    res.json(full.rows[0]);
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
});

// Bascules rapides : favori / archive / révisé — et déplacement (drag & drop)
router.patch("/:id", async (req, res) => {
  const allowed = ["favorite", "archived", "revised", "folder_id", "subject_id"];
  const sets = [];
  const params = [];
  let i = 1;
  for (const key of allowed) {
    if (key in (req.body || {})) {
      sets.push(`${key} = $${i++}`);
      params.push(req.body[key]);
    }
  }
  if (sets.length === 0) return res.status(400).json({ error: "Aucun champ à modifier" });
  if ("revised" in req.body)
    sets.push(req.body.revised ? "revised_at = now()" : "revised_at = NULL");
  params.push(req.params.id, req.userId);
  const { rows } = await q(
    `UPDATE courses SET ${sets.join(", ")}, updated_at = now()
     WHERE id = $${i++} AND user_id = $${i} RETURNING id`,
    params
  );
  if (!rows[0]) return res.status(404).json({ error: "Cours introuvable" });
  const full = await q(`${COURSE_SELECT} WHERE c.id = $1`, [rows[0].id]);
  res.json(full.rows[0]);
});

router.delete("/:id", async (req, res) => {
  const r = await q("DELETE FROM courses WHERE id = $1 AND user_id = $2", [
    req.params.id,
    req.userId,
  ]);
  if (r.rowCount === 0) return res.status(404).json({ error: "Cours introuvable" });
  res.json({ ok: true });
});

export default router;
