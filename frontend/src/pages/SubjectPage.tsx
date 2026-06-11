import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import {
  ChevronRight, Folder as FolderIcon, FolderOpen, FolderPlus,
  Pencil, Plus, Trash2,
} from "lucide-react";
import type { Course, Folder } from "../types";
import { api } from "../lib/api";
import { useApp } from "../lib/AppContext";
import { CourseCard, CourseDetail, CourseModal } from "../components/Course";
import SubjectModal from "../components/SubjectModal";
import {
  EmptyState, Eyebrow, ProgressRing, SubjectIcon, btnGhost, btnPrimary, inputCls,
} from "../components/ui";

export default function SubjectPage() {
  const { id } = useParams();
  const subjectId = Number(id);
  const { subjects, refreshSubjects } = useApp();
  const subject = subjects.find((s) => s.id === subjectId);

  const [folders, setFolders] = useState<Folder[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [currentFolder, setCurrentFolder] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<number | "root" | null>(null);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [detail, setDetail] = useState<Course | null>(null);
  const [editSubject, setEditSubject] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [addingFolder, setAddingFolder] = useState(false);

  const load = useCallback(async () => {
    if (!subjectId) return;
    const [f, c] = await Promise.all([
      api.get<Folder[]>(`/folders?subject=${subjectId}`),
      api.get<Course[]>(`/courses?subject=${subjectId}`),
    ]);
    setFolders(f);
    setCourses(c);
  }, [subjectId]);

  useEffect(() => {
    setCurrentFolder(null);
    load();
  }, [load]);

  useEffect(() => {
    window.addEventListener("studyhub:courses-changed", load);
    return () => window.removeEventListener("studyhub:courses-changed", load);
  }, [load]);

  const onChanged = async () => Promise.all([load(), refreshSubjects()]);

  const subFolders = useMemo(
    () => folders.filter((f) => f.parent_id === currentFolder),
    [folders, currentFolder]
  );
  const visibleCourses = useMemo(
    () => courses.filter((c) => c.folder_id === currentFolder),
    [courses, currentFolder]
  );

  // Fil d'Ariane
  const breadcrumb = useMemo(() => {
    const trail: Folder[] = [];
    let cur = folders.find((f) => f.id === currentFolder);
    while (cur) {
      trail.unshift(cur);
      cur = folders.find((f) => f.id === cur!.parent_id);
    }
    return trail;
  }, [folders, currentFolder]);

  const createFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await api.post("/folders", { name: newFolderName, subject_id: subjectId, parent_id: currentFolder });
    setNewFolderName("");
    setAddingFolder(false);
    await load();
  };

  const renameFolder = async (f: Folder) => {
    const name = prompt("Nouveau nom du dossier :", f.name);
    if (!name?.trim()) return;
    await api.put(`/folders/${f.id}`, { name });
    await load();
  };

  const deleteFolder = async (f: Folder) => {
    if (!confirm(`Supprimer le dossier « ${f.name} » et tout son contenu ?`)) return;
    await api.del(`/folders/${f.id}`);
    await onChanged();
  };

  // Drag & drop d'un cours vers un dossier (ou la racine)
  const dropOn = async (e: React.DragEvent, folderId: number | null) => {
    e.preventDefault();
    setDropTarget(null);
    const courseId = e.dataTransfer.getData("course-id");
    if (!courseId) return;
    await api.patch(`/courses/${courseId}`, { folder_id: folderId, subject_id: subjectId });
    await onChanged();
  };

  if (!subject) return <p className="p-8 text-sm text-ink-faint">Matière introuvable.</p>;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl" style={{ backgroundColor: `${subject.color}22`, color: subject.color }}>
            <SubjectIcon icon={subject.icon} size={22} />
          </span>
          <div>
            <Eyebrow>Matière</Eyebrow>
            <h1 className="font-display text-2xl font-bold text-ink dark:text-white">{subject.name}</h1>
          </div>
          <ProgressRing value={subject.revised_count} total={subject.course_count} color={subject.color} size={46} />
        </div>
        <div className="flex gap-2">
          <button onClick={() => setEditSubject(true)} className={btnGhost}>
            <Pencil size={14} /> Matière
          </button>
          <button onClick={() => setCreating(true)} className={btnPrimary}>
            <Plus size={16} /> Nouveau cours
          </button>
        </div>
      </header>

      {/* Fil d'Ariane */}
      <nav className="flex flex-wrap items-center gap-1 text-sm">
        <button
          onClick={() => setCurrentFolder(null)}
          onDragOver={(e) => { e.preventDefault(); setDropTarget("root"); }}
          onDragLeave={() => setDropTarget(null)}
          onDrop={(e) => dropOn(e, null)}
          className={`rounded px-1.5 py-0.5 font-medium ${
            currentFolder === null ? "text-ink dark:text-white" : "text-ink-soft hover:text-accent dark:text-ink-faint"
          } ${dropTarget === "root" ? "outline-dashed outline-2 outline-accent" : ""}`}
        >
          {subject.name}
        </button>
        {breadcrumb.map((f) => (
          <span key={f.id} className="flex items-center gap-1">
            <ChevronRight size={13} className="text-ink-faint" />
            <button onClick={() => setCurrentFolder(f.id)}
              className={`rounded px-1.5 py-0.5 font-medium ${
                currentFolder === f.id ? "text-ink dark:text-white" : "text-ink-soft hover:text-accent dark:text-ink-faint"
              }`}>
              {f.name}
            </button>
          </span>
        ))}
      </nav>

      {/* Dossiers */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <Eyebrow>Dossiers</Eyebrow>
          <button onClick={() => setAddingFolder(true)} className="flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
            <FolderPlus size={13} /> Nouveau dossier
          </button>
        </div>
        {addingFolder && (
          <form onSubmit={createFolder} className="flex gap-2">
            <input className={inputCls} autoFocus placeholder="Nom du dossier (ex : Chapitre 1)"
              value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} />
            <button type="submit" className={btnPrimary}>Créer</button>
            <button type="button" className={btnGhost} onClick={() => setAddingFolder(false)}>Annuler</button>
          </form>
        )}
        {subFolders.length === 0 && !addingFolder ? (
          <p className="text-sm text-ink-faint">Aucun sous-dossier ici. Glissez un cours sur un dossier pour le déplacer.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {subFolders.map((f) => {
              const count = courses.filter((c) => c.folder_id === f.id).length;
              return (
                <div key={f.id}
                  onDragOver={(e) => { e.preventDefault(); setDropTarget(f.id); }}
                  onDragLeave={() => setDropTarget(null)}
                  onDrop={(e) => dropOn(e, f.id)}
                  className={`group flex items-center gap-2 rounded-xl border bg-paper-card p-3 dark:bg-night-card ${
                    dropTarget === f.id ? "border-accent border-dashed" : "border-ink/10 dark:border-night-line"
                  }`}>
                  <button onClick={() => setCurrentFolder(f.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                    {dropTarget === f.id
                      ? <FolderOpen size={18} style={{ color: subject.color }} />
                      : <FolderIcon size={18} style={{ color: subject.color }} />}
                    <span className="truncate text-sm font-medium text-ink dark:text-white">{f.name}</span>
                    <span className="font-mono text-[11px] text-ink-faint">{count}</span>
                  </button>
                  <div className="flex shrink-0 gap-0.5 opacity-0 transition group-hover:opacity-100">
                    <button onClick={() => renameFolder(f)} className="rounded p-1 text-ink-faint hover:text-accent" title="Renommer">
                      <Pencil size={13} />
                    </button>
                    <button onClick={() => deleteFolder(f)} className="rounded p-1 text-ink-faint hover:text-rose-600" title="Supprimer">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Cours du dossier courant */}
      <section className="space-y-2">
        <Eyebrow>Cours {breadcrumb.length > 0 ? `— ${breadcrumb[breadcrumb.length - 1].name}` : ""}</Eyebrow>
        {visibleCourses.length === 0 ? (
          <EmptyState title="Aucun cours ici"
            hint="Créez un cours ou glissez-en un depuis un autre dossier."
            action={<button onClick={() => setCreating(true)} className={btnPrimary}><Plus size={16} /> Nouveau cours</button>} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visibleCourses.map((c) => (
              <CourseCard key={c.id} course={c} onChanged={onChanged} onEdit={setEditing} onOpen={setDetail} />
            ))}
          </div>
        )}
      </section>

      {(creating || editing) && (
        <CourseModal
          course={editing}
          defaultSubjectId={subjectId}
          defaultFolderId={currentFolder}
          onClose={() => { setCreating(false); setEditing(null); }}
          onSaved={onChanged}
        />
      )}
      {detail && (
        <CourseDetail course={detail} onClose={() => setDetail(null)} onChanged={onChanged} onEdit={setEditing} />
      )}
      {editSubject && <SubjectModal subject={subject} onClose={() => setEditSubject(false)} />}
    </div>
  );
}
