import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, SafeAreaView, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";
import { fetchMyAppointmentsAsCounsellor, ApiAppointment } from "./api";

interface CounsellorAppointmentsScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

const STATUS_COLORS: Record<string, string> = { upcoming: "#5dade2", completed: "#22c55e", cancelled: "#9ca3af" };

export default function CounsellorAppointmentsScreen({ user, onOpenMenu, onNavigate, onBack }: CounsellorAppointmentsScreenProps) {
  const [appointments, setAppointments] = useState<ApiAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchMyAppointmentsAsCounsellor();
        setAppointments(data);
      } catch (e: any) {
        setError(e?.message || "Failed to load your appointments.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => {}} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>My Appointments</Text>

        {loading && <ActivityIndicator color="#5dade2" style={{ marginTop: 24 }} />}
        {!loading && error && <Text style={styles.errorText}>{error}</Text>}
        {!loading && !error && appointments.length === 0 && <Text style={styles.emptyText}>No appointments booked with you yet.</Text>}

        {!loading &&
          !error &&
          appointments.map((a) => (
            <View key={a.id} style={styles.card}>
              <Text style={styles.studentName}>{a.student_name}</Text>
              <Text style={styles.dateTime}>
                {new Date(a.appointment_date).toLocaleDateString()} ·{" "}
                {new Date(a.appointment_date).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
              </Text>
              <Text style={[styles.status, { color: STATUS_COLORS[a.status] || "#4a5a6a" }]}>{a.status}</Text>
              {!!a.notes && <Text style={styles.notes}>{a.notes}</Text>}
            </View>
          ))}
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
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginTop: 8, marginBottom: 20 },
  errorText: { color: "#ef4444", fontSize: 14, textAlign: "center", marginTop: 24 },
  emptyText: { color: "#8a96a3", fontSize: 13, textAlign: "center", marginTop: 24 },
  card: { backgroundColor: "#ffffff", borderRadius: 16, padding: 16, marginBottom: 12, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  studentName: { color: "#1b4965", fontWeight: "700", fontSize: 15 },
  dateTime: { color: "#4a5a6a", fontSize: 13, marginTop: 4 },
  status: { fontSize: 12, fontWeight: "600", marginTop: 4, textTransform: "capitalize" },
  notes: { color: "#8a96a3", fontSize: 12, marginTop: 6 },
});