import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import * as Crypto from "expo-crypto";

const DEFAULT_URL = Platform.OS === 'android' 
  ? 'http://10.0.2.2:8000/api' 
  : 'http://localhost:8000/api';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || DEFAULT_URL;

const ACCESS_TOKEN_KEY = "accessToken";
const REFRESH_TOKEN_KEY = "refreshToken";
const STABLE_DEVICE_UUID_KEY = "STABLE_DEVICE_UUID";

// --- Interfaces ----------------------------------------------------------

export interface ApiUser {
  id: string;
  username: string;
  email: string;
  full_name: string;
  role: "student" | "counsellor" | "admin";
  is_anonymous_mode: boolean;
  university_id: string | null;
  counsellor_approval_status: "pending" | "approved" | "rejected" | null;
}

export interface RegisterPayload {
  email: string;
  password: string;
  full_name: string;
  role?: "student" | "counsellor";
  specialization?: string;
  bio?: string;
}

export interface ApiQuestion {
  id: string;
  order: number;
  text: string;
  subscale: string | null;
  is_reverse_scored: boolean;
}

export interface ApiTemplateResponse {
  id: string;
  key: "pss10" | "dass21";
  name: string;
  response_scale_max: number;
  questions: ApiQuestion[];
}

export interface ApiMoodEntry {
  id: string;
  user: string;
  student_name: string;
  mood_index: number;
  entry_date: string;
  created_at: string;
}

export interface ApiAvailabilitySlot {
  id: string;
  weekday: number;
  weekday_display: string;
  slot_time: string;
  location?: string | null;
}

export interface ApiCounsellor {
  id: string;
  name: string;
  specialization: string | null;
  location: string | null;
  bio: string | null;
  is_available: boolean;
  availability_slots: ApiAvailabilitySlot[];
  is_online: boolean;
  last_seen: string | null;
}

export interface ApiAppointment {
  id: string;
  user: string;
  student_name: string;
  counsellor: string;
  counsellor_name: string;
  location: string | null;
  appointment_date: string;
  notes: string | null;
  status: "upcoming" | "completed" | "cancelled" | "unattended";
  created_at: string;
  updated_at: string;
}

export interface ApiMessage {
  id: string;
  room: string;
  sender: string;
  sender_name: string;
  message_text: string;
  is_read: boolean;
  sent_at: string;
}

export interface ApiChatRoom {
  id: string;
  user: string;
  student_name: string;
  counsellor: string;
  counsellor_name: string;
  created_at: string;
  last_message: ApiMessage | null;
  is_online?: boolean;
  last_seen?: string | null;
}

export interface ApiAssessmentSubmission {
  id: string;
  user: string;
  template: string;
  template_key: "pss10" | "dass21";
  completed_at: string;
  total_score: number | null;
  depression_score: number | null;
  anxiety_score: number | null;
  stress_score: number | null;
  severity_label: string;
}

export interface ApiEngagementSummaryRow {
  tool_type: "breathing" | "relaxation" | "music" | "journal";
  completed_count: number;
}

export interface ApiStudentInsights {
  student_name: string;
  assessment_history: ApiAssessmentSubmission[];
  engagement_summary: ApiEngagementSummaryRow[];
  appointments: ApiAppointment[];
}

export interface ApiCampusInsights {
  dass21_campus_averages: {
    depression_avg: number | null;
    anxiety_avg: number | null;
    stress_avg: number | null;
  };
  screening_by_anonymity: {
    user__is_anonymous_mode: boolean;
    submission_count: number;
    avg_depression: number | null;
    avg_anxiety: number | null;
    avg_stress: number | null;
  }[];
  top_resources: { content__title: string; view_count: number }[];
}

export interface CounsellorLoadMetric {
  counsellor_name: string;
  total_slots: number;
  total_appointments: number;
  completed: number;
  cancelled: number;
  upcoming: number;
}

export interface MoodTrendPoint {
  week: string;
  avg_mood: number;
}

export interface ApiAdminDashboard {
  distress_trend_by_week: {
    week: string;
    avg_depression: number | null;
    avg_anxiety: number | null;
    avg_stress: number | null;
  }[];
  perceived_stress_trend_by_week?: {
    week: string;
    avg_perceived_stress: number | null;
  }[];
  mood_trend_by_week: MoodTrendPoint[];
  counsellor_load: CounsellorLoadMetric[];
  anonymous_vs_named: { anonymous: number; named: number };
  feature_popularity: { tool_type: string; completed_count: number }[];
}

