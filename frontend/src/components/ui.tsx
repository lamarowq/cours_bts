import {
  Book, Briefcase, Code, Database, Feather, Globe, Network,
  Scale, Shield, Sigma, Wrench, X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { CourseType } from "../types";
import { TYPE_LABELS } from "../types";

/* ----- Icônes de matière ----- */
const ICONS: Record<string, LucideIcon> = {
  book: Book, feather: Feather, globe: Globe, sigma: Sigma, scale: Scale,
  shield: Shield, network: Network, code: Code, database: Database,
  wrench: Wrench, briefcase: Briefcase,
};
export const SUBJECT_ICONS = Object.keys(ICONS);

export function SubjectIcon({ icon, size = 16, className }: { icon: string; size?: number; className?: string }) {
  const I = ICONS[icon] || Book;
  return <I size={size} className={className} />;
}

export function SubjectDot({ color, className = "" }: { color: string; className?: string }) {
  return (
    <span
      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${className}`}
      style={{ backgroundColor: color }}
    />
  );
}

/* ----- Badge de type ----- */
const TYPE_STYLES: Record<CourseType, string> = {
  cours: "bg-accent-soft text-accent-dark dark:bg-accent/20 dark:text-blue-300",
  tp: "bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
  projet: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  exercice: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  revision: "bg-signal-soft text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  fiche: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
};

export function TypeBadge({ type }: { type: CourseType }) {
  return (
    <span className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide ${TYPE_STYLES[type]}`}>
      {TYPE_LABELS[type]}
    </span>
  );
}

export function TagChip({ name, onClick }: { name: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-ink/10 bg-paper px-2 py-0.5 font-mono text-[11px] text-ink-soft hover:border-accent hover:text-accent dark:border-night-line dark:bg-night dark:text-ink-faint dark:hover:text-blue-300"
    >
      #{name}
    </button>
  );
}

/* ----- Anneau de progression (élément signature) ----- */
export function ProgressRing({
  value, total, color, size = 52,
}: { value: number; total: number; color: string; size?: number }) {
  const pct = total > 0 ? value / total : 0;
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={5}
        className="stroke-ink/10 dark:stroke-night-line" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={5}
        stroke={color} strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
        style={{ transition: "stroke-dashoffset .6s ease" }} />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle"
        className="rotate-90 fill-ink font-mono text-[11px] font-semibold dark:fill-white"
        style={{ transformOrigin: "center" }}>
        {Math.round(pct * 100)}%
      </text>
    </svg>
  );
}

/* ----- Eyebrow mono ----- */
export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
      {children}
    </p>
  );
}

/* ----- État vide ----- */
export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-ink/15 py-14 text-center dark:border-night-line">
      <p className="font-display text-lg font-semibold text-ink dark:text-white">{title}</p>
      {hint && <p className="max-w-sm text-sm text-ink-soft dark:text-ink-faint">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/* ----- Modale ----- */
export function Modal({
  title, onClose, children, wide,
}: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 backdrop-blur-sm dark:bg-black/60 sm:items-center"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`my-8 w-full ${wide ? "max-w-2xl" : "max-w-md"} rounded-2xl bg-paper-card p-6 shadow-card dark:bg-night-card`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-ink dark:text-white">{title}</h2>
          <button onClick={onClose} aria-label="Fermer"
            className="rounded-lg p-1.5 text-ink-soft hover:bg-paper dark:text-ink-faint dark:hover:bg-night">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ----- Boutons & champs ----- */
export const btnPrimary =
  "inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50";
export const btnGhost =
  "inline-flex items-center gap-2 rounded-lg border border-ink/10 px-3 py-2 text-sm font-medium text-ink-soft hover:border-accent hover:text-accent dark:border-night-line dark:text-ink-faint dark:hover:text-blue-300";
export const inputCls =
  "w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 dark:border-night-line dark:bg-night dark:text-white";
export const labelCls = "mb-1 block text-xs font-semibold text-ink-soft dark:text-ink-faint";

export function formatDate(d: string | null | undefined) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("fr-FR", {
    day: "2-digit", month: "short", year: "numeric",
  });
}
