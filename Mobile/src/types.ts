// Centralized navigation + shared types for the whole app

export type Page =
  | "landing"
  | "welcome"
  | "login"
  | "register"
  | "dashboard"
  | "profile"
  | "settings"
  | "privacy"
  | "changePassword"
  | "help"
  | "notifications"
  | "wellnessTools"
  | "startAssessment"
  | "counsellorList"
  | "counsellorChat"
  | "bookAppointment"
  | "breathingExercise"
  | "relaxationSession"
  | "calmingMusic"
  | "wellnessResources"
  | "aboutApp"
  // Counsellor-facing (role=counsellor)
  | "counsellorDashboard"
  | "counsellorStudentList"
  | "counsellorStudentInsights"
  | "counsellorCampusInsights"
  | "counsellorAppointments"
  // Admin-facing (role=admin)
  | "adminDashboard"
  | "adminPendingCounsellors";

export interface UserStats {
  assessments: number;
  breathingSessions: number;
  musicSessions: number;
}

// Matches your existing App.tsx userProfile shape, extended with optional
// fields the new screens use (role, stats). Existing code that only sets
// { name, isAnonymous } keeps working unchanged.
export interface UserProfile {
  name: string;
  isAnonymous: boolean;
  role?: string;
  // The real backend User id, once logged in via a real account (not set
  // for anonymous sessions, since those have no backend account at all).
  // Needed to tell "my" chat messages apart from the counsellor's.
  id?: string;
  // null for students/admins. "pending"/"approved"/"rejected" for
  // counsellors -- drives the pending-approval gate on CounsellorDashboardScreen.
  counsellorApprovalStatus?: string | null;
  stats?: UserStats;
}

export const DEFAULT_STATS: UserStats = {
  assessments: 12,
  breathingSessions: 8,
  musicSessions: 5,
};

export const DEFAULT_USER: UserProfile = {
  name: "Friend",
  isAnonymous: false,
  role: "UEAB Student",
  stats: DEFAULT_STATS,
};

// --- Counsellor + Appointment types (local/mock data for now; see note in
// App.tsx about wiring these to a real backend later) ---

export interface Counsellor {
  id: string;
  name: string;
  initials: string;
  specialty: string;
  online: boolean;
  availableDays: string[]; // e.g. ["Mon", "Wed", "Fri"]
  availableTimes: string[]; // e.g. ["9:00 AM", "11:00 AM"]
}

export const COUNSELLORS: Counsellor[] = [
  {
    id: "dr-sarah",
    name: "Dr. Sarah",
    initials: "DS",
    specialty: "Anxiety & Stress",
    online: true,
    availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    availableTimes: ["9:00 AM", "11:00 AM", "1:00 PM", "3:00 PM"],
  },
  {
    id: "dr-james",
    name: "Dr. James",
    initials: "DJ",
    specialty: "Academic Burnout",
    online: false,
    availableDays: ["Mon", "Wed", "Fri"],
    availableTimes: ["10:00 AM", "2:00 PM", "4:00 PM"],
  },
  {
    id: "dr-amina",
    name: "Dr. Amina",
    initials: "DA",
    specialty: "Sleep & Relaxation",
    online: true,
    availableDays: ["Tue", "Thu"],
    availableTimes: ["9:00 AM", "12:00 PM", "5:00 PM"],
  },
];

export interface Appointment {
  id: string;
  counsellorId: string;
  dateISO: string; // e.g. "2026-06-24"
  dateLabel: string; // e.g. "Wed, 24 Jun"
  time: string; // e.g. "11:00 AM"
  notes: string;
  status: "upcoming" | "completed" | "cancelled";
}

export interface MoodEntry {
  moodIndex: number; // 0-4, matches MOODS array on Dashboard
  timestampISO: string;
}