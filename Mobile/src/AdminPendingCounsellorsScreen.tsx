import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, StyleSheet, ActivityIndicator, Alert } from "react-native";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";
import { fetchPendingCounsellors, approveCounsellor, ApiPendingCounsellor } from "./api";

interface AdminPendingCounsellorsScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

export default function AdminPendingCounsellorsScreen({ user, onOpenMenu, onNavigate, onBack }: AdminPendingCounsellorsScreenProps) {
  const [pending, setPending] = useState<ApiPendingCounsellor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingOnId, setActingOnId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPendingCounsellors();
      setPending(data);
    } catch (e: any) {
      setError(e?.message || "Failed to load pending counsellors.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDecision = async (counsellor: ApiPendingCounsellor, approve: boolean) => {
    setActingOnId(counsellor.id);
    try {
      await approveCounsellor(counsellor.id, approve);
      setPending((prev) => prev.filter((c) => c.id !== counsellor.id));
    } catch (e: any) {
      Alert.alert("Couldn't update", e?.message || "Please try again.");
    } finally {
      setActingOnId(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => {}} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Pending Counsellors</Text>
        <Text style={styles.subtitle}>New counsellor accounts need your approval before students can book or chat with them.</Text>

        {loading && <ActivityIndicator color="#5dade2" style={{ marginTop: 24 }} />}
        {!loading && error && <Text style={styles.errorText}>{error}</Text>}
        {!loading && !error && pending.length === 0 && <Text style={styles.emptyText}>No pending applications right now.</Text>}

        {!loading &&
          !error &&
          pending.map((c) => (
            <View key={c.id} style={styles.card}>
              <Text style={styles.name}>{c.user.full_name}</Text>
              <Text style={styles.email}>{c.user.email}</Text>
              {!!c.specialization && <Text style={styles.specialization}>{c.specialization}</Text>}
              {!!c.bio && <Text style={styles.bio}>{c.bio}</Text>}

              <View style={styles.buttonRow}>
                <TouchableOpacity
                  onPress={() => handleDecision(c, false)}
                  activeOpacity={0.7}
                  disabled={actingOnId === c.id}
                  style={styles.rejectButton}
                >
                  <Text style={styles.rejectText}>Reject</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleDecision(c, true)}
                  activeOpacity={0.7}
                  disabled={actingOnId === c.id}
                  style={styles.approveButton}
                >
                  {actingOnId === c.id ? <ActivityIndicator color="#ffffff" size="small" /> : <Text style={styles.approveText}>Approve</Text>}
                </TouchableOpacity>
              </View>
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
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginTop: 8 },
  subtitle: { color: "#4a5a6a", fontSize: 13, textAlign: "center", marginTop: 8, marginBottom: 20, lineHeight: 18 },
  errorText: { color: "#ef4444", fontSize: 14, textAlign: "center", marginTop: 24 },
  emptyText: { color: "#8a96a3", fontSize: 13, textAlign: "center", marginTop: 24 },
  card: { backgroundColor: "#ffffff", borderRadius: 16, padding: 16, marginBottom: 14, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  name: { color: "#1b4965", fontWeight: "700", fontSize: 16 },
  email: { color: "#4a5a6a", fontSize: 13, marginTop: 2 },
  specialization: { color: "#5dade2", fontWeight: "600", fontSize: 13, marginTop: 8 },
  bio: { color: "#4a5a6a", fontSize: 13, marginTop: 6, lineHeight: 18 },
  buttonRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  rejectButton: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#fdecec", alignItems: "center" },
  rejectText: { color: "#ef4444", fontWeight: "600", fontSize: 14 },
  approveButton: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: "#22c55e", alignItems: "center" },
  approveText: { color: "#ffffff", fontWeight: "600", fontSize: 14 },
});