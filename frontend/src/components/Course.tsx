import { useEffect, useRef, useState } from "react";
import {
  Archive, ArchiveRestore, CheckCircle2, Circle, FileText, Image as ImageIcon,
  Paperclip, Pencil, Printer, Star, Trash2, Upload, X,
} from "lucide-react";
import type { Attachment, Course, CourseType, Folder } from "../types";
import { TYPE_LABELS } from "../types";
import { api, openAttachment } from "../lib/api";
import { useApp } from "../lib/AppContext";
import {
  Modal, SubjectDot, TagChip, TypeBadge, btnGhost, btnPrimary,
  formatDate, inputCls, labelCls,
} from "./ui";

/* =================== Carte de cours =================== */
export function CourseCard({
  course, onChanged, onEdit, onOpen,
}: {
  course: Course;
  onChanged: () => void;
  onEdit: (c: Course) => void;
  onOpen: (c: Course) => void;
}) {
  const toggle = async (field: "favorite" | "archived" | "revised") => {
    await api.patch(`/courses/${course.id}`, { [field]: !course[field] });
    onChanged();
  };

  return (
    <article
      draggable
      onDragStart={(e) => e.dataTransfer.setData("course-id", String(course.id))}
      className="group flex cursor-pointer flex-col gap-2 rounded-xl border border-ink/10 bg-paper-card p-4 shadow-card transition hover:-translate-y-0.5 hover:border-accent/40 dark:border-night-line dark:bg-night-card"
      onClick={() => onOpen(course)}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-ink-soft dark:text-ink-faint">
          <SubjectDot color={course.subject_color} />
          <span className="truncate">{course.subject_name}</span>
        </div>
        <TypeBadge type={course.type} />
      </div>

      <h3 className="font-display text-[15px] font-semibold leading-snug text-ink dark:text-white">
        {course.title}
      </h3>
      {course.description && (
        <p className="line-clamp-2 text-sm text-ink-soft dark:text-ink-faint">{course.description}</p>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        {course.tags.map((t) => <TagChip key={t.id} name={t.name} />)}
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-ink/5 pt-2 dark:border-night-line">
        <div className="flex items-center gap-3 font-mono text-[11px] text-ink-faint">
          <span>{formatDate(course.date)}</span>
          {course.attachments.length > 0 && (
            <span className="flex items-center gap-1"><Paperclip size={11} />{course.attachments.length}</span>
          )}
          {course.due_date && (
            <span className="rounded bg-signal-soft px-1.5 py-0.5 font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
              À rendre {formatDate(course.due_date)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:transition sm:group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
          <button onClick={() => toggle("revised")} title={course.revised ? "Marquer non révisé" : "Marquer révisé"}
            className={`rounded p-1.5 ${course.revised ? "text-emerald-600" : "text-ink-faint hover:text-emerald-600"}`}>
            {course.revised ? <CheckCircle2 size={15} /> : <Circle size={15} />}
          </button>
          <button onClick={() => toggle("favorite")} title="Favori"
            className={`rounded p-1.5 ${course.favorite ? "text-signal" : "text-ink-faint hover:text-signal"}`}>
            <Star size={15} fill={course.favorite ? "currentColor" : "none"} />
          </button>
          <button onClick={() => onEdit(course)} title="Modifier"
            className="rounded p-1.5 text-ink-faint hover:text-accent">
            <Pencil size={15} />
          </button>
          <button onClick={() => toggle("archived")} title={course.archived ? "Désarchiver" : "Archiver"}
            className="rounded p-1.5 text-ink-faint hover:text-ink dark:hover:text-white">
            {course.archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
          </button>
        </div>
      </div>
    </article>
  );
}

/* =================== Modale création / édition =================== */
export function CourseModal({
  course, defaultSubjectId, defaultFolderId, defaultType, onClose, onSaved,
}: {
  course?: Course | null;
  defaultSubjectId?: number;
  defaultFolderId?: number | null;
  defaultType?: CourseType;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { subjects, refreshSubjects, refreshTags } = useApp();
  const [title, setTitle] = useState(course?.title || "");
  const [description, setDescription] = useState(course?.description || "");
  const [content, setContent] = useState(course?.content || "");
  const [subjectId, setSubjectId] = useState<number>(course?.subject_id || defaultSubjectId || subjects[0]?.id || 0);
  const [folderId, setFolderId] = useState<number | null>(course?.folder_id ?? defaultFolderId ?? null);
  const [type, setType] = useState<CourseType>(course?.type || defaultType || "cours");
  const [date, setDate] = useState(course?.date?.slice(0, 10) || new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(course?.due_date?.slice(0, 10) || "");
  const [tagInput, setTagInput] = useState(course?.tags.map((t) => t.name).join(", ") || "");
  const [folders, setFolders] = useState<Folder[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!subjectId) return;
    api.get<Folder[]>(`/folders?subject=${subjectId}`).then(setFolders);
  }, [subjectId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = {
        title, description, content,
        subject_id: subjectId,
        folder_id: folderId,
        type, date,
        due_date: dueDate || null,
        tags: tagInput.split(",").map((t) => t.trim()).filter(Boolean),
      };
      const saved = course
        ? await api.put<Course>(`/courses/${course.id}`, payload)
        : await api.post<Course>("/courses", payload);
      if (files.length > 0) await api.upload(`/files/courses/${saved.id}`, files);
      await Promise.all([refreshSubjects(), refreshTags()]);
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={course ? "Modifier le cours" : "Nouveau cours"} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}

        <div>
          <label className={labelCls} htmlFor="c-title">Titre *</label>
          <input id="c-title" className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex : Les jointures SQL" required autoFocus />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor="c-subject">Matière *</label>
            <select id="c-subject" className={inputCls} value={subjectId}
              onChange={(e) => { setSubjectId(Number(e.target.value)); setFolderId(null); }}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="c-type">Type</label>
            <select id="c-type" className={inputCls} value={type} onChange={(e) => setType(e.target.value as CourseType)}>
              {Object.entries(TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="c-date">Date du cours</label>
            <input id="c-date" type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label className={labelCls} htmlFor="c-due">Échéance (devoir / projet)</label>
            <input id="c-due" type="date" className={inputCls} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls} htmlFor="c-folder">Dossier</label>
            <select id="c-folder" className={inputCls} value={folderId ?? ""}
              onChange={(e) => setFolderId(e.target.value ? Number(e.target.value) : null)}>
              <option value="">— Racine de la matière —</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.parent_id ? "↳ " : ""}{f.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={labelCls} htmlFor="c-desc">Description</label>
          <input id="c-desc" className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)}
            placeholder="Résumé en une phrase" />
        </div>

        <div>
          <label className={labelCls} htmlFor="c-content">Contenu / notes</label>
          <textarea id="c-content" className={`${inputCls} min-h-[120px] font-mono text-[13px]`} value={content}
            onChange={(e) => setContent(e.target.value)} placeholder="Vos notes de cours…" />
        </div>

        <div>
          <label className={labelCls} htmlFor="c-tags">Tags (séparés par des virgules)</label>
          <input id="c-tags" className={inputCls} value={tagInput} onChange={(e) => setTagInput(e.target.value)}
            placeholder="sql, examen, chapitre-3" />
        </div>

        <div>
          <label className={labelCls}>Pièces jointes (PDF, DOCX, images — 25 Mo max)</label>
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-ink/20 px-3 py-2.5 text-sm text-ink-soft hover:border-accent dark:border-night-line dark:text-ink-faint">
            <Upload size={15} />
            {files.length > 0 ? `${files.length} fichier(s) sélectionné(s)` : "Choisir des fichiers"}
            <input type="file" multiple className="hidden"
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.gif,.webp,.txt,.zip,.xlsx,.pptx"
              onChange={(e) => setFiles(Array.from(e.target.files || []))} />
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={btnGhost}>Annuler</button>
          <button type="submit" disabled={saving} className={btnPrimary}>
            {saving ? "Enregistrement…" : course ? "Enregistrer" : "Créer le cours"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* =================== Vue détaillée d'un cours =================== */
export function CourseDetail({
  course, onClose, onChanged, onEdit,
}: { course: Course; onClose: () => void; onChanged: () => void; onEdit: (c: Course) => void }) {
  const printRef = useRef<HTMLDivElement>(null);

  const deleteCourse = async () => {
    if (!confirm("Supprimer définitivement ce cours ?")) return;
    await api.del(`/courses/${course.id}`);
    onChanged();
    onClose();
  };

  const deleteAttachment = async (a: Attachment) => {
    await api.del(`/files/${a.id}`);
    onChanged();
  };

  const exportPdf = () => window.print();

  return (
    <Modal title={course.title} onClose={onClose} wide>
      <div ref={printRef} className="print-area space-y-4 print:text-black">
        <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft dark:text-ink-faint">
          <SubjectDot color={course.subject_color} />
          <span>{course.subject_name}</span>
          <TypeBadge type={course.type} />
          <span className="font-mono text-xs">{formatDate(course.date)}</span>
          {course.due_date && (
            <span className="rounded bg-signal-soft px-1.5 py-0.5 font-mono text-xs font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
              Échéance : {formatDate(course.due_date)}
            </span>
          )}
          {course.revised && (
            <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
              <CheckCircle2 size={13} /> Révisé
            </span>
          )}
        </div>

        {course.description && <p className="text-sm text-ink dark:text-white">{course.description}</p>}
        {course.content && (
          <pre className="whitespace-pre-wrap rounded-lg bg-paper p-3 font-mono text-[13px] leading-relaxed text-ink dark:bg-night dark:text-ink-faint">
            {course.content}
          </pre>
        )}

        {course.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {course.tags.map((t) => <TagChip key={t.id} name={t.name} />)}
          </div>
        )}

        {course.attachments.length > 0 && (
          <div className="space-y-1.5">
            <p className={labelCls}>Pièces jointes</p>
            {course.attachments.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg border border-ink/10 px-3 py-2 text-sm dark:border-night-line">
                <button onClick={() => openAttachment(a.id, a.original_name)}
                  className="flex min-w-0 items-center gap-2 text-ink hover:text-accent dark:text-white">
                  {a.mime_type.startsWith("image/") ? <ImageIcon size={15} /> : <FileText size={15} />}
                  <span className="truncate">{a.original_name}</span>
                  <span className="shrink-0 font-mono text-[11px] text-ink-faint">
                    {(a.size_bytes / 1024).toFixed(0)} Ko
                  </span>
                </button>
                <button onClick={() => deleteAttachment(a)} className="ml-2 p-1 text-ink-faint hover:text-rose-600" title="Supprimer">
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap justify-end gap-2 print:hidden">
        <button onClick={deleteCourse} className={`${btnGhost} !text-rose-600 hover:!border-rose-300`}>
          <Trash2 size={14} /> Supprimer
        </button>
        <button onClick={exportPdf} className={btnGhost}>
          <Printer size={14} /> Exporter en PDF
        </button>
        <button onClick={() => { onClose(); onEdit(course); }} className={btnPrimary}>
          <Pencil size={14} /> Modifier
        </button>
      </div>
    </Modal>
  );
}
