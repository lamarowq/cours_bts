import { Router } from "express";
import { q } from "../db.js";

const router = Router();

router.get("/", async (req, res) => {
  const { rows } = await q(
    `SELECT s.*,
       COUNT(c.id) FILTER (WHERE NOT c.archived)                 ::int AS course_count,
       COUNT(c.id) FILTER (WHERE c.revised AND NOT c.archived)   ::int AS revised_count
     FROM subjects s
     LEFT JOIN courses c ON c.subject_id = s.id
     WHERE s.user_id = $1
     GROUP BY s.id
     ORDER BY s.name`,
    [req.userId]
  );
  res.json(rows);
});

router.post("/", async (req, res) => {
  const { name, color = "#2D5BFF", icon = "book" } = req.body || {};
  if (!name?.trim()) return res.status(400).json({ error: "Le nom de la matière est requis" });
  try {
    const { rows } = await q(
      "INSERT INTO subjects (user_id, name, color, icon) VALUES ($1,$2,$3,$4) RETURNING *",
      [req.userId, name.trim(), color, icon]
    );
    res.status(201).json({ ...rows[0], course_count: 0, revised_count: 0 });
  } catch (e) {
    if (e.code === "23505") return res.status(409).json({ error: "Cette matière existe déjà" });
    throw e;
  }
});

router.put("/:id", async (req, res) => {
  const { name, color, icon } = req.body || {};
  const { rows } = await q(
    `UPDATE subjects SET
       name  = COALESCE($1, name),
       color = COALESCE($2, color),
       icon  = COALESCE($3, icon)
     WHERE id = $4 AND user_id = $5 RETURNING *`,
    [name, color, icon, req.params.id, req.userId]
  );
  if (!rows[0]) return res.status(404).json({ error: "Matière introuvable" });
  res.json(rows[0]);
});

router.delete("/:id", async (req, res) => {
  const r = await q("DELETE FROM subjects WHERE id = $1 AND user_id = $2", [
    req.params.id,
    req.userId,
  ]);
  if (r.rowCount === 0) return res.status(404).json({ error: "Matière introuvable" });
  res.json({ ok: true });
});

export default router;
