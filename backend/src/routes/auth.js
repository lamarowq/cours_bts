import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { q } from "../db.js";
import { auth, JWT_SECRET } from "../middleware/auth.js";

const router = Router();

const DEFAULT_SUBJECTS = [
  { name: "Culture Générale et Expression", color: "#E0633F", icon: "feather" },
  { name: "Anglais", color: "#8B5CF6", icon: "globe" },
  { name: "Mathématiques", color: "#0EA5E9", icon: "sigma" },
  { name: "CEJM", color: "#D9A02B", icon: "scale" },
  { name: "Cybersécurité", color: "#DC2655", icon: "shield" },
  { name: "Réseaux", color: "#0D9488", icon: "network" },
  { name: "Développement Web", color: "#2D5BFF", icon: "code" },
  { name: "Base de données", color: "#7C3AED", icon: "database" },
  { name: "Support et Maintenance", color: "#64748B", icon: "wrench" },
  { name: "Ateliers professionnels", color: "#16A34A", icon: "briefcase" },
];

function sign(userId) {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: "7d" });
}

router.post("/register", async (req, res) => {
  const { email, password, name } = req.body || {};
  if (!email || !password || !name)
    return res.status(400).json({ error: "Nom, e-mail et mot de passe requis" });
  if (password.length < 8)
    return res.status(400).json({ error: "Le mot de passe doit faire au moins 8 caractères" });
  const existing = await q("SELECT id FROM users WHERE email = $1", [email.toLowerCase()]);
  if (existing.rowCount > 0)
    return res.status(409).json({ error: "Un compte existe déjà avec cet e-mail" });
  const hash = await bcrypt.hash(password, 11);
  const { rows } = await q(
    "INSERT INTO users (email, password_hash, name) VALUES ($1,$2,$3) RETURNING id, email, name",
    [email.toLowerCase(), hash, name]
  );
  const user = rows[0];
  // Matières BTS SIO créées par défaut
  for (const s of DEFAULT_SUBJECTS) {
    await q(
      "INSERT INTO subjects (user_id, name, color, icon) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING",
      [user.id, s.name, s.color, s.icon]
    );
  }
  res.status(201).json({ token: sign(user.id), user });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password)
    return res.status(400).json({ error: "E-mail et mot de passe requis" });
  const { rows } = await q("SELECT * FROM users WHERE email = $1", [email.toLowerCase()]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash)))
    return res.status(401).json({ error: "Identifiants incorrects" });
  res.json({ token: sign(user.id), user: { id: user.id, email: user.email, name: user.name } });
});

router.get("/me", auth, async (req, res) => {
  const { rows } = await q("SELECT id, email, name FROM users WHERE id = $1", [req.userId]);
  if (!rows[0]) return res.status(404).json({ error: "Utilisateur introuvable" });
  res.json(rows[0]);
});

export default router;
