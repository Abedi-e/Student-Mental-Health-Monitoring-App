import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, SafeAreaView, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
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

function shortWeek(iso: string): string {
  const d = new Date(iso);
  return `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()]} ${d.getDate()}`;
}

function round1(n: number | null): number {
  return n === null ? 0 : Math.round(n * 10) / 10;
}

const TOOL_LABELS: Record<string, string> = { breathing: "Breathing", relaxation: "Relaxation", music: "Calming Music" };

export default function AdminDashboardScreen({ user, onOpenMenu, onNavigate }: AdminDashboardScreenProps) {
  const [data, setData] = useState<ApiAdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const d = await fetchAdminDashboard();
        setData(d);
      } catch (e: any) {
        setError(e?.message || "Failed to load the dashboard.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => {}} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <Text style={styles.title}>Institutional Dashboard</Text>
        <Text style={styles.subtitle}>Aggregate, operational metrics only -- no individual identities anywhere on this screen.</Text>

        {loading && <ActivityIndicator color="#5dade2" style={{ marginTop: 24 }} />}
        {!loading && error && <Text style={styles.errorText}>{error}</Text>}

        {!loading && data && (
          <>
            <Text style={styles.sectionTitle}>Campus Distress Trend (Weekly)</Text>
            {data.distress_trend_by_week.length === 0 ? (
              <Text style={styles.emptyText}>Not enough assessment data yet to chart a trend.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chartCard}>
                <MultiLineChart
                  xLabels={data.distress_trend_by_week.map((w) => shortWeek(w.week))}
                  series={[
                    { label: "Depression", color: "#5dade2", points: data.distress_trend_by_week.map((w) => w.avg_depression) },
                    { label: "Anxiety", color: "#f0a830", points: data.distress_trend_by_week.map((w) => w.avg_anxiety) },
                    { label: "Stress", color: "#ef4444", points: data.distress_trend_by_week.map((w) => w.avg_stress) },
                  ]}
                />
              </ScrollView>
            )}

            <Text style={styles.sectionTitle}>Privacy Engagement</Text>
            <View style={styles.statRow}>
              <StatCard label="Anonymous students" value={data.anonymous_vs_named.anonymous} />
              <StatCard label="Named students" value={data.anonymous_vs_named.named} />
            </View>

            <Text style={styles.sectionTitle}>Feature Popularity</Text>
            {data.feature_popularity.length === 0 ? (
              <Text style={styles.emptyText}>No completed wellness-tool sessions logged yet.</Text>
            ) : (
              <View style={styles.chartCard}>
                <BarChart
                  data={data.feature_popularity.map((f) => ({ label: TOOL_LABELS[f.tool_type] || f.tool_type, value: f.completed_count }))}
                />
              </View>
            )}

            <Text style={styles.sectionTitle}>Counsellor Capacity & Load</Text>
            {data.counsellor_load.length === 0 ? (
              <Text style={styles.emptyText}>No approved counsellors yet.</Text>
            ) : (
              data.counsellor_load.map((c) => (
                <View key={c.counsellor_name} style={styles.counsellorCard}>
                  <Text style={styles.counsellorName}>{c.counsellor_name}</Text>
                  <View style={styles.metricsRow}>
                    <Text style={styles.metric}>
                      <Text style={styles.metricValue}>{c.total_slots}</Text> slots/week
                    </Text>
                    <Text style={styles.metric}>
                      <Text style={styles.metricValue}>{c.total_appointments}</Text> total
                    </Text>
                  </View>
                  <View style={styles.metricsRow}>
                    <Text style={styles.metricSmall}>{c.upcoming} upcoming</Text>
                    <Text style={styles.metricSmall}>{c.completed} completed</Text>
                    <Text style={styles.metricSmall}>{c.cancelled} cancelled</Text>
                  </View>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#dcdcdc" },
  scrollView: { paddingHorizontal: 24 },
  scrollContent: { paddingBottom: 48 },
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginTop: 16 },
  subtitle: { color: "#4a5a6a", fontSize: 13, textAlign: "center", marginTop: 8, marginBottom: 16, lineHeight: 18 },
  sectionTitle: { color: "#1b4965", fontWeight: "700", fontSize: 16, marginTop: 20, marginBottom: 10 },
  errorText: { color: "#ef4444", fontSize: 14, textAlign: "center", marginTop: 24 },
  emptyText: { color: "#8a96a3", fontSize: 13 },
  chartCard: { backgroundColor: "#ffffff", borderRadius: 16, padding: 12, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  statRow: { flexDirection: "row", gap: 12 },
  counsellorCard: { backgroundColor: "#ffffff", borderRadius: 14, padding: 14, marginBottom: 10, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  counsellorName: { color: "#1b4965", fontWeight: "700", fontSize: 14 },
  metricsRow: { flexDirection: "row", gap: 16, marginTop: 6 },
  metric: { color: "#4a5a6a", fontSize: 12 },
  metricValue: { color: "#1b4965", fontWeight: "700", fontSize: 13 },
  metricSmall: { color: "#8a96a3", fontSize: 11 },
});