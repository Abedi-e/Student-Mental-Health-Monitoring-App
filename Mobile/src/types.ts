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
  | "journal"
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

export interface UserProfile {
  name: string;
  isAnonymous: boolean;
  role?: string;
  id?: string;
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

// --- Backend API Types ---

export interface AvailabilitySlot {
  weekday: number; // 0=Mon ... 6=Sun
  weekday_display: string;
  slot_time: string; // e.g. "09:00:00"
}

export interface ApiCounsellor {
  id: string;
  name: string;
  specialization?: string;
  location?: string; // e.g., "Student Center Room 102" or "Wellness Building B"
  availability_slots?: AvailabilitySlot[];
}

export interface ApiAppointment {
  id: string;
  counsellor: string;
  counsellor_name: string;
  location?: string;
  appointment_date: string; // ISO datetime e.g. "2026-08-03T06:30:00Z"
  notes?: string;
  status: "upcoming" | "completed" | "cancelled";
}

// --- Local / Mock Counsellor Types ---

export interface Counsellor {
  id: string;
  name: string;
  initials: string;
  specialty: string;
  location?: string;
  online: boolean;
  availableDays: string[]; // e.g. ["Mon", "Wed", "Fri"]
  availableTimes: string[]; // e.g. ["9:00 AM", "11:00 AM"]
}

export const COUNSELLORS: Counsellor[] = [
  {
    id: "dr-sarah",
    name: "Dr. Sarah Wanjiru",
    initials: "SW",
    specialty: "Anxiety & Stress",
    location: "Student Center, Office 102",
    online: true,
    availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    availableTimes: ["9:00 AM", "11:00 AM", "1:00 PM", "3:00 PM"],
  },
  {
    id: "dr-james",
    name: "Dr. James Omondi",
    initials: "JO",
    specialty: "Academic Burnout",
    location: "Health Complex, Room 204",
    online: false,
    availableDays: ["Mon", "Wed", "Fri"],
    availableTimes: ["10:00 AM", "2:00 PM", "4:00 PM"],
  },
  {
    id: "dr-amina",
    name: "Dr. Amina Hassan",
    initials: "AH",
    specialty: "Sleep & Relaxation",
    location: "Counseling Dept, Office 3",
    online: true,
    availableDays: ["Tue", "Thu"],
    availableTimes: ["9:00 AM", "12:00 PM", "5:00 PM"],
  },
];

export interface Appointment {
  id: string;
  counsellorId: string;
  counsellorName?: string;
  location?: string;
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

export interface MoodTrendPoint {
  week: string;
  avg_mood: number;
}

export interface ApiAdminDashboard {
  distress_trend_by_week: Array<{
    week: string;
    avg_depression: number;
    avg_anxiety: number;
    avg_stress: number;
  }>;
  perceived_stress_trend_by_week: Array<{
    week: string;
    avg_perceived_stress: number;
  }>;
  mood_trend_by_week: MoodTrendPoint[];
  anonymous_vs_named: {
    anonymous: number;
    named: number;
  };
  feature_popularity: Array<{ tool_type: string; completed_count: number }>;
  counsellor_load: Array<{
    counsellor_name: string;
    total_slots: number;
    total_appointments: number;
    upcoming: number;
    completed: number;
    cancelled: number;
  }>;
}