export interface ApiPendingCounsellor {
  id: string;
  user: ApiUser;
  specialization: string | null;
  bio: string | null;
  approval_status: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  mood?: string;
  created_at: string;
  updated_at: string;
}

export interface UserSummaryStats {
  assessments: number;
  breathingSessions: number;
  musicSessions: number;
}

// --- Device Persistence & Token Storage ----------------------------------

/**
 * Returns the persisted device UUID, generating and saving one if it doesn't exist yet.
 */
export async function getOrCreateDeviceUUID(): Promise<string> {
  try {
    let deviceId = await AsyncStorage.getItem(STABLE_DEVICE_UUID_KEY);
    if (!deviceId) {
      try {
        deviceId = Crypto.randomUUID();
      } catch {
        // Fallback generator if running in legacy JS contexts
        deviceId = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0;
          const v = c === "x" ? r : (r & 0x3) | 0x8;
          return v.toString(16);
        });
      }
      await AsyncStorage.setItem(STABLE_DEVICE_UUID_KEY, deviceId);
    }
    return deviceId;
  } catch (error) {
    console.error("Error retrieving device UUID:", error);
    throw new Error("Unable to identify device.");
  }
}

async function getAccessToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

async function getRefreshToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

async function storeTokens(access: string, refresh: string): Promise<void> {
  await Promise.all([
    AsyncStorage.setItem(ACCESS_TOKEN_KEY, access),
    AsyncStorage.setItem(REFRESH_TOKEN_KEY, refresh),
  ]);
}

export async function clearTokens(): Promise<void> {
  await Promise.all([
    AsyncStorage.removeItem(ACCESS_TOKEN_KEY),
    AsyncStorage.removeItem(REFRESH_TOKEN_KEY),
  ]);
}

// --- Error Formatting ----------------------------------------------------

function formatApiError(err: any): string {
  if (!err || typeof err !== "object") return "Something went wrong. Please try again.";
  if (err.detail) return String(err.detail);
  const firstKey = Object.keys(err)[0];
  if (firstKey) {
    const val = err[firstKey];
    const message = Array.isArray(val) ? val[0] : val;
    return firstKey === "non_field_errors" ? String(message) : `${firstKey}: ${String(message)}`;
  }
  return "Something went wrong. Please try again.";
}

export async function parseErrorResponse(res: Response): Promise<string> {
  try {
    const body = await res.json();
    return formatApiError(body);
  } catch {
    return `Request failed (${res.status}).`;
  }
}

async function safeParseJson<T>(res: Response): Promise<T> {
  if (res.status === 204) return {} as T;
  return res.json();
}

// --- Core Fetch Wrapper & Race Condition Handling ------------------------

let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

function subscribeTokenRefresh(cb: (token: string) => void): void {
  refreshSubscribers.push(cb);
}

function onRefreshed(token: string): void {
  const subscribers = refreshSubscribers;
  refreshSubscribers = [];
  subscribers.forEach((cb) => cb(token));
}

export async function apiFetch(path: string, options: RequestInit = {}, allowRetry = true): Promise<Response> {
  const token = await getAccessToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(API_BASE_URL + path, { ...options, headers });

  if (response.status === 401 && allowRetry) {
    if (!isRefreshing) {
      isRefreshing = true;
      const refreshed = await tryRefreshAccessToken();
      isRefreshing = false;

      if (refreshed) {
        const newToken = await getAccessToken();
        onRefreshed(newToken || "");

        const retryHeaders: Record<string, string> = { ...headers };
        if (newToken) {
          retryHeaders["Authorization"] = `Bearer ${newToken}`;
        }
        return fetch(API_BASE_URL + path, { ...options, headers: retryHeaders });
      }
    } else {
      return new Promise<Response>((resolve) => {
        subscribeTokenRefresh((newToken: string) => {
          const retryHeaders: Record<string, string> = { ...headers };
          if (newToken) {
            retryHeaders["Authorization"] = `Bearer ${newToken}`;
          }
          resolve(fetch(API_BASE_URL + path, { ...options, headers: retryHeaders }));
        });
      });
    }
  }

  return response;
}

