import { useState } from "react";
import { Trash2 } from "lucide-react";
import type { Subject } from "../types";
import { SUBJECT_COLORS } from "../types";
import { api } from "../lib/api";
import { useApp } from "../lib/AppContext";
import {
  Modal, SUBJECT_ICONS, SubjectIcon, btnGhost, btnPrimary, inputCls, labelCls,
} from "./ui";
import { useNavigate } from "react-router-dom";

export default function SubjectModal({
  subject, onClose,
}: { subject?: Subject | null; onClose: () => void }) {
  const { refreshSubjects } = useApp();
  const navigate = useNavigate();
  const [name, setName] = useState(subject?.name || "");
  const [color, setColor] = useState(subject?.color || SUBJECT_COLORS[0]);
  const [icon, setIcon] = useState(subject?.icon || "book");
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      if (subject) await api.put(`/subjects/${subject.id}`, { name, color, icon });
      else await api.post("/subjects", { name, color, icon });
      await refreshSubjects();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
    }
  };

  const remove = async () => {
    if (!subject) return;
    if (!confirm(`Supprimer « ${subject.name} » et tous ses cours ?`)) return;
    await api.del(`/subjects/${subject.id}`);
    await refreshSubjects();
    onClose();
    navigate("/");
  };

  return (
    <Modal title={subject ? "Modifier la matière" : "Nouvelle matière"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}
        <div>
          <label className={labelCls} htmlFor="s-name">Nom *</label>
          <input id="s-name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)}
            placeholder="Ex : Cybersécurité" required autoFocus />
        </div>
        <div>
          <span className={labelCls}>Couleur</span>
          <div className="flex flex-wrap gap-2">
            {SUBJECT_COLORS.map((c) => (
              <button key={c} type="button" onClick={() => setColor(c)}
                aria-label={`Couleur ${c}`}
                className={`h-7 w-7 rounded-full transition ${color === c ? "ring-2 ring-offset-2 ring-ink dark:ring-white dark:ring-offset-night-card" : ""}`}
                style={{ backgroundColor: c }} />
            ))}
          </div>
        </div>
        <div>
          <span className={labelCls}>Icône</span>
          <div className="flex flex-wrap gap-1.5">
            {SUBJECT_ICONS.map((i) => (
              <button key={i} type="button" onClick={() => setIcon(i)}
                aria-label={`Icône ${i}`}
                className={`grid h-9 w-9 place-items-center rounded-lg border ${
                  icon === i
                    ? "border-accent bg-accent-soft text-accent-dark dark:bg-accent/20 dark:text-blue-300"
                    : "border-ink/10 text-ink-soft dark:border-night-line dark:text-ink-faint"
                }`}>
                <SubjectIcon icon={i} size={16} />
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between pt-1">
          {subject ? (
            <button type="button" onClick={remove} className={`${btnGhost} !text-rose-600 hover:!border-rose-300`}>
              <Trash2 size={14} /> Supprimer
            </button>
          ) : <span />}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={btnGhost}>Annuler</button>
            <button type="submit" className={btnPrimary}>{subject ? "Enregistrer" : "Créer"}</button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
