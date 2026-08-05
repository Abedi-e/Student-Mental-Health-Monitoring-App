import React, { useState, useCallback } from "react";
import { View, Text, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import AppHeader from "./AppHeader";
import MultiLineChart from "./MultiLineChart";
import BarChart from "./BarChart";
import StatCard from "./StatCard";
import { Page, UserProfile } from "./types";
import { fetchAdminDashboard, ApiAdminDashboard } from "./api";

interface AdminDashboardScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
}

// Helper to format ISO week/date strings without timezone offsets
function shortWeek(iso: string): string {
  if (!iso) return "";
  const parts = iso.split("T")[0].split("-");
  if (parts.length < 3) return iso;

  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  return (months[monthIdx] || "") + " " + day;
}

const TOOL_LABELS: Record<string, string> = {
  breathing: "Breathing",
  relaxation: "Relaxation",
  music: "Calming Music",
  journal: "Journaling",
};

export default function AdminDashboardScreen({ user, onOpenMenu, onNavigate }: AdminDashboardScreenProps) {
  const [data, setData] = useState<ApiAdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    setError(null);

    try {
      const d = await fetchAdminDashboard();
      setData(d);
    } catch (e: any) {
      if (!isSilent) setError(e?.message || "Failed to load the dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();

      const intervalId = setInterval(() => {
        loadDashboard(true);
      }, 10000);

      return () => clearInterval(intervalId);
    }, [loadDashboard])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadDashboard(true);
  }, [loadDashboard]);

  // --- PDF GENERATION GENERATOR ---
  const handleExportPDF = async () => {
    if (!data) return;
    setExportingPdf(true);

    try {
      // 1. Build Mood Trend Table Rows
      const moodRows = (data.mood_trend_by_week || [])
        .map(
          (w) => `
            <tr>
              <td>${shortWeek(w.week)}</td>
              <td><strong>${(w.avg_mood ?? 0).toFixed(1)} / 5</strong></td>
            </tr>`
        )
        .join("");

      // 2. Build Feature Popularity Bars HTML
      const maxFeatureCount = Math.max(
        ...(data.feature_popularity || []).map((f) => f.completed_count),
        1
      );
      const featureRows = (data.feature_popularity || [])
        .map((f) => {
          const label = TOOL_LABELS[f.tool_type] || f.tool_type;
          const pct = Math.round((f.completed_count / maxFeatureCount) * 100);
          return `
            <div style="margin-bottom: 12px;">
              <div style="display:flex; justify-content:space-between; font-size: 13px; margin-bottom: 4px;">
                <span>${label}</span>
                <strong>${f.completed_count} sessions</strong>
              </div>
              <div style="background-color:#f1f5f9; height:12px; border-radius:6px; overflow:hidden;">
                <div style="background-color:#0284c7; width:${pct}%; height:100%;"></div>
              </div>
            </div>`;
        })
        .join("");

      // 3. Build Distress Trend Table Rows
      const distressRows = (data.distress_trend_by_week || [])
        .map(
          (w) => `
            <tr>
              <td>${shortWeek(w.week)}</td>
              <td style="color:#0284c7;">${w.avg_depression ?? 0}</td>
              <td style="color:#d97706;">${w.avg_anxiety ?? 0}</td>
              <td style="color:#dc2626;">${w.avg_stress ?? 0}</td>
            </tr>`
        )
        .join("");

      // 4. Build Counsellor Workload Rows
      const counsellorRows = (data.counsellor_load || [])
        .map(
          (c) => `
            <tr>
              <td><strong>${c.counsellor_name || "Counsellor"}</strong></td>
              <td>${c.total_slots}</td>
              <td>${c.total_appointments}</td>
              <td style="color:#d97706;">${c.upcoming}</td>
              <td style="color:#16a34a;">${c.completed}</td>
              <td style="color:#dc2626;">${c.cancelled}</td>
            </tr>`
        )
        .join("");

      // 5. Complete PDF HTML Document Template
      const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8" />
            <title>Institutional Dashboard Report</title>
            <style>
              body { font-family: Helvetica, Arial, sans-serif; color: #1e293b; padding: 24px; margin: 0; }
              .header { text-align: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 24px; }
              .header h1 { margin: 0; color: #0f172a; font-size: 24px; }
              .header p { margin: 6px 0 0; color: #64748b; font-size: 12px; }
              .section-title { font-size: 16px; font-weight: bold; color: #0369a1; margin-top: 24px; margin-bottom: 12px; border-left: 4px solid #0284c7; padding-left: 8px; }
              table { width: 100%; border-collapse: collapse; margin-top: 8px; margin-bottom: 16px; font-size: 13px; }
              th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
              th { background-color: #f8fafc; color: #475569; font-weight: 600; }
              .grid { display: flex; gap: 16px; margin-bottom: 16px; }
              .card { flex: 1; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; text-align: center; }
              .card-val { font-size: 22px; font-weight: bold; color: #0f172a; margin-top: 4px; }
              .card-lbl { font-size: 11px; color: #64748b; text-transform: uppercase; }
              .footer { margin-top: 40px; text-align: center; font-size: 10px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 12px; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>Institutional Wellness Report</h1>
              <p>Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
              <p>Confidential & Aggregate Metric Analytics — No Personal Identifiers</p>
            </div>

            <!-- PRIVACY & ENGAGEMENT STATS -->
            <div class="section-title">Privacy & Platform Engagement</div>
            <div class="grid">
              <div class="card">
                <div class="card-lbl">Anonymous Students</div>
                <div class="card-val">${data.anonymous_vs_named.anonymous}</div>
              </div>
              <div class="card">
                <div class="card-lbl">Named Students</div>
                <div class="card-val">${data.anonymous_vs_named.named}</div>
              </div>
            </div>

            <!-- CAMPUS MOOD TREND -->
            <div class="section-title">Campus Mood Index Trend</div>
            ${
              moodRows
                ? `<table><thead><tr><th>Week</th><th>Average Mood Index</th></tr></thead><tbody>${moodRows}</tbody></table>`
                : `<p style="font-size:12px; color:#64748b;">No mood check-ins logged yet.</p>`
            }

            <!-- FEATURE POPULARITY BAR CHART -->
            <div class="section-title">Feature Popularity & Usage</div>
            ${featureRows || `<p style="font-size:12px; color:#64748b;">No tool usage logged yet.</p>`}

            <!-- DISTRESS TREND -->
            <div class="section-title">Campus Distress Trend (DASS-21 Averages)</div>
            ${
              distressRows
                ? `<table><thead><tr><th>Week</th><th>Depression Avg</th><th>Anxiety Avg</th><th>Stress Avg</th></tr></thead><tbody>${distressRows}</tbody></table>`
                : `<p style="font-size:12px; color:#64748b;">Not enough assessment data yet.</p>`
            }

            <!-- COUNSELLOR WORKLOAD -->
            <div class="section-title">Counsellor Workload & Activity</div>
            ${
              counsellorRows
                ? `<table><thead><tr><th>Counsellor</th><th>Slots</th><th>Total Appts</th><th>Upcoming</th><th>Completed</th><th>Cancelled</th></tr></thead><tbody>${counsellorRows}</tbody></table>`
                : `<p style="font-size:12px; color:#64748b;">No active counsellors found.</p>`
            }

            <div class="footer">
              End of Institutional Report — System Generated
            </div>
          </body>
        </html>
      `;

      // 6. Generate PDF File
      const { uri } = await Print.printToFileAsync({ html: htmlContent });

      // 7. Trigger System Share / Print Dialog
      await Sharing.shareAsync(uri, {
        UTI: ".pdf",
        mimeType: "application/pdf",
        dialogTitle: "Export Institutional Report PDF",
      });
    } catch (err: any) {
      Alert.alert("Export Error", err?.message || "Could not generate PDF report.");
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-900">
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => {}} />
      <ScrollView
        className="px-6"
        contentContainerStyle={{ paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#5dade2" />
        }
      >
        <Text className="text-cyan-200 font-bold text-2xl text-center mt-4">
          Institutional Dashboard
        </Text>
        <Text className="text-slate-400 text-xs text-center mt-2 mb-4 leading-5">
          Aggregate, operational metrics updated live. No individual identities anywhere on this screen.
        </Text>

        {/* --- PRINT / EXPORT PDF BUTTON --- */}
        {!loading && data && (
          <TouchableOpacity
            onPress={handleExportPDF}
            disabled={exportingPdf}
            className="bg-cyan-600 active:bg-cyan-700 py-3 px-4 rounded-xl flex-row justify-center items-center mb-2 shadow-sm"
          >
            {exportingPdf ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text className="text-white font-bold text-sm">
                📄 Export PDF Report
              </Text>
            )}
          </TouchableOpacity>
        )}

        {loading && !refreshing && <ActivityIndicator color="#5dade2" className="mt-6" />}
        {!loading && error && <Text className="text-red-500 text-sm text-center mt-6">{error}</Text>}

        {!loading && data && (
          <>
            {/* --- OVERALL MOOD TRACKER CHART --- */}
            <Text className="text-cyan-200 font-bold text-base mt-5 mb-2.5">
              Overall Campus Mood Index
            </Text>
            {!data.mood_trend_by_week || data.mood_trend_by_week.length === 0 ? (
              <Text className="text-slate-500 text-xs">No mood check-ins logged yet.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="bg-slate-800 rounded-2xl p-3 shadow-sm">
                <MultiLineChart
                  xLabels={data.mood_trend_by_week.map((w) => shortWeek(w.week))}
                  series={[
                    {
                      label: "Avg Mood Rating",
                      color: "#10b981", // Emerald Green
                      points: data.mood_trend_by_week.map((w) => w.avg_mood ?? 0),
                    },
                  ]}
                />
              </ScrollView>
            )}

            {/* --- REAL-TIME FEATURE POPULARITY --- */}
            <View className="flex-row items-center justify-between mt-5 mb-2.5">
              <Text className="text-cyan-200 font-bold text-base">
                Feature Popularity
              </Text>
              <Text className="text-emerald-400 text-[10px] font-semibold uppercase tracking-wider">
                ● Live Updates
              </Text>
            </View>

            {!data.feature_popularity || data.feature_popularity.length === 0 ? (
              <Text className="text-slate-500 text-xs">
                No completed wellness-tool sessions logged yet.
              </Text>
            ) : (
              <View className="bg-slate-800 rounded-2xl p-3 shadow-sm">
                <BarChart
                  data={data.feature_popularity.map((f) => ({
                    label: TOOL_LABELS[f.tool_type] || f.tool_type,
                    value: f.completed_count,
                  }))}
                />
              </View>
            )}

            {/* --- DASS-21 DISTRESS TREND CHART --- */}
            <Text className="text-cyan-200 font-bold text-base mt-5 mb-2.5">
              Campus Distress Trend (Weekly - DASS-21)
            </Text>
            {!data.distress_trend_by_week || data.distress_trend_by_week.length === 0 ? (
              <Text className="text-slate-500 text-xs">Not enough assessment data yet.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="bg-slate-800 rounded-2xl p-3 shadow-sm">
                <MultiLineChart
                  xLabels={data.distress_trend_by_week.map((w) => shortWeek(w.week))}
                  series={[
                    {
                      label: "Depression",
                      color: "#5dade2",
                      points: data.distress_trend_by_week.map((w) => w.avg_depression ?? 0),
                    },
                    {
                      label: "Anxiety",
                      color: "#f0a830",
                      points: data.distress_trend_by_week.map((w) => w.avg_anxiety ?? 0),
                    },
                    {
                      label: "Stress",
                      color: "#ef4444",
                      points: data.distress_trend_by_week.map((w) => w.avg_stress ?? 0),
                    },
                  ]}
                />
              </ScrollView>
            )}

            {/* --- COUNSELLOR WORKLOAD & LOAD METRICS --- */}
            <Text className="text-cyan-200 font-bold text-base mt-5 mb-2.5">
              Counsellor Workload & Activity
            </Text>
            {!data.counsellor_load || data.counsellor_load.length === 0 ? (
              <Text className="text-slate-500 text-xs">No approved counsellors active.</Text>
            ) : (
              <View className="gap-3">
                {data.counsellor_load.map((c, idx) => (
                  <View
                    key={idx}
                    className="bg-slate-800 rounded-2xl p-4 shadow-sm border border-slate-700/50"
                  >
                    <View className="flex-row justify-between items-center mb-3">
                      <Text className="text-slate-100 font-bold text-sm">
                        {c.counsellor_name || "Counsellor"}
                      </Text>
                      <View className="bg-cyan-500/10 px-2.5 py-1 rounded-full border border-cyan-500/20">
                        <Text className="text-cyan-300 text-[10px] font-semibold">
                          {c.total_slots} Slots
                        </Text>
                      </View>
                    </View>

                    <View className="flex-row justify-between pt-2 border-t border-slate-700/40">
                      <View className="items-center flex-1">
                        <Text className="text-slate-400 text-[10px] uppercase font-semibold">Total</Text>
                        <Text className="text-slate-200 font-bold text-base mt-0.5">{c.total_appointments}</Text>
                      </View>

                      <View className="items-center flex-1 border-x border-slate-700/30">
                        <Text className="text-slate-400 text-[10px] uppercase font-semibold">Upcoming</Text>
                        <Text className="text-amber-400 font-bold text-base mt-0.5">{c.upcoming}</Text>
                      </View>

                      <View className="items-center flex-1 border-r border-slate-700/30">
                        <Text className="text-slate-400 text-[10px] uppercase font-semibold">Completed</Text>
                        <Text className="text-emerald-400 font-bold text-base mt-0.5">{c.completed}</Text>
                      </View>

                      <View className="items-center flex-1">
                        <Text className="text-slate-400 text-[10px] uppercase font-semibold">Cancelled</Text>
                        <Text className="text-rose-400 font-bold text-base mt-0.5">{c.cancelled}</Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* --- DYNAMIC PRIVACY ENGAGEMENT --- */}
            <Text className="text-cyan-200 font-bold text-base mt-5 mb-2.5">
              Privacy Engagement
            </Text>
            <View className="flex-row gap-3">
              <StatCard label="Anonymous students" value={data.anonymous_vs_named.anonymous} />
              <StatCard label="Named students" value={data.anonymous_vs_named.named} />
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}