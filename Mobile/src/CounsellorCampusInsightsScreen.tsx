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
import BarChart from "./BarChart";
import StatCard from "./StatCard";
import { Page, UserProfile } from "./types";
import { fetchCampusInsights, ApiCampusInsights } from "./api";

interface CounsellorCampusInsightsScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

function round1(n: number | null): number {
  return n === null ? 0 : Math.round(n * 10) / 10;
}

export default function CounsellorCampusInsightsScreen({
  user,
  onOpenMenu,
  onNavigate,
  onBack,
}: CounsellorCampusInsightsScreenProps) {
  const [data, setData] = useState<ApiCampusInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const d = await fetchCampusInsights();
        setData(d);
      } catch (e: any) {
        setError(e?.message || "Failed to load campus insights.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const anonRow = data?.screening_by_anonymity.find((r) => r.user__is_anonymous_mode);
  const namedRow = data?.screening_by_anonymity.find((r) => !r.user__is_anonymous_mode);

  return (
    <SafeAreaView className="flex-1 bg-slate-200 dark:bg-slate-900" edges={["top", "bottom"]}>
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
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} className="my-2 self-start">
          <Text className="text-slate-600 dark:text-sky-300 font-medium text-sm">← Back</Text>
        </TouchableOpacity>

        <Text className="text-2xl font-bold text-sky-950 dark:text-sky-100 text-center mt-2">
          Campus Insights
        </Text>

        <Text className="text-xs text-slate-600 dark:text-slate-400 text-center mt-2 mb-4 leading-relaxed">
          Aggregate trends across the whole student body -- no individual is identifiable here.
        </Text>

        {loading && <ActivityIndicator color="#38bdf8" className="mt-6" size="large" />}

        {!loading && error && (
          <Text className="text-red-500 dark:text-red-400 text-sm text-center mt-6">
            {error}
          </Text>
        )}

        {!loading && data && (
          <>
            <Text className="text-base font-bold text-sky-950 dark:text-sky-100 mt-5 mb-2.5">
              Campus DASS-21 Averages
            </Text>

            <View className="bg-white dark:bg-slate-800 rounded-2xl p-3 shadow-sm border border-slate-100 dark:border-slate-700/60">
              <BarChart
                data={[
                  {
                    label: "Depression",
                    value: round1(data.dass21_campus_averages.depression_avg),
                    color: "#0284c7",
                  },
                  {
                    label: "Anxiety",
                    value: round1(data.dass21_campus_averages.anxiety_avg),
                    color: "#f59e0b",
                  },
                  {
                    label: "Stress",
                    value: round1(data.dass21_campus_averages.stress_avg),
                    color: "#ef4444",
                  },
                ]}
                yMax={42}
              />
            </View>

            <Text className="text-base font-bold text-sky-950 dark:text-sky-100 mt-5">
              Screening: Anonymous vs Named
            </Text>

            <Text className="text-xs text-slate-500 dark:text-slate-400 mb-2.5 leading-tight">
              Helps spot if students seeking help anonymously are presenting higher distress.
            </Text>

            <View className="flex-row gap-3">
              <View className="flex-1">
                <StatCard
                  label="Anonymous submissions"
                  value={anonRow?.submission_count ?? 0}
                  sublabel={`avg stress ${round1(anonRow?.avg_stress ?? null)}`}
                />
              </View>
              <View className="flex-1">
                <StatCard
                  label="Named submissions"
                  value={namedRow?.submission_count ?? 0}
                  sublabel={`avg stress ${round1(namedRow?.avg_stress ?? null)}`}
                />
              </View>
            </View>

            <Text className="text-base font-bold text-sky-950 dark:text-sky-100 mt-5 mb-2.5">
              Most-Viewed Resources
            </Text>

            {data.top_resources.length === 0 ? (
              <Text className="text-slate-500 dark:text-slate-400 text-xs">
                No resource views logged yet.
              </Text>
            ) : (
              data.top_resources.map((r) => (
                <View
                  key={r.content__title}
                  className="flex-row justify-between items-center bg-white dark:bg-slate-800 rounded-xl px-4 py-3 mb-2 shadow-sm border border-slate-100 dark:border-slate-700/60"
                >
                  <Text
                    className="text-sky-950 dark:text-slate-100 font-semibold text-xs flex-1 mr-2"
                    numberOfLines={2}
                  >
                    {r.content__title}
                  </Text>
                  <Text className="text-sky-600 dark:text-sky-400 font-semibold text-xs">
                    {r.view_count} views
                  </Text>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}