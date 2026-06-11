import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { useApp } from "../lib/AppContext";
import { btnPrimary, inputCls, labelCls } from "../components/ui";

export default function Login() {
  const { login, register } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(name, email, password);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4 dark:bg-night">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-accent text-white">
            <GraduationCap size={26} />
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold text-ink dark:text-white">StudyHub SIO</h1>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] text-ink-faint">
              Vos deux années de BTS, organisées
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-ink/10 bg-paper-card p-6 shadow-card dark:border-night-line dark:bg-night-card">
          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </p>
          )}
          {mode === "register" && (
            <div>
              <label className={labelCls} htmlFor="name">Prénom / pseudo</label>
              <input id="name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
          )}
          <div>
            <label className={labelCls} htmlFor="email">E-mail</label>
            <input id="email" type="email" className={inputCls} value={email}
              onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </div>
          <div>
            <label className={labelCls} htmlFor="password">Mot de passe</label>
            <input id="password" type="password" className={inputCls} value={password}
              onChange={(e) => setPassword(e.target.value)} required minLength={8}
              autoComplete={mode === "login" ? "current-password" : "new-password"} />
            {mode === "register" && <p className="mt-1 text-xs text-ink-faint">8 caractères minimum.</p>}
          </div>
          <button type="submit" disabled={busy} className={`${btnPrimary} w-full justify-center`}>
            {busy ? "Un instant…" : mode === "login" ? "Se connecter" : "Créer mon compte"}
          </button>
          <p className="text-center text-sm text-ink-soft dark:text-ink-faint">
            {mode === "login" ? "Pas encore de compte ?" : "Déjà inscrit ?"}{" "}
            <button type="button" className="font-semibold text-accent hover:underline"
              onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
              {mode === "login" ? "Créer un compte" : "Se connecter"}
            </button>
          </p>
        </form>
        <p className="mt-4 text-center text-xs text-ink-faint">
          À l'inscription, vos 10 matières du BTS SIO sont créées automatiquement.
        </p>
      </div>
    </div>
  );
}
