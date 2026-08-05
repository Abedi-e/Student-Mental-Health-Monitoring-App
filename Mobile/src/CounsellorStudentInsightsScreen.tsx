import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import AppHeader from "./AppHeader";
import MultiLineChart from "./MultiLineChart";
import BarChart from "./BarChart";
import { Page, UserProfile } from "./types";
import { fetchStudentInsights, ApiStudentInsights } from "./api";

interface CounsellorStudentInsightsScreenProps {
  user: UserProfile;
  studentId: string | null;
  onOpenMenu: () => void;
  onNavigate: (page: Page, params?: any) => void;
  onBack: () => void;
}

function shortDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${
    ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][
      d.getMonth()
    ]
  } ${d.getDate()}`;
}

const TOOL_LABELS: Record<string, string> = {
  breathing: "Breathing",
  relaxation: "Relaxation",
  music: "Calming Music",
  journal: "Journaling",
};

export default function CounsellorStudentInsightsScreen({
  user,
  studentId,
  onOpenMenu,
  onNavigate,
  onBack,
}: CounsellorStudentInsightsScreenProps) {
  const [insights, setInsights] = useState<ApiStudentInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!studentId) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const data = await fetchStudentInsights(studentId);
        setInsights(data);
      } catch (e: any) {
        setError(e?.message || "Failed to load this student's insights.");
      } finally {
        setLoading(false);
      }
    })();
  }, [studentId]);

  // --- PDF GENERATION LOGIC ---
  const handleExportPDF = async () => {
    if (!insights) return;
    setExportingPdf(true);

    try {
      const dass21Records = (insights.assessment_history || [])
        .filter((a) => a.template_key === "dass21")
        .sort((a, b) => a.completed_at.localeCompare(b.completed_at));

      const pss10Records = (insights.assessment_history || [])
        .filter((a) => a.template_key === "pss10")
        .sort((a, b) => a.completed_at.localeCompare(b.completed_at));

      // 1. DASS-21 Table Rows
      const dass21Rows = dass21Records
        .map(
          (a) => `
          <tr>
            <td>${shortDate(a.completed_at)}</td>
            <td style="color:#0284c7;">${a.depression_score ?? 0}</td>
            <td style="color:#d97706;">${a.anxiety_score ?? 0}</td>
            <td style="color:#dc2626;">${a.stress_score ?? 0}</td>
          </tr>`
        )
        .join("");

      // 2. PSS-10 Table Rows
      const pss10Rows = pss10Records
        .map(
          (a) => `
          <tr>
            <td>${shortDate(a.completed_at)}</td>
            <td style="color:#0284c7;"><strong>${a.total_score ?? 0} / 40</strong></td>
          </tr>`
        )
        .join("");

      // 3. Self-Care Tool Usage Bars
      const maxToolCount = Math.max(
        ...(insights.engagement_summary || []).map((e) => e.completed_count),
        1
      );
      const toolRows = (insights.engagement_summary || [])
        .map((e) => {
          const label = TOOL_LABELS[e.tool_type] || e.tool_type;
          const pct = Math.round((e.completed_count / maxToolCount) * 100);
          return `
            <div style="margin-bottom: 12px;">
              <div style="display:flex; justify-content:space-between; font-size: 13px; margin-bottom: 4px;">
                <span>${label}</span>
                <strong>${e.completed_count} sessions completed</strong>
              </div>
              <div style="background-color:#f1f5f9; height:10px; border-radius:5px; overflow:hidden;">
                <div style="background-color:#0284c7; width:${pct}%; height:100%;"></div>
              </div>
            </div>`;
        })
        .join("");

      // 4. Appointment History Table Rows
      const appointmentRows = (insights.appointments || [])
        .map(
          (a) => `
          <tr>
            <td>${new Date(a.appointment_date).toLocaleDateString()} ${new Date(
            a.appointment_date
          ).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</td>
            <td style="text-transform: capitalize;"><strong>${a.status}</strong></td>
            <td>${a.notes || "<em>No notes recorded</em>"}</td>
          </tr>`
        )
        .join("");

      // 5. Build Complete HTML Layout
      const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8" />
            <title>Student Wellness Insights Report</title>
            <style>
              body { font-family: Helvetica, Arial, sans-serif; color: #1e293b; padding: 24px; margin: 0; }
              .header { border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 20px; }
              .header h1 { margin: 0; color: #0f172a; font-size: 22px; }
              .header p { margin: 4px 0 0; color: #64748b; font-size: 12px; }
              .section-title { font-size: 15px; font-weight: bold; color: #0369a1; margin-top: 24px; margin-bottom: 10px; border-left: 4px solid #0284c7; padding-left: 8px; }
              table { width: 100%; border-collapse: collapse; margin-top: 8px; margin-bottom: 16px; font-size: 12px; }
              th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
              th { background-color: #f8fafc; color: #475569; font-weight: 600; }
              .footer { margin-top: 36px; text-align: center; font-size: 10px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 12px; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>Student Wellness Insights Report</h1>
              <p><strong>Student:</strong> ${insights.student_name || "N/A"}</p>
              <p><strong>Generated By:</strong> ${user.name || "Counsellor"} on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
            </div>

            <!-- DASS-21 HISTORY -->
            <div class="section-title">DASS-21 Assessment History</div>
            ${
              dass21Rows
                ? `<table><thead><tr><th>Date</th><th>Depression</th><th>Anxiety</th><th>Stress</th></tr></thead><tbody>${dass21Rows}</tbody></table>`
                : `<p style="font-size:12px; color:#64748b;">No DASS-21 assessments logged.</p>`
            }

            <!-- PSS-10 HISTORY -->
            <div class="section-title">PSS-10 Perceived Stress Trend</div>
            ${
              pss10Rows
                ? `<table><thead><tr><th>Date</th><th>Total Stress Score</th></tr></thead><tbody>${pss10Rows}</tbody></table>`
                : `<p style="font-size:12px; color:#64748b;">No PSS-10 assessments logged.</p>`
            }

            <!-- SELF-CARE ENGAGEMENT -->
            <div class="section-title">Self-Care Tool Engagement</div>
            ${toolRows || `<p style="font-size:12px; color:#64748b;">No tool activity recorded.</p>`}

            <!-- APPOINTMENT HISTORY -->
            <div class="section-title">Appointment History</div>
            ${
              appointmentRows
                ? `<table><thead><tr><th>Date & Time</th><th>Status</th><th>Notes</th></tr></thead><tbody>${appointmentRows}</tbody></table>`
                : `<p style="font-size:12px; color:#64748b;">No appointments recorded for this student.</p>`
            }

            <div class="footer">
              Confidential Student Record — Prepared for Professional Counselling Use Only
            </div>
          </body>
        </html>
      `;

      // 6. Generate and Share File
      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      await Sharing.shareAsync(uri, {
        UTI: ".pdf",
        mimeType: "application/pdf",
        dialogTitle: `Export Report - ${insights.student_name}`,
      });
    } catch (err: any) {
      Alert.alert("Export Error", err?.message || "Could not generate student PDF report.");
    } finally {
      setExportingPdf(false);
    }
  };

  if (!studentId) {
    return (
      <SafeAreaView className="flex-1 bg-slate-100 dark:bg-slate-900" edges={["top", "bottom"]}>
        <AppHeader
          userName={user.name}
          onMenuPress={onOpenMenu}
          onAvatarPress={() => onNavigate("profile")}
        />
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-red-500 dark:text-red-400 text-sm text-center">
            No student selected.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const dass21 =
    insights?.assessment_history
      .filter((a) => a.template_key === "dass21")
      .sort((a, b) => a.completed_at.localeCompare(b.completed_at)) || [];

  const pss10 =
    insights?.assessment_history
      .filter((a) => a.template_key === "pss10")
      .sort((a, b) => a.completed_at.localeCompare(b.completed_at)) || [];

  return (
    <SafeAreaView className="flex-1 bg-slate-100 dark:bg-slate-900" edges={["top", "bottom"]}>
      <AppHeader
        userName={user.name}
        onMenuPress={onOpenMenu}
        onAvatarPress={() => onNavigate("profile")}
      />

      <ScrollView
        className="px-6"
        contentContainerStyle={{ paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          className="my-2 self-start"
        >
          <Text className="text-slate-600 dark:text-sky-300 font-medium text-sm">
            ← Back
          </Text>
        </TouchableOpacity>

        {loading && <ActivityIndicator color="#38bdf8" size="large" className="mt-6" />}

        {!loading && error && (
          <Text className="text-red-500 dark:text-red-400 text-sm text-center mt-6">
            {error}
          </Text>
        )}

        {!loading && insights && (
          <>
            {/* Header: Student Name + Actions */}
            <View className="flex-row items-center justify-between mt-2 mb-4 bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
              <View className="flex-1 mr-3">
                <Text className="text-sky-950 dark:text-sky-100 font-bold text-xl">
                  {insights.student_name}
                </Text>
                <Text className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                  Student Profile & Wellness Insights
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => onNavigate("counsellorChat", { selectedStudentId: studentId })}
                activeOpacity={0.8}
                className="bg-sky-500 hover:bg-sky-600 px-4 py-2.5 rounded-xl shadow-sm flex-row items-center justify-center"
              >
                <Text className="text-white font-semibold text-xs">
                  💬 Chat
                </Text>
              </TouchableOpacity>
            </View>

            {/* 📄 EXPORT PDF BUTTON */}
            <TouchableOpacity
              onPress={handleExportPDF}
              disabled={exportingPdf}
              activeOpacity={0.8}
              className="bg-sky-600 active:bg-sky-700 py-3 px-4 rounded-xl flex-row justify-center items-center mb-4 shadow-sm"
            >
              {exportingPdf ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Text className="text-white font-semibold text-sm">
                  📄 Download Student PDF Report
                </Text>
              )}
            </TouchableOpacity>

            {/* DASS-21 Trend */}
            <Text className="text-sky-950 dark:text-sky-100 font-bold text-base mt-3 mb-2.5">
              DASS-21 Trend
            </Text>
            {dass21.length === 0 ? (
              <View className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
                <Text className="text-slate-400 dark:text-slate-400 text-xs text-center">
                  No DASS-21 submissions yet.
                </Text>
              </View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="bg-white dark:bg-slate-800 rounded-2xl p-3 border border-slate-200/60 dark:border-slate-700/60 shadow-sm"
              >
                <MultiLineChart
                  xLabels={dass21.map((a) => shortDate(a.completed_at))}
                  series={[
                    {
                      label: "Depression",
                      color: "#38bdf8",
                      points: dass21.map((a) => a.depression_score),
                    },
                    {
                      label: "Anxiety",
                      color: "#f59e0b",
                      points: dass21.map((a) => a.anxiety_score),
                    },
                    {
                      label: "Stress",
                      color: "#ef4444",
                      points: dass21.map((a) => a.stress_score),
                    },
                  ]}
                />
              </ScrollView>
            )}

            {/* PSS-10 Trend */}
            <Text className="text-sky-950 dark:text-sky-100 font-bold text-base mt-5 mb-2.5">
              PSS-10 Trend
            </Text>
            {pss10.length === 0 ? (
              <View className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
                <Text className="text-slate-400 dark:text-slate-400 text-xs text-center">
                  No PSS-10 submissions yet.
                </Text>
              </View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="bg-white dark:bg-slate-800 rounded-2xl p-3 border border-slate-200/60 dark:border-slate-700/60 shadow-sm"
              >
                <MultiLineChart
                  xLabels={pss10.map((a) => shortDate(a.completed_at))}
                  series={[
                    {
                      label: "Perceived Stress",
                      color: "#38bdf8",
                      points: pss10.map((a) => a.total_score),
                    },
                  ]}
                  yMax={40}
                />
              </ScrollView>
            )}

            {/* Self-Care Engagement */}
            <Text className="text-sky-950 dark:text-sky-100 font-bold text-base mt-5 mb-2.5">
              Self-Care Engagement
            </Text>
            {insights.engagement_summary.length === 0 ? (
              <View className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
                <Text className="text-slate-400 dark:text-slate-400 text-xs text-center">
                  No completed self-care tool sessions yet.
                </Text>
              </View>
            ) : (
              <View className="bg-white dark:bg-slate-800 rounded-2xl p-3 border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
                <BarChart
                  data={insights.engagement_summary.map((e) => ({
                    label: TOOL_LABELS[e.tool_type] || e.tool_type,
                    value: e.completed_count,
                  }))}
                />
              </View>
            )}

            {/* Appointments History */}
            <Text className="text-sky-950 dark:text-sky-100 font-bold text-base mt-5 mb-2.5">
              Appointments
            </Text>
            {insights.appointments.length === 0 ? (
              <View className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
                <Text className="text-slate-400 dark:text-slate-400 text-xs text-center">
                  No appointments with this student yet.
                </Text>
              </View>
            ) : (
              insights.appointments.map((a) => (
                <View
                  key={a.id}
                  className="bg-white dark:bg-slate-800 rounded-xl p-3.5 mb-2.5 border border-slate-200/60 dark:border-slate-700/60 shadow-sm"
                >
                  <Text className="text-sky-950 dark:text-slate-100 font-semibold text-sm">
                    {new Date(a.appointment_date).toLocaleDateString()} ·{" "}
                    {new Date(a.appointment_date).toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </Text>
                  <Text className="text-sky-500 dark:text-sky-400 text-xs mt-0.5 capitalize font-medium">
                    {a.status}
                  </Text>
                  {!!a.notes && (
                    <Text className="text-slate-600 dark:text-slate-400 text-xs mt-1.5 leading-relaxed">
                      {a.notes}
                    </Text>
                  )}
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}