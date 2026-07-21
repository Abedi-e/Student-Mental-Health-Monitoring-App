import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, SafeAreaView, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import AppHeader from "./AppHeader";
import MultiLineChart from "./MultiLineChart";
import BarChart from "./BarChart";
import { Page, UserProfile } from "./types";
import { fetchStudentInsights, ApiStudentInsights } from "./api";

interface CounsellorStudentInsightsScreenProps {
  user: UserProfile;
  studentId: string | null;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

function shortDate(iso: string): string {
  const d = new Date(iso);
  return `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()]} ${d.getDate()}`;
}

const TOOL_LABELS: Record<string, string> = { breathing: "Breathing", relaxation: "Relaxation", music: "Calming Music" };

export default function CounsellorStudentInsightsScreen({ user, studentId, onOpenMenu, onNavigate, onBack }: CounsellorStudentInsightsScreenProps) {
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
      <SafeAreaView style={styles.safeArea}>
        <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => {}} />
        <View style={styles.centerFill}>
          <Text style={styles.errorText}>No student selected.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const dass21 = insights?.assessment_history.filter((a) => a.template_key === "dass21").sort((a, b) => a.completed_at.localeCompare(b.completed_at)) || [];
  const pss10 = insights?.assessment_history.filter((a) => a.template_key === "pss10").sort((a, b) => a.completed_at.localeCompare(b.completed_at)) || [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => {}} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        {loading && <ActivityIndicator color="#5dade2" style={{ marginTop: 24 }} />}
        {!loading && error && <Text style={styles.errorText}>{error}</Text>}

        {!loading && insights && (
          <>
            <Text style={styles.title}>{insights.student_name}</Text>

            <Text style={styles.sectionTitle}>DASS-21 Trend</Text>
            {dass21.length === 0 ? (
              <Text style={styles.emptyText}>No DASS-21 submissions yet.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chartCard}>
                <MultiLineChart
                  xLabels={dass21.map((a) => shortDate(a.completed_at))}
                  series={[
                    { label: "Depression", color: "#5dade2", points: dass21.map((a) => a.depression_score) },
                    { label: "Anxiety", color: "#f0a830", points: dass21.map((a) => a.anxiety_score) },
                    { label: "Stress", color: "#ef4444", points: dass21.map((a) => a.stress_score) },
                  ]}
                />
              </ScrollView>
            )}

            <Text style={styles.sectionTitle}>PSS-10 Trend</Text>
            {pss10.length === 0 ? (
              <Text style={styles.emptyText}>No PSS-10 submissions yet.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chartCard}>
                <MultiLineChart
                  xLabels={pss10.map((a) => shortDate(a.completed_at))}
                  series={[{ label: "Perceived Stress", color: "#5dade2", points: pss10.map((a) => a.total_score) }]}
                  yMax={40}
                />
              </ScrollView>
            )}

            <Text style={styles.sectionTitle}>Self-Care Engagement</Text>
            {insights.engagement_summary.length === 0 ? (
              <Text style={styles.emptyText}>No completed self-care tool sessions yet.</Text>
            ) : (
              <View style={styles.chartCard}>
                <BarChart
                  data={insights.engagement_summary.map((e) => ({
                    label: TOOL_LABELS[e.tool_type] || e.tool_type,
                    value: e.completed_count,
                  }))}
                />
              </View>
            )}

            <Text style={styles.sectionTitle}>Appointments</Text>
            {insights.appointments.length === 0 ? (
              <Text style={styles.emptyText}>No appointments with this student yet.</Text>
            ) : (
              insights.appointments.map((a) => (
                <View key={a.id} style={styles.apptCard}>
                  <Text style={styles.apptDate}>
                    {new Date(a.appointment_date).toLocaleDateString()} · {new Date(a.appointment_date).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                  </Text>
                  <Text style={styles.apptStatus}>{a.status}</Text>
                  {!!a.notes && <Text style={styles.apptNotes}>{a.notes}</Text>}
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
  centerFill: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 },
  scrollView: { paddingHorizontal: 24 },
  scrollContent: { paddingBottom: 48 },
  backButton: { marginBottom: 8, marginTop: 8 },
  backText: { color: "#4a5a6a", fontWeight: "500", fontSize: 14 },
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginTop: 8, marginBottom: 16 },
  sectionTitle: { color: "#1b4965", fontWeight: "700", fontSize: 16, marginTop: 20, marginBottom: 10 },
  errorText: { color: "#ef4444", fontSize: 14, textAlign: "center", marginTop: 24 },
  emptyText: { color: "#8a96a3", fontSize: 13 },
  chartCard: { backgroundColor: "#ffffff", borderRadius: 16, padding: 12, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  apptCard: { backgroundColor: "#ffffff", borderRadius: 14, padding: 14, marginBottom: 10, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  apptDate: { color: "#1b4965", fontWeight: "600", fontSize: 14 },
  apptStatus: { color: "#5dade2", fontSize: 12, marginTop: 2, textTransform: "capitalize" },
  apptNotes: { color: "#4a5a6a", fontSize: 13, marginTop: 6 },
});