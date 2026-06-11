import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Circle, Plus, Trash2 } from "lucide-react";
import type { Course, RevisionEvent } from "../types";
import { api } from "../lib/api";
import { useApp } from "../lib/AppContext";
import { CourseCard, CourseDetail, CourseModal } from "../components/Course";
import {
  EmptyState, Eyebrow, Modal, ProgressRing, SubjectDot,
  btnGhost, btnPrimary, inputCls, labelCls,
} from "../components/ui";

function monthRange(year: number, month: number) {
  const first = new Date(Date.UTC(year, month, 1));
  const last = new Date(Date.UTC(year, month + 1, 0));
  return { from: first.toISOString().slice(0, 10), to: last.toISOString().slice(0, 10) };
}

export default function RevisionsPage() {
  const { subjects } = useApp();
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [events, setEvents] = useState<RevisionEvent[]>([]);
  const [fiches, setFiches] = useState<Course[]>([]);
  const [planning, setPlanning] = useState<string | null>(null); // date sélectionnée
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [detail, setDetail] = useState<Course | null>(null);

  const load = useCallback(async () => {
    const { from, to } = monthRange(year, month);
    const [e, f] = await Promise.all([
      api.get<RevisionEvent[]>(`/revisions?from=${from}&to=${to}`),
      api.get<Course[]>("/courses?type=fiche"),
    ]);
    setEvents(e);
    setFiches(f);
  }, [year, month]);

  useEffect(() => { load(); }, [load]);

  const onChanged = load;

  // Grille du calendrier (lundi en premier)
  const cells = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const out: (string | null)[] = Array(startOffset).fill(null);
    for (let d = 1; d <= daysInMonth; d++) {
      out.push(`${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
    }
    return out;
  }, [year, month]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, RevisionEvent[]> = {};
    for (const e of events) {
      const key = e.date.slice(0, 10);
      (map[key] ||= []).push(e);
    }
    return map;
  }, [events]);

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear((y) => y - 1); } else setMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear((y) => y + 1); } else setMonth((m) => m + 1);
  };

  const toggleDone = async (e: RevisionEvent) => {
    await api.patch(`/revisions/${e.id}`, { done: !e.done });
    await load();
  };
  const removeEvent = async (e: RevisionEvent) => {
    await api.del(`/revisions/${e.id}`);
    await load();
  };

  const monthLabel = new Date(year, month).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  const todayStr = today.toISOString().slice(0, 10);

  return (
    <div className="space-y-8">
      <header>
        <Eyebrow>Révisions</Eyebrow>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink dark:text-white">
          Préparer les examens
        </h1>
      </header>

      {/* Progression par matière */}
      <section className="rounded-xl border border-ink/10 bg-paper-card p-5 shadow-card dark:border-night-line dark:bg-night-card">
        <Eyebrow>Progression par matière</Eyebrow>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {subjects.map((s) => (
            <div key={s.id} className="flex items-center gap-2.5">
              <ProgressRing value={s.revised_count} total={s.course_count} color={s.color} size={44} />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink dark:text-white">{s.name}</p>
                <p className="font-mono text-[11px] text-ink-faint">{s.revised_count}/{s.course_count}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-5">
        {/* Calendrier */}
        <section className="rounded-xl border border-ink/10 bg-paper-card p-5 shadow-card dark:border-night-line dark:bg-night-card xl:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <Eyebrow>Calendrier de révision</Eyebrow>
            <div className="flex items-center gap-2">
              <button onClick={prevMonth} className="rounded-lg p-1.5 text-ink-soft hover:bg-ink/5 dark:text-ink-faint dark:hover:bg-white/5" aria-label="Mois précédent">
                <ChevronLeft size={16} />
              </button>
              <span className="min-w-[140px] text-center font-display text-sm font-semibold capitalize text-ink dark:text-white">
                {monthLabel}
              </span>
              <button onClick={nextMonth} className="rounded-lg p-1.5 text-ink-soft hover:bg-ink/5 dark:text-ink-faint dark:hover:bg-white/5" aria-label="Mois suivant">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center font-mono text-[10px] uppercase text-ink-faint">
            {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((d) => <div key={d} className="py-1">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((date, i) =>
              date === null ? <div key={`x${i}`} /> : (
                <button key={date} onClick={() => setPlanning(date)}
                  className={`min-h-[64px] rounded-lg border p-1 text-left align-top transition hover:border-accent ${
                    date === todayStr
                      ? "border-accent bg-accent-soft/60 dark:bg-accent/10"
                      : "border-ink/5 dark:border-night-line"
                  }`}>
                  <span className="font-mono text-[11px] text-ink-soft dark:text-ink-faint">{Number(date.slice(8))}</span>
                  <div className="mt-0.5 space-y-0.5">
                    {(eventsByDate[date] || []).slice(0, 2).map((e) => (
                      <div key={e.id}
                        className={`truncate rounded px-1 text-[10px] font-medium ${e.done ? "line-through opacity-50" : ""}`}
                        style={{ backgroundColor: `${e.subject_color || "#2D5BFF"}22`, color: e.subject_color || "#2D5BFF" }}>
                        {e.title}
                      </div>
                    ))}
                    {(eventsByDate[date]?.length || 0) > 2 && (
                      <p className="font-mono text-[9px] text-ink-faint">+{eventsByDate[date].length - 2}</p>
                    )}
                  </div>
                </button>
              )
            )}
          </div>
          <p className="mt-3 text-xs text-ink-faint">Cliquez sur un jour pour planifier une session de révision.</p>
        </section>

        {/* Sessions du mois */}
        <section className="rounded-xl border border-ink/10 bg-paper-card p-5 shadow-card dark:border-night-line dark:bg-night-card xl:col-span-2">
          <Eyebrow>Sessions ce mois-ci</Eyebrow>
          {events.length === 0 ? (
            <p className="mt-3 text-sm text-ink-soft dark:text-ink-faint">
              Aucune session planifiée. Cliquez sur une date du calendrier.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {events.map((e) => (
                <li key={e.id} className="flex items-center gap-2 rounded-lg border border-ink/5 px-3 py-2 dark:border-night-line">
                  <button onClick={() => toggleDone(e)} className={e.done ? "text-emerald-600" : "text-ink-faint hover:text-emerald-600"}
                    title={e.done ? "Marquer à faire" : "Marquer fait"}>
                    {e.done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                  </button>
                  <SubjectDot color={e.subject_color || "#8B94A7"} />
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-medium text-ink dark:text-white ${e.done ? "line-through opacity-60" : ""}`}>
                      {e.title}
                    </p>
                    <p className="font-mono text-[11px] text-ink-faint">
                      {new Date(e.date).toLocaleDateString("fr-FR", { weekday: "short", day: "2-digit", month: "short" })}
                      {e.course_title ? ` · ${e.course_title}` : ""}
                    </p>
                  </div>
                  <button onClick={() => removeEvent(e)} className="p-1 text-ink-faint hover:text-rose-600" title="Supprimer">
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Fiches de révision */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <Eyebrow>Fiches de révision</Eyebrow>
            <p className="text-sm text-ink-soft dark:text-ink-faint">Vos fiches synthétiques, classées par matière.</p>
          </div>
          <button onClick={() => setCreating(true)} className={btnPrimary}>
            <Plus size={16} /> Nouvelle fiche
          </button>
        </div>
        {fiches.length === 0 ? (
          <EmptyState title="Aucune fiche de révision"
            hint="Créez une fiche pour condenser l'essentiel d'un chapitre avant un contrôle." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {fiches.map((c) => (
              <CourseCard key={c.id} course={c} onChanged={onChanged} onEdit={setEditing} onOpen={setDetail} />
            ))}
          </div>
        )}
      </section>

      {planning && (
        <PlanSessionModal date={planning} onClose={() => setPlanning(null)} onSaved={load} />
      )}
      {(creating || editing) && (
        <CourseModalWrapper editing={editing} onClose={() => { setCreating(false); setEditing(null); }} onSaved={onChanged} />
      )}
      {detail && (
        <CourseDetail course={detail} onClose={() => setDetail(null)} onChanged={onChanged} onEdit={setEditing} />
      )}
    </div>
  );
}