async function tryRefreshAccessToken(): Promise<boolean> {
  const refresh = await getRefreshToken();
  if (!refresh) return false;

  try {
    const res = await fetch(`${API_BASE_URL}/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    });

    if (!res.ok) {
      await clearTokens();
      return false;
    }

    const data = await safeParseJson<{ access: string }>(res);
    await AsyncStorage.setItem(ACCESS_TOKEN_KEY, data.access);
    return true;
  } catch {
    return false;
  }
}

// --- Public Auth API ---------------------------------------------------------

export async function registerUser(payload: RegisterPayload): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/register/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, role: payload.role || "student" }),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
}

export async function loginUser(identifier: string, password: string): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier, password }),
  });
  if (!res.ok) {
    if (res.status === 401) throw new Error("Incorrect email/username or password.");
    throw new Error(await parseErrorResponse(res));
  }
  const data = await safeParseJson<{ access: string; refresh: string }>(res);
  await storeTokens(data.access, data.refresh);
}

export async function registerAnonymous(deviceId: string): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/register-anonymous/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ device_id: deviceId }),
  });

  if (!res.ok) throw new Error(await parseErrorResponse(res));
  const data = await safeParseJson<{ access: string; refresh: string }>(res);
  await storeTokens(data.access, data.refresh);
}

/**
 * Handles end-to-end persistent anonymous login for this device.
 * Obtains the device UUID, logs into/creates the user account, and returns user data.
 */
export async function loginOrRegisterAnonymous(): Promise<ApiUser> {
  const deviceId = await getOrCreateDeviceUUID();
  await registerAnonymous(deviceId);
  return await fetchMe();
}

export async function fetchMe(): Promise<ApiUser> {
  const res = await apiFetch("/me/");
  if (!res.ok) throw new Error("Not logged in.");
  return safeParseJson<ApiUser>(res);
}

export async function logoutLocal(): Promise<void> {
  await clearTokens();
}

// --- Mood entries ---------------------------------------------------------

export async function fetchMoodHistory(): Promise<ApiMoodEntry[]> {
  const res = await apiFetch("/moods/");
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiMoodEntry[]>(res);
}

export async function logMood(moodIndex: number): Promise<ApiMoodEntry> {
  const res = await apiFetch("/moods/", {
    method: "POST",
    body: JSON.stringify({ mood_index: moodIndex }),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiMoodEntry>(res);
}

// --- Assessment Endpoints ------------------------------------------------

export async function fetchAssessmentsTemplate(title: "PSS-10" | "DASS-21"): Promise<ApiTemplateResponse> {
  const res = await apiFetch("/questionnaires/");
  if (!res.ok) throw new Error(await parseErrorResponse(res));

  const data = await safeParseJson<any>(res);

  if (Array.isArray(data)) {
    const targetKey = title === "PSS-10" ? "pss10" : "dass21";
    const template = data.find((item: any) => item.key === targetKey);

    if (!template) {
      throw new Error(`Assessment template ${title} not found in database.`);
    }
    return template;
  }

  return data;
}

export async function submitAssessment(
  templateId: string,
  rawSubmissions: Record<string, number>
): Promise<ApiAssessmentSubmission> {
  const formattedAnswers = Object.entries(rawSubmissions).map(([questionId, value]) => ({
    question: questionId,
    raw_value: value,
  }));

  const res = await apiFetch("/assessments/", {
    method: "POST",
    body: JSON.stringify({
      template: templateId,
      answers: formattedAnswers,
    }),
  });

  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiAssessmentSubmission>(res);
}

// --- Counsellors -----------------------------------------------------

export async function fetchCounsellors(): Promise<ApiCounsellor[]> {
  const res = await apiFetch("/counsellors/");
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiCounsellor[]>(res);
}

// --- Appointments ------------------------------------------------------

export async function fetchAppointments(): Promise<ApiAppointment[]> {
  const res = await apiFetch("/appointments/");
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiAppointment[]>(res);
}

export async function createAppointment(payload: {
  counsellor: string;
  appointment_date: string;
  location?: string;
  notes?: string;
}): Promise<ApiAppointment> {
  const res = await apiFetch("/appointments/", { method: "POST", body: JSON.stringify(payload) });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiAppointment>(res);
}

export async function updateAppointment(
  id: string,
  payload: Partial<{
    appointment_date: string;
    location: string;
    notes: string;
    status: ApiAppointment["status"];
    counsellor: string;
  }>
): Promise<ApiAppointment> {
  const res = await apiFetch(`/appointments/${id}/`, { method: "PATCH", body: JSON.stringify(payload) });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiAppointment>(res);
}

// --- Chat ------------------------------------------------------------

export async function fetchOrCreateChatRoom(counsellorId: string): Promise<ApiChatRoom> {
  const res = await apiFetch("/chatrooms/", { method: "POST", body: JSON.stringify({ counsellor: counsellorId }) });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiChatRoom>(res);
}

export async function fetchMessages(roomId: string): Promise<ApiMessage[]> {
  const res = await apiFetch(`/chatrooms/${roomId}/messages/`);
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiMessage[]>(res);
}

export async function sendMessage(roomId: string, text: string): Promise<ApiMessage> {
  const res = await apiFetch(`/chatrooms/${roomId}/messages/`, {
    method: "POST",
    body: JSON.stringify({ message_text: text }),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiMessage>(res);
}

// --- Counsellor insights (micro + macro) --------------------------------

export async function fetchMyStudents(): Promise<ApiUser[]> {
  const res = await apiFetch("/counsellor/students/");
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiUser[]>(res);
}

export async function fetchStudentInsights(userId: string): Promise<ApiStudentInsights> {
  const res = await apiFetch(`/counsellor/students/${userId}/insights/`);
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiStudentInsights>(res);
}

export async function fetchCampusInsights(): Promise<ApiCampusInsights> {
  const res = await apiFetch("/counsellor/campus-insights/");
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiCampusInsights>(res);
}

export async function fetchMyAppointmentsAsCounsellor(): Promise<ApiAppointment[]> {
  const res = await apiFetch("/appointments/mine-as-counsellor/");
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiAppointment[]>(res);
}

// --- Admin dashboard + counsellor approval ------------------------------

export async function fetchAdminDashboard(): Promise<ApiAdminDashboard> {
  const res = await apiFetch("/admin/dashboard/");
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiAdminDashboard>(res);
}

export async function fetchPendingCounsellors(): Promise<ApiPendingCounsellor[]> {
  const res = await apiFetch("/counsellors/pending/");
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiPendingCounsellor[]>(res);
}

export async function approveCounsellor(counsellorProfileId: string, approve: boolean): Promise<void> {
  const res = await apiFetch(`/counsellors/${counsellorProfileId}/approve/`, {
    method: "POST",
    body: JSON.stringify({ approve }),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
}

// --- Counselor Availability Management -----------------------------

export async function fetchMyAvailabilitySlots(): Promise<ApiAvailabilitySlot[]> {
  const res = await apiFetch("/availability-slots/");
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiAvailabilitySlot[]>(res);
}

export async function createAvailabilitySlot(payload: {
  weekday: number;
  slot_time: string;
  location?: string;
}): Promise<ApiAvailabilitySlot> {
  const res = await apiFetch("/availability-slots/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiAvailabilitySlot>(res);
}

export async function deleteAvailabilitySlot(id: string): Promise<void> {
  const res = await apiFetch(`/availability-slots/${id}/`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
}

// --- Counselor Chat Portal Operations ------------------------------

export async function fetchCounsellorChatRooms(): Promise<ApiChatRoom[]> {
  const res = await apiFetch("/chatrooms/");
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<ApiChatRoom[]>(res);
}

// --- Journal ------------------------------------------------------------

export async function fetchJournalEntries(): Promise<JournalEntry[]> {
  const res = await apiFetch("/journal/");
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<JournalEntry[]>(res);
}

export async function createJournalEntry(entry: {
  title: string;
  content: string;
  mood?: string;
}): Promise<JournalEntry> {
  const res = await apiFetch("/journal/", {
    method: "POST",
    body: JSON.stringify(entry),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<JournalEntry>(res);
}

export async function updateJournalEntry(
  id: string,
  entry: Partial<{ title: string; content: string; mood: string }>
): Promise<JournalEntry> {
  const res = await apiFetch(`/journal/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(entry),
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<JournalEntry>(res);
}

export async function deleteJournalEntry(id: string): Promise<void> {
  const res = await apiFetch(`/journal/${id}/`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error(await parseErrorResponse(res));
}

// --- User Stats ---------------------------------------------------------

export async function getUserSummaryStats(): Promise<UserSummaryStats> {
  const res = await apiFetch("/users/summary-stats/");
  if (!res.ok) throw new Error(await parseErrorResponse(res));
  return safeParseJson<UserSummaryStats>(res);
}

export const fetchUserStats = getUserSummaryStats;