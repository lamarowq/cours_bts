export interface User {
  id: number;
  email: string;
  name: string;
}

export interface Subject {
  id: number;
  name: string;
  color: string;
  icon: string;
  course_count: number;
  revised_count: number;
}

export interface Folder {
  id: number;
  subject_id: number;
  parent_id: number | null;
  name: string;
}

export interface Tag {
  id: number;
  name: string;
  usage_count?: number;
}

export interface Attachment {
  id: number;
  original_name: string;
  mime_type: string;
  size_bytes: number;
}

export type CourseType = "cours" | "tp" | "projet" | "exercice" | "revision" | "fiche";

export interface Course {
  id: number;
  subject_id: number;
  folder_id: number | null;
  title: string;
  description: string;
  content: string;
  type: CourseType;
  date: string;
  due_date: string | null;
  favorite: boolean;
  archived: boolean;
  revised: boolean;
  created_at: string;
  updated_at: string;
  subject_name: string;
  subject_color: string;
  subject_icon: string;
  tags: Tag[];
  attachments: Attachment[];
}

export interface RevisionEvent {
  id: number;
  course_id: number | null;
  subject_id: number | null;
  title: string;
  date: string;
  done: boolean;
  subject_name?: string;
  subject_color?: string;
  course_title?: string;
}

export interface DashboardData {
  totals: { total: number; favorites: number; revised: number; archived: number };
  by_subject: { id: number; name: string; color: string; icon: string; count: number; revised: number }[];
  recent: { id: number; title: string; type: CourseType; date: string; subject_name: string; subject_color: string }[];
  upcoming: { id: number; title: string; type: CourseType; due_date: string; subject_name: string; subject_color: string }[];
  by_type: { type: CourseType; count: number }[];
  weekly: { week: string; count: number }[];
}

export const TYPE_LABELS: Record<CourseType, string> = {
  cours: "Cours",
  tp: "TP",
  projet: "Projet",
  exercice: "Exercice",
  revision: "Révision",
  fiche: "Fiche",
};

export const SUBJECT_COLORS = [
  "#2D5BFF", "#E0633F", "#8B5CF6", "#0EA5E9", "#D9A02B",
  "#DC2655", "#0D9488", "#7C3AED", "#64748B", "#16A34A",
];
