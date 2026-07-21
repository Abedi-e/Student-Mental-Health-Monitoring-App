import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, StyleSheet, ActivityIndicator } from "react-native";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";
import { fetchMyStudents, ApiUser } from "./api";

interface CounsellorStudentListScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
  onSelectStudent: (student: ApiUser) => void;
}

function initialsOf(name: string): string {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

export default function CounsellorStudentListScreen({ user, onOpenMenu, onNavigate, onBack, onSelectStudent }: CounsellorStudentListScreenProps) {
  const [students, setStudents] = useState<ApiUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchMyStudents();
        setStudents(data);
      } catch (e: any) {
        setError(e?.message || "Failed to load your students.");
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
        <Text style={styles.title}>My Students</Text>
        <Text style={styles.subtitle}>Students you have an appointment or chat history with.</Text>

        {loading && <ActivityIndicator color="#5dade2" style={{ marginTop: 24 }} />}
        {!loading && error && <Text style={styles.errorText}>{error}</Text>}
        {!loading && !error && students.length === 0 && (
          <Text style={styles.emptyText}>No students yet -- once someone books an appointment or starts a chat with you, they'll show up here.</Text>
        )}

        {!loading &&
          !error &&
          students.map((s) => (
            <TouchableOpacity key={s.id} onPress={() => onSelectStudent(s)} activeOpacity={0.8} style={styles.card}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initialsOf(s.full_name)}</Text>
              </View>
              <Text style={styles.name}>{s.full_name}</Text>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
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
  subtitle: { color: "#4a5a6a", fontSize: 14, textAlign: "center", marginTop: 8, marginBottom: 24 },
  errorText: { color: "#ef4444", fontSize: 14, textAlign: "center", marginTop: 24 },
  emptyText: { color: "#4a5a6a", fontSize: 14, textAlign: "center", marginTop: 24, lineHeight: 20 },
  card: { flexDirection: "row", alignItems: "center", backgroundColor: "#ffffff", borderRadius: 18, paddingHorizontal: 16, paddingVertical: 16, marginBottom: 14, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#1b4965", alignItems: "center", justifyContent: "center", marginRight: 14 },
  avatarText: { color: "#ffffff", fontWeight: "700", fontSize: 13 },
  name: { flex: 1, color: "#1b4965", fontWeight: "700", fontSize: 16 },
  chevron: { color: "#4a5a6a", fontSize: 22 },
});