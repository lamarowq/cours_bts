import pg from "pg";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const pool = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgres://studyhub:studyhub@localhost:5432/studyhub",
});

export async function initDb() {
  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  // Retry : la base peut mettre quelques secondes à démarrer sous Docker
  for (let attempt = 1; attempt <= 10; attempt++) {
    try {
      await pool.query(schema);
      console.log("✓ Base de données initialisée");
      return;
    } catch (err) {
      if (attempt === 10) throw err;
      console.log(`Base indisponible (tentative ${attempt}/10), nouvel essai dans 2 s…`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

export const q = (text, params) => pool.query(text, params);
