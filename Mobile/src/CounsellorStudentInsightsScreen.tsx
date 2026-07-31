import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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
            {/* Header: Student Name + Chat Action */}
            <View className="flex-row items-center justify-between mt-2 mb-6 bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
              <View className="flex-1 mr-3">
                <Text className="text-sky-950 dark:text-sky-100 font-bold text-xl">
                  {insights.student_name}
                </Text>
                <Text className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                  Student Profile & Wellness Insights
                </Text>
              </View>

              {/* 🟢 CHAT BUTTON */}
              <TouchableOpacity
                onPress={() => onNavigate("counsellorChat", { selectedStudentId: studentId })}                activeOpacity={0.8}
                className="bg-sky-500 hover:bg-sky-600 px-4 py-2.5 rounded-xl shadow-sm flex-row items-center justify-center"
              >
                <Text className="text-white font-semibold text-xs">
                  💬 Chat
                </Text>
              </TouchableOpacity>
            </View>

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