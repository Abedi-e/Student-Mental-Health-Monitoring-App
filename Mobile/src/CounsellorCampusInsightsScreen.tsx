import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, SafeAreaView, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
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

export default function CounsellorCampusInsightsScreen({ user, onOpenMenu, onNavigate, onBack }: CounsellorCampusInsightsScreenProps) {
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
    <SafeAreaView style={styles.safeArea}>
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => {}} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Campus Insights</Text>
        <Text style={styles.subtitle}>Aggregate trends across the whole student body -- no individual is identifiable here.</Text>

        {loading && <ActivityIndicator color="#5dade2" style={{ marginTop: 24 }} />}
        {!loading && error && <Text style={styles.errorText}>{error}</Text>}

        {!loading && data && (
          <>
            <Text style={styles.sectionTitle}>Campus DASS-21 Averages</Text>
            <View style={styles.chartCard}>
              <BarChart
                data={[
                  { label: "Depression", value: round1(data.dass21_campus_averages.depression_avg), color: "#5dade2" },
                  { label: "Anxiety", value: round1(data.dass21_campus_averages.anxiety_avg), color: "#f0a830" },
                  { label: "Stress", value: round1(data.dass21_campus_averages.stress_avg), color: "#ef4444" },
                ]}
                yMax={42}
              />
            </View>

            <Text style={styles.sectionTitle}>Screening: Anonymous vs Named</Text>
            <Text style={styles.helperText}>Helps spot if students seeking help anonymously are presenting higher distress.</Text>
            <View style={styles.statRow}>
              <StatCard label="Anonymous submissions" value={anonRow?.submission_count ?? 0} sublabel={`avg stress ${round1(anonRow?.avg_stress ?? null)}`} />
              <StatCard label="Named submissions" value={namedRow?.submission_count ?? 0} sublabel={`avg stress ${round1(namedRow?.avg_stress ?? null)}`} />
            </View>

            <Text style={styles.sectionTitle}>Most-Viewed Resources</Text>
            {data.top_resources.length === 0 ? (
              <Text style={styles.emptyText}>No resource views logged yet.</Text>
            ) : (
              data.top_resources.map((r) => (
                <View key={r.content__title} style={styles.resourceRow}>
                  <Text style={styles.resourceTitle}>{r.content__title}</Text>
                  <Text style={styles.resourceCount}>{r.view_count} views</Text>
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
  backButton: { marginBottom: 8, marginTop: 8 },
  backText: { color: "#4a5a6a", fontWeight: "500", fontSize: 14 },
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginTop: 8 },
  subtitle: { color: "#4a5a6a", fontSize: 13, textAlign: "center", marginTop: 8, marginBottom: 16, lineHeight: 18 },
  sectionTitle: { color: "#1b4965", fontWeight: "700", fontSize: 16, marginTop: 20, marginBottom: 10 },
  helperText: { color: "#8a96a3", fontSize: 12, marginBottom: 10, lineHeight: 16 },
  errorText: { color: "#ef4444", fontSize: 14, textAlign: "center", marginTop: 24 },
  emptyText: { color: "#8a96a3", fontSize: 13 },
  chartCard: { backgroundColor: "#ffffff", borderRadius: 16, padding: 12, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  statRow: { flexDirection: "row", gap: 12 },
  resourceRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "#ffffff", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 8, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  resourceTitle: { color: "#1b4965", fontWeight: "600", fontSize: 13, flex: 1, marginRight: 8 },
  resourceCount: { color: "#5dade2", fontWeight: "600", fontSize: 12 },
});