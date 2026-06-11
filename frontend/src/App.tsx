import { useState } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { GraduationCap, Menu } from "lucide-react";
import { useApp } from "./lib/AppContext";
import Sidebar from "./components/Sidebar";
import SubjectModal from "./components/SubjectModal";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import CoursesPage from "./pages/CoursesPage";
import SubjectPage from "./pages/SubjectPage";
import RevisionsPage from "./pages/RevisionsPage";

/* Layout protégé : sidebar + topbar mobile + contenu */
function Shell() {
  const { user, loading } = useApp();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newSubject, setNewSubject] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return (
    <div className="min-h-screen lg:pl-64">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewSubject={() => setNewSubject(true)}
      />

      {/* Topbar mobile */}
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-ink/10 bg-paper/90 px-4 py-3 backdrop-blur dark:border-night-line dark:bg-night/90 lg:hidden">
        <button
          onClick={() => setSidebarOpen(true)}
          aria-label="Ouvrir le menu"
          className="rounded-lg p-1.5 text-ink-soft hover:bg-ink/5 dark:text-ink-faint dark:hover:bg-white/5"
        >
          <Menu size={20} />
        </button>
        <div className="flex items-center gap-2 font-display text-base font-semibold">
          <GraduationCap size={18} className="text-accent" />
          StudyHub SIO
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Outlet />
      </main>

      {newSubject && <SubjectModal onClose={() => setNewSubject(false)} />}
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Shell />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/cours" element={<CoursesPage />} />
        <Route path="/favoris" element={<CoursesPage favoritesOnly />} />
        <Route path="/archives" element={<CoursesPage archivedOnly />} />
        <Route path="/matiere/:id" element={<SubjectPage />} />
        <Route path="/revisions" element={<RevisionsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
