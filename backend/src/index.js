import express from "express";
import cors from "cors";
import { initDb } from "./db.js";
import { auth } from "./middleware/auth.js";
import authRouter from "./routes/auth.js";
import subjectsRouter from "./routes/subjects.js";
import coursesRouter from "./routes/courses.js";
import {
  foldersRouter, tagsRouter, filesRouter,
  dashboardRouter, revisionsRouter,
} from "./routes/misc.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRouter);
app.use("/api/subjects", auth, subjectsRouter);
app.use("/api/courses", auth, coursesRouter);
app.use("/api/folders", auth, foldersRouter);
app.use("/api/tags", auth, tagsRouter);
app.use("/api/files", auth, filesRouter);
app.use("/api/dashboard", auth, dashboardRouter);
app.use("/api/revisions", auth, revisionsRouter);

// Gestion centralisée des erreurs
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Erreur serveur" });
});

const PORT = process.env.PORT || 4000;
initDb()
  .then(() => app.listen(PORT, () => console.log(`✓ API StudyHub sur le port ${PORT}`)))
  .catch((err) => {
    console.error("Impossible d'initialiser la base :", err);
    process.exit(1);
  });
