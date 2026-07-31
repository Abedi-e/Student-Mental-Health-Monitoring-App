import React, { useState, useCallback } from "react";
import { View, Text, ScrollView, RefreshControl, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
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

  // Poll while screen is in focus; pause on navigation blur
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

  return (
    <SafeAreaView className="flex-1 bg-slate-900">
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => {"Profile"}} />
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