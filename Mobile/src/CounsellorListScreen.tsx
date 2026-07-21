import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, StyleSheet, ActivityIndicator } from "react-native";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";
import { fetchCounsellors, ApiCounsellor } from "./api";

interface CounsellorListScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
  onSelectCounsellor: (counsellor: ApiCounsellor) => void;
}

function initialsOf(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export default function CounsellorListScreen({ user, onOpenMenu, onNavigate, onBack, onSelectCounsellor }: CounsellorListScreenProps) {
  const [counsellors, setCounsellors] = useState<ApiCounsellor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchCounsellors();
        setCounsellors(data);
      } catch (e: any) {
        setError(e?.message || "Failed to load counsellors.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => onNavigate("profile")} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Talk to a Counsellor</Text>
        <Text style={styles.subtitle}>Choose who you'd like to chat with.</Text>

        {loading && <ActivityIndicator color="#5dade2" style={{ marginTop: 24 }} />}

        {!loading && error && <Text style={styles.errorText}>{error}</Text>}

        {!loading && !error && counsellors.length === 0 && (
          <Text style={styles.emptyText}>No counsellors are available right now. Please check back later.</Text>
        )}

        {!loading &&
          !error &&
          counsellors.map((c) => (
            <TouchableOpacity key={c.id} onPress={() => onSelectCounsellor(c)} activeOpacity={0.8} style={styles.card}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initialsOf(c.name)}</Text>
              </View>
              <View style={styles.info}>
                <Text style={styles.name}>{c.name}</Text>
                {!!c.specialization && <Text style={styles.specialty}>{c.specialization}</Text>}
                <View style={styles.statusRow}>
                  <View style={[styles.dot, { backgroundColor: c.is_available ? "#22c55e" : "#9ca3af" }]} />
                  <Text style={[styles.statusText, { color: c.is_available ? "#22c55e" : "#9ca3af" }]}>
                    {c.is_available ? "Available" : "Currently unavailable"}
                  </Text>
                </View>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#dcdcdc" },
  centerFill: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 },
  backButtonAbsolute: { position: "absolute", top: 8, left: 0 },
  guardTitle: { color: "#1b4965", fontWeight: "700", fontSize: 20, marginBottom: 10, textAlign: "center" },
  scrollView: { paddingHorizontal: 24 },
  scrollContent: { paddingBottom: 48 },
  backButton: { marginBottom: 8, marginTop: 8 },
  backText: { color: "#4a5a6a", fontWeight: "500", fontSize: 14 },
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginTop: 8 },
  subtitle: { color: "#4a5a6a", fontSize: 14, textAlign: "center", marginTop: 8, marginBottom: 24 },
  errorText: { color: "#ef4444", fontSize: 14, textAlign: "center", marginTop: 24 },
  emptyText: { color: "#4a5a6a", fontSize: 14, textAlign: "center", marginTop: 24, lineHeight: 20 },
  card: { flexDirection: "row", alignItems: "center", backgroundColor: "#ffffff", borderRadius: 18, paddingHorizontal: 16, paddingVertical: 16, marginBottom: 14, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#5dade2", alignItems: "center", justifyContent: "center", marginRight: 14 },
  avatarText: { color: "#ffffff", fontWeight: "700", fontSize: 14 },
  info: { flex: 1 },
  name: { color: "#1b4965", fontWeight: "700", fontSize: 16 },
  specialty: { color: "#4a5a6a", fontSize: 13, marginTop: 2 },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
  statusText: { fontSize: 12, fontWeight: "600" },
  chevron: { color: "#4a5a6a", fontSize: 22 },
});