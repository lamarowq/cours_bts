# 📚 StudyHub SIO

Application web complète pour organiser, classer et retrouver tous vos cours pendant les deux années de BTS SIO : matières, cours/TP/projets, pièces jointes, dossiers, favoris, archives, recherche, tableau de bord, fiches et calendrier de révision.

Stack : **React 18 + TypeScript + Tailwind CSS** (frontend) · **Node.js 22 + Express** (backend) · **PostgreSQL 16** · **JWT** · **Docker Compose**.

---

## 🚀 Démarrage rapide (Docker — recommandé)

Prérequis : Docker + Docker Compose.

```bash
docker compose up --build
```

Puis ouvrez **http://localhost:8080**, créez un compte : les **10 matières du BTS SIO** sont créées automatiquement (Culture Générale et Expression, Anglais, Mathématiques, CEJM, Cybersécurité, Réseaux, Développement Web, Base de données, Support et Maintenance, Ateliers professionnels), chacune avec sa couleur et son icône.

Les données (base + fichiers uploadés) sont persistées dans des volumes Docker (`db_data`, `uploads`).

> ⚠️ En production, changez `JWT_SECRET` et le mot de passe PostgreSQL dans `docker-compose.yml`.

---

## 🧑‍💻 Démarrage en développement (sans Docker)

Prérequis : Node.js ≥ 20, PostgreSQL ≥ 14.

```bash
# 1. Base de données
createuser studyhub --pwprompt          # mot de passe : studyhub
createdb studyhub -O studyhub

# 2. Backend (port 4000) — le schéma SQL est appliqué automatiquement au démarrage
cd backend
npm install
npm run dev

# 3. Frontend (port 5173, proxy /api → 4000)
cd frontend
npm install
npm run dev
```

Variables d'environnement backend (voir `.env.example`) : `DATABASE_URL`, `JWT_SECRET`, `PORT`, `UPLOAD_DIR`.

---

## 🗂️ Architecture du projet

```
studyhub/
├── docker-compose.yml          # db (postgres:16) + backend + frontend (nginx)
├── backend/
│   ├── Dockerfile
│   └── src/
│       ├── index.js            # Express, montage des routes /api/*
│       ├── db.js               # Pool pg + init schéma avec retry
│       ├── schema.sql          # Schéma complet (idempotent)
│       ├── middleware/auth.js  # Vérification JWT (Bearer)
│       └── routes/
│           ├── auth.js         # register / login / me (+ matières par défaut)
│           ├── subjects.js     # CRUD matières + compteurs
│           ├── courses.js      # CRUD cours, filtres, recherche, PATCH (favoris,
│           │                   #   archive, révisé, drag & drop dossier/matière)
│           └── misc.js         # dossiers, tags, fichiers (multer), dashboard,
│                               #   sessions de révision
└── frontend/
    ├── Dockerfile              # build Vite → nginx (proxy /api → backend)
    ├── nginx.conf
    └── src/
        ├── main.tsx / App.tsx  # Routing + layout protégé (sidebar, topbar mobile)
        ├── types.ts            # Types partagés + libellés FR
        ├── lib/
        │   ├── api.ts          # Client fetch typé (JWT, upload, téléchargement)
        │   └── AppContext.tsx  # Auth, matières, tags, thème clair/sombre
        ├── components/
        │   ├── Sidebar.tsx     # Navigation + cible de drag & drop par matière
        │   ├── Course.tsx      # Carte (draggable), modale création/édition, détail
        │   ├── SubjectModal.tsx# Création/édition de matière (couleur + icône)
        │   └── ui.tsx          # ProgressRing, badges, modale, icônes…
        └── pages/
            ├── Dashboard.tsx   # Stats, anneaux de progression, échéances
            ├── CoursesPage.tsx # Tous les cours / favoris / archives + filtres
            ├── SubjectPage.tsx # Vue matière : dossiers/sous-dossiers, drag & drop
            ├── RevisionsPage.tsx # Fiches, progression, calendrier de révision
            └── Login.tsx
```

## 🗄️ Base de données (PostgreSQL)

| Table | Rôle |
|---|---|
| `users` | Comptes (mot de passe haché bcrypt) |
| `subjects` | Matières (nom unique par utilisateur, couleur, icône) |
| `folders` | Dossiers/sous-dossiers (auto-référence `parent_id`, par matière) |
| `courses` | Cours : titre, description, contenu, date, échéance, type (`cours`, `tp`, `projet`, `exercice`, `revision`, `fiche`), favori, archivé, révisé |
| `tags` / `course_tags` | Tags personnalisés (n-n) |
| `attachments` | Pièces jointes (PDF, DOCX, images… — 25 Mo max, types vérifiés) |
| `revision_events` | Sessions du calendrier de révision |

Index GIN full-text **français** sur titre + description + contenu pour la recherche globale.

## 🔌 API (extraits)

```
POST /api/auth/register · POST /api/auth/login · GET /api/auth/me
GET/POST/PUT/DELETE /api/subjects[/:id]
GET  /api/courses?search=&subject=&type=&tag=&favorite=&archived=&from=&to=&sort=
POST/PUT/PATCH/DELETE /api/courses[/:id]      # PATCH : bascules + drag & drop
GET/POST/PUT/DELETE /api/folders[/:id]
POST /api/files/courses/:courseId · GET/DELETE /api/files/:id
GET  /api/dashboard                            # totaux, par matière, récents, échéances…
GET/POST/PATCH/DELETE /api/revisions[/:id]     # calendrier de révision
```

## ✨ Fonctionnalités

- **Matières** : CRUD complet, couleur et icône personnalisables, compteurs de cours/révisés.
- **Cours** : titre, description, contenu, date, échéance, type, tags, pièces jointes multiples.
- **Organisation** : classement par matière et chronologique, dossiers/sous-dossiers, favoris, archivage.
- **Drag & drop** : glissez une carte de cours vers une matière (sidebar) ou un dossier.
- **Recherche** : full-text + filtres matière / type / tag / dates / favoris / tri.
- **Tableau de bord** : totaux, anneaux de progression de révision par matière, derniers cours, prochaines échéances, activité hebdomadaire, répartition par type.
- **Révisions** : fiches dédiées, marquage « révisé », progression par matière, calendrier mensuel avec sessions planifiables.
- **Interface** : design type Notion/Trello, mode clair/sombre (mémorisé), responsive mobile → PC, navigation latérale.
- **Export PDF** : depuis le détail d'un cours (impression navigateur ciblée).
- **Sécurité** : JWT 7 jours, bcrypt, vérification des types MIME à l'upload, isolation stricte par utilisateur.

## 📌 Limites et pistes (bonus non inclus)

- Notifications de devoirs : les échéances sont visibles sur le tableau de bord, mais pas de push/e-mail.
- Synchronisation cloud et résumés par IA : non inclus (nécessitent des services externes/API payantes) ; l'architecture (API REST + JWT) permet de les ajouter facilement.
- L'export PDF repose sur l'impression du navigateur (léger et sans dépendance), pas sur une génération serveur.
