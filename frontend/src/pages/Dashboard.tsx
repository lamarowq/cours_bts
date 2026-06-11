import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarClock, Clock3 } from "lucide-react";
import type { DashboardData } from "../types";
import { TYPE_LABELS } from "../types";
import { api } from "../lib/api";
import { useApp } from "../lib/AppContext";
import { Eyebrow, ProgressRing, SubjectDot, SubjectIcon, TypeBadge, formatDate } from "../components/ui";

export default function Dashboard() {
  const { user } = useApp();
  const [data, setData] = useState<DashboardData | null>(null);

  const load = () => api.get<DashboardData>("/dashboard").then(setData);
  useEffect(() => {
    load();
    window.addEventListener("studyhub:courses-changed", load);
    return () => window.removeEventListener("studyhub:courses-changed", load);
  }, []);

  if (!data) return <p className="p-8 text-sm text-ink-faint">Chargement…</p>;

  const maxWeekly = Math.max(1, ...data.weekly.map((w) => w.count));
  const revisedPct = data.totals.total > 0
    ? Math.round((data.totals.revised / data.totals.total) * 100) : 0;

  return (
    <div className="space-y-8">
      <header>
        <Eyebrow>Tableau de bord</Eyebrow>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink dark:text-white">
          Bonjour {user?.name} 👋
        </h1>
      </header>

      {/* Chiffres clés */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Cours actifs", value: data.totals.total },
          { label: "Favoris", value: data.totals.favorites },
          { label: "Révisés", value: `${data.totals.revised} (${revisedPct}%)` },
          { label: "Archivés", value: data.totals.archived },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-ink/10 bg-paper-card p-4 shadow-card dark:border-night-line dark:bg-night-card">
            <p className="font-mono text-[11px] uppercase tracking-wide text-ink-faint">{s.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-ink dark:text-white">{s.value}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Progression par matière — élément signature */}
        <section className="rounded-xl border border-ink/10 bg-paper-card p-5 shadow-card dark:border-night-line dark:bg-night-card xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <Eyebrow>Progression des révisions par matière</Eyebrow>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {data.by_subject.map((s) => (
              <Link key={s.id} to={`/matiere/${s.id}`}
                className="flex items-center gap-3 rounded-lg border border-ink/5 p-3 transition hover:border-accent/40 dark:border-night-line">
                <ProgressRing value={s.revised} total={s.count} color={s.color} />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-ink dark:text-white">
                    <SubjectIcon icon={s.icon} size={13} className="shrink-0" />
                    <span className="truncate">{s.name}</span>
                  </p>
                  <p className="font-mono text-[11px] text-ink-faint">
                    {s.revised}/{s.count} cours révisés
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Prochaines échéances */}
        <section className="rounded-xl border border-ink/10 bg-paper-card p-5 shadow-card dark:border-night-line dark:bg-night-card">
          <div className="mb-3 flex items-center gap-2">
            <CalendarClock size={15} className="text-signal" />
            <Eyebrow>Prochaines échéances</Eyebrow>
          </div>
          {data.upcoming.length === 0 ? (
            <p className="text-sm text-ink-soft dark:text-ink-faint">
              Aucun devoir à venir. Ajoutez une échéance à un cours pour la voir ici.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {data.upcoming.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <SubjectDot color={c.subject_color} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink dark:text-white">{c.title}</p>
                      <p className="font-mono text-[11px] text-ink-faint">{TYPE_LABELS[c.type]} · {c.subject_name}</p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded bg-signal-soft px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                    {formatDate(c.due_date)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Derniers cours ajoutés */}
        <section className="rounded-xl border border-ink/10 bg-paper-card p-5 shadow-card dark:border-night-line dark:bg-night-card xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock3 size={15} className="text-accent" />
              <Eyebrow>Derniers cours ajoutés</Eyebrow>
            </div>
            <Link to="/cours" className="flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
              Tout voir <ArrowRight size={12} />
            </Link>
          </div>
          {data.recent.length === 0 ? (
            <p className="text-sm text-ink-soft dark:text-ink-faint">Aucun cours pour l'instant — créez le premier !</p>
          ) : (
            <ul className="divide-y divide-ink/5 dark:divide-night-line">
              {data.recent.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <SubjectDot color={c.subject_color} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink dark:text-white">{c.title}</p>
                      <p className="font-mono text-[11px] text-ink-faint">{c.subject_name}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <TypeBadge type={c.type} />
                    <span className="font-mono text-[11px] text-ink-faint">{formatDate(c.date)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Activité hebdomadaire */}
        <section className="rounded-xl border border-ink/10 bg-paper-card p-5 shadow-card dark:border-night-line dark:bg-night-card">
          <Eyebrow>Cours ajoutés (8 dernières semaines)</Eyebrow>
          <div className="mt-4 flex h-32 items-end gap-1.5">
            {data.weekly.length === 0 && (
              <p className="text-sm text-ink-soft dark:text-ink-faint">Pas encore d'activité.</p>
            )}
            {data.weekly.map((w) => (
              <div key={w.week} className="flex flex-1 flex-col items-center gap-1" title={`${w.count} cours`}>
                <div className="w-full rounded-t bg-accent/80"
                  style={{ height: `${(w.count / maxWeekly) * 100}%`, minHeight: 4 }} />
                <span className="font-mono text-[9px] text-ink-faint">
                  {new Date(w.week).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-5 space-y-1.5">
            {data.by_type.map((t) => (
              <div key={t.type} className="flex items-center justify-between text-sm">
                <TypeBadge type={t.type} />
                <span className="font-mono text-xs text-ink-soft dark:text-ink-faint">{t.count}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