/* Modale "nouvelle fiche" : pré-remplit le type fiche */
function CourseModalWrapper({
  editing, onClose, onSaved,
}: { editing: Course | null; onClose: () => void; onSaved: () => void }) {
  return (
    <CourseModal course={editing} defaultType="fiche" onClose={onClose} onSaved={onSaved} />
  );
}

/* Planifier une session de révision */
function PlanSessionModal({
  date, onClose, onSaved,
}: { date: string; onClose: () => void; onSaved: () => void }) {
  const { subjects } = useApp();
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState<number | "">("");
  const [courseId, setCourseId] = useState<number | "">("");
  const [courses, setCourses] = useState<Course[]>([]);

  useEffect(() => {
    if (!subjectId) return setCourses([]);
    api.get<Course[]>(`/courses?subject=${subjectId}`).then(setCourses);
  }, [subjectId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post("/revisions", {
      title: title || (courseId ? `Réviser : ${courses.find((c) => c.id === courseId)?.title}` : "Session de révision"),
      date,
      subject_id: subjectId || null,
      course_id: courseId || null,
    });
    onSaved();
    onClose();
  };

  return (
    <Modal title={`Planifier — ${new Date(date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls} htmlFor="r-title">Intitulé</label>
          <input id="r-title" className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex : Réviser les ACL Cisco" autoFocus />
        </div>
        <div>
          <label className={labelCls} htmlFor="r-subject">Matière (optionnel)</label>
          <select id="r-subject" className={inputCls} value={subjectId}
            onChange={(e) => { setSubjectId(e.target.value ? Number(e.target.value) : ""); setCourseId(""); }}>
            <option value="">—</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        {subjectId && (
          <div>
            <label className={labelCls} htmlFor="r-course">Cours à réviser (optionnel)</label>
            <select id="r-course" className={inputCls} value={courseId}
              onChange={(e) => setCourseId(e.target.value ? Number(e.target.value) : "")}>
              <option value="">—</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={btnGhost}>Annuler</button>
          <button type="submit" className={btnPrimary}>Planifier</button>
        </div>
      </form>
    </Modal>
  );
}
