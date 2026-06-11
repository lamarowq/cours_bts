import { NavLink, useNavigate } from "react-router-dom";
import {
  Archive, CalendarDays, GraduationCap, LayoutDashboard,
  Library, LogOut, Moon, Plus, Star, Sun, X,
} from "lucide-react";
import { useApp } from "../lib/AppContext";
import { api } from "../lib/api";
import { SubjectIcon } from "./ui";
import { useState } from "react";

const navCls = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? "bg-accent-soft text-accent-dark dark:bg-accent/20 dark:text-blue-300"
      : "text-ink-soft hover:bg-ink/5 dark:text-ink-faint dark:hover:bg-white/5"
  }`;

export default function Sidebar({
  open, onClose, onNewSubject,
}: { open: boolean; onClose: () => void; onNewSubject: () => void }) {
  const { user, subjects, logout, dark, toggleDark, refreshSubjects } = useApp();
  const navigate = useNavigate();
  const [dropTarget, setDropTarget] = useState<number | null>(null);

  // Drag & drop : déposer un cours sur une matière pour le déplacer
  const handleDrop = async (e: React.DragEvent, subjectId: number) => {
    e.preventDefault();
    setDropTarget(null);
    const courseId = e.dataTransfer.getData("course-id");
    if (!courseId) return;
    await api.patch(`/courses/${courseId}`, { subject_id: subjectId, folder_id: null });
    await refreshSubjects();
    window.dispatchEvent(new CustomEvent("studyhub:courses-changed"));
  };

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-30 bg-ink/40 lg:hidden" onClick={onClose} />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-ink/10 bg-paper-card transition-transform dark:border-night-line dark:bg-night-card lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-4 pb-2 pt-5">
          <button
            onClick={() => { navigate("/"); onClose(); }}
            className="flex items-center gap-2 text-left"
          >
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-white">
              <GraduationCap size={18} />
            </span>
            <span>
              <span className="block font-display text-base font-bold leading-tight text-ink dark:text-white">
                StudyHub
              </span>
              <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-ink-faint">
                BTS SIO
              </span>
            </span>
          </button>
          <button onClick={onClose} className="rounded-lg p-1.5 text-ink-soft lg:hidden" aria-label="Fermer le menu">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
          <NavLink to="/" end className={navCls} onClick={onClose}>
            <LayoutDashboard size={16} /> Tableau de bord
          </NavLink>
          <NavLink to="/cours" className={navCls} onClick={onClose}>
            <Library size={16} /> Tous les cours
          </NavLink>
          <NavLink to="/favoris" className={navCls} onClick={onClose}>
            <Star size={16} /> Favoris
          </NavLink>
          <NavLink to="/revisions" className={navCls} onClick={onClose}>
            <CalendarDays size={16} /> Révisions
          </NavLink>
          <NavLink to="/archives" className={navCls} onClick={onClose}>
            <Archive size={16} /> Archives
          </NavLink>

          <div className="flex items-center justify-between px-3 pb-1 pt-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
              Matières
            </p>
            <button
              onClick={onNewSubject}
              className="rounded p-1 text-ink-faint hover:bg-ink/5 hover:text-accent dark:hover:bg-white/5"
              title="Ajouter une matière"
            >
              <Plus size={14} />
            </button>
          </div>

          {subjects.map((s) => (
            <NavLink
              key={s.id}
              to={`/matiere/${s.id}`}
              className={navCls}
              onClick={onClose}
              onDragOver={(e) => { e.preventDefault(); setDropTarget(s.id); }}
              onDragLeave={() => setDropTarget(null)}
              onDrop={(e) => handleDrop(e, s.id)}
              style={dropTarget === s.id ? { outline: `2px dashed ${s.color}`, outlineOffset: -2 } : undefined}
            >
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded" style={{ backgroundColor: `${s.color}22`, color: s.color }}>
                <SubjectIcon icon={s.icon} size={12} />
              </span>
              <span className="flex-1 truncate">{s.name}</span>
              <span className="font-mono text-[11px] text-ink-faint">{s.course_count}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-ink/10 p-3 dark:border-night-line">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink dark:text-white">{user?.name}</p>
              <p className="truncate text-xs text-ink-faint">{user?.email}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              <button
                onClick={toggleDark}
                className="rounded-lg p-2 text-ink-soft hover:bg-ink/5 dark:text-ink-faint dark:hover:bg-white/5"
                title={dark ? "Mode clair" : "Mode sombre"}
              >
                {dark ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <button
                onClick={logout}
                className="rounded-lg p-2 text-ink-soft hover:bg-rose-50 hover:text-rose-600 dark:text-ink-faint dark:hover:bg-rose-500/10"
                title="Se déconnecter"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
