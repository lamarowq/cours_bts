import { useCallback, useEffect, useState } from "react";
import { Plus, Search, SlidersHorizontal, X } from "lucide-react";
import type { Course, CourseType } from "../types";
import { TYPE_LABELS } from "../types";
import { api } from "../lib/api";
import { useApp } from "../lib/AppContext";
import { CourseCard, CourseDetail, CourseModal } from "../components/Course";
import { EmptyState, Eyebrow, btnPrimary, inputCls } from "../components/ui";

export default function CoursesPage({
  favoritesOnly = false, archivedOnly = false,
}: { favoritesOnly?: boolean; archivedOnly?: boolean }) {
  const { subjects, tags, refreshSubjects } = useApp();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("");
  const [type, setType] = useState("");
  const [tag, setTag] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState("newest");
  const [showFilters, setShowFilters] = useState(false);

  const [editing, setEditing] = useState<Course | null>(null);
  const [creating, setCreating] = useState(false);
  const [detail, setDetail] = useState<Course | null>(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (subject) params.set("subject", subject);
    if (type) params.set("type", type);
    if (tag) params.set("tag", tag);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (sort) params.set("sort", sort);
    if (favoritesOnly) params.set("favorite", "true");
    if (archivedOnly) params.set("archived", "true");
    const list = await api.get<Course[]>(`/courses?${params}`);
    setCourses(list);
    setLoading(false);
  }, [search, subject, type, tag, from, to, sort, favoritesOnly, archivedOnly]);

  useEffect(() => {
    const t = setTimeout(load, search ? 250 : 0); // debounce de la recherche
    return () => clearTimeout(t);
  }, [load, search]);

  useEffect(() => {
    window.addEventListener("studyhub:courses-changed", load);
    return () => window.removeEventListener("studyhub:courses-changed", load);
  }, [load]);

  const onChanged = async () => {
    await Promise.all([load(), refreshSubjects()]);
  };

  const activeFilters = [subject, type, tag, from, to].filter(Boolean).length;
  const title = archivedOnly ? "Archives" : favoritesOnly ? "Favoris" : "Tous les cours";

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Eyebrow>{archivedOnly ? "Anciens cours" : "Bibliothèque"}</Eyebrow>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink dark:text-white">{title}</h1>
        </div>
        {!archivedOnly && (
          <button onClick={() => setCreating(true)} className={btnPrimary}>
            <Plus size={16} /> Nouveau cours
          </button>
        )}
      </header>

      {/* Recherche + filtres */}
      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
            <input
              className={`${inputCls} pl-9`}
              placeholder="Rechercher un titre, une description, du contenu…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button onClick={() => setShowFilters((v) => !v)}
            className={`relative inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium ${
              showFilters || activeFilters > 0
                ? "border-accent text-accent"
                : "border-ink/10 text-ink-soft dark:border-night-line dark:text-ink-faint"
            }`}>
            <SlidersHorizontal size={15} />
            <span className="hidden sm:inline">Filtres</span>
            {activeFilters > 0 && (
              <span className="grid h-4 w-4 place-items-center rounded-full bg-accent font-mono text-[10px] text-white">
                {activeFilters}
              </span>
            )}
          </button>
        </div>

        {showFilters && (
          <div className="grid gap-3 rounded-xl border border-ink/10 bg-paper-card p-4 dark:border-night-line dark:bg-night-card sm:grid-cols-2 lg:grid-cols-6">
            <select className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="">Toutes les matières</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select className={inputCls} value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">Tous les types</option>
              {Object.entries(TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <select className={inputCls} value={tag} onChange={(e) => setTag(e.target.value)}>
              <option value="">Tous les tags</option>
              {tags.map((t) => <option key={t.id} value={t.name}>#{t.name}</option>)}
            </select>
            <input type="date" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} title="À partir du" />
            <input type="date" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} title="Jusqu'au" />
            <div className="flex gap-2">
              <select className={inputCls} value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="newest">Plus récents</option>
                <option value="oldest">Plus anciens</option>
                <option value="title">Titre A→Z</option>
              </select>
              {activeFilters > 0 && (
                <button onClick={() => { setSubject(""); setType(""); setTag(""); setFrom(""); setTo(""); }}
                  className="shrink-0 rounded-lg border border-ink/10 px-2 text-ink-soft hover:text-rose-600 dark:border-night-line"
                  title="Réinitialiser les filtres">
                  <X size={15} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Grille de cours */}
      {loading ? (
        <p className="text-sm text-ink-faint">Chargement…</p>
      ) : courses.length === 0 ? (
        <EmptyState
          title={search || activeFilters ? "Aucun résultat" : archivedOnly ? "Aucune archive" : "Aucun cours"}
          hint={
            search || activeFilters
              ? "Essayez d'élargir votre recherche ou de retirer un filtre."
              : archivedOnly
              ? "Les cours archivés apparaîtront ici."
              : "Créez votre premier cours pour commencer à organiser votre année."
          }
          action={!archivedOnly && !search && !activeFilters ? (
            <button onClick={() => setCreating(true)} className={btnPrimary}>
              <Plus size={16} /> Créer un cours
            </button>
          ) : undefined}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((c) => (
            <CourseCard key={c.id} course={c} onChanged={onChanged} onEdit={setEditing} onOpen={setDetail} />
          ))}
        </div>
      )}

      {(creating || editing) && (
        <CourseModal
          course={editing}
          onClose={() => { setCreating(false); setEditing(null); }}
          onSaved={onChanged}
        />
      )}
      {detail && (
        <CourseDetail course={detail} onClose={() => setDetail(null)} onChanged={onChanged} onEdit={setEditing} />
      )}
    </div>
  );
}
