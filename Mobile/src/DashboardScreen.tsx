import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, StyleSheet, Alert } from "react-native";
import AppHeader from "./AppHeader";
import { Page } from "./types";
import { fetchMoodHistory, logMood } from "./api";

// onOpenMenu now comes from App.tsx (lifted there so every screen shares one
// SideMenu instance). userName/onLogout kept exactly as your original signature.
interface DashboardScreenProps {
  userName: string;
  onLogout: () => void;
  onNavigate: (page: Page) => void;
  onOpenMenu: () => void;
}

const MOODS = ["😄", "🙂", "😐", "😟", "😭"];

const QUICK_ACTIONS: { label: string; page: Page }[] = [
  { label: "Start assessment", page: "startAssessment" },
  { label: "Wellness tools", page: "wellnessTools" },
  { label: "Talk to Counsellor", page: "counsellorList" },
  { label: "Book appointment", page: "bookAppointment" },
];

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function DashboardScreen({ userName, onLogout, onNavigate, onOpenMenu }: DashboardScreenProps) {
  const [selectedMood, setSelectedMood] = useState<number | null>(null);
  const [savingMood, setSavingMood] = useState(false);

  // Loads today's mood from the real backend, if it's already been logged
  // today (e.g. the person checked in earlier, then reopened the app).
  useEffect(() => {
    (async () => {
      try {
        const history = await fetchMoodHistory();
        const todaysEntry = history.find((h) => h.entry_date === todayISO());
        if (todaysEntry) setSelectedMood(todaysEntry.mood_index);
      } catch (e) {
        // Not fatal -- e.g. offline, or backend not reachable yet. The
        // mood card just starts with nothing selected in that case.
        console.warn("Failed to load mood history", e);
      }
    })();
  }, []);

  const handleSelectMood = async (index: number) => {
    setSelectedMood(index); // optimistic -- feels instant even on a slow connection
    setSavingMood(true);
    try {
      await logMood(index);
    } catch (e: any) {
      console.warn("Failed to save mood entry", e);
      Alert.alert("Couldn't save your mood", e?.message || "Check your connection and try again.");
    } finally {
      setSavingMood(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader userName={userName} onMenuPress={onOpenMenu} onAvatarPress={() => onNavigate("profile")} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <Text style={styles.heading}>Hello Friend</Text>
        <Text style={styles.subheading}>How are you feeling today?</Text>

        <View style={styles.moodCard}>
          <Text style={styles.moodTitle}>Quick Mood Check</Text>
          <Text style={styles.moodSubtitle}>Describe you mood today</Text>
          <View style={styles.moodRow}>
            {MOODS.map((mood, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => handleSelectMood(i)}
                activeOpacity={0.7}
                style={[styles.moodButton, selectedMood === i && styles.moodButtonSelected]}
              >
                <Text style={styles.moodEmoji}>{mood}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {savingMood && <Text style={styles.savingText}>Saving...</Text>}
        </View>

        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          {QUICK_ACTIONS.map((action) => (
            <TouchableOpacity key={action.page} onPress={() => onNavigate(action.page)} activeOpacity={0.8} style={styles.actionCard}>
              <Text style={styles.actionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.tipCard}>
          <Text style={styles.tipTitle}>Today's Wellness Tip</Text>
          <Text style={styles.tipBody}>Take a short break and focus on your breathing</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#dcdcdc" },
  scrollView: { paddingHorizontal: 20 },
  scrollContent: { paddingBottom: 48 },
  heading: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginTop: 16 },
  subheading: { color: "#4a5a6a", fontSize: 16, textAlign: "center", marginTop: 8, marginBottom: 24 },
  moodCard: { backgroundColor: "#ffffff", borderRadius: 24, paddingHorizontal: 24, paddingVertical: 24, alignItems: "center", shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  moodTitle: { color: "#1b4965", fontWeight: "600", fontSize: 18 },
  moodSubtitle: { color: "#4a5a6a", fontSize: 14, marginTop: 8, marginBottom: 16 },
  moodRow: { flexDirection: "row", gap: 12 },
  moodButton: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  moodButtonSelected: { backgroundColor: "rgba(93,173,226,0.2)" },
  moodEmoji: { fontSize: 24 },
  savingText: { color: "#8a96a3", fontSize: 12, marginTop: 10 },
  sectionTitle: { color: "#1b4965", fontWeight: "600", fontSize: 20, textAlign: "center", marginTop: 32, marginBottom: 16 },
  actionsGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  actionCard: { width: "48%", backgroundColor: "#ffffff", borderRadius: 16, padding: 20, marginBottom: 16, minHeight: 90, justifyContent: "center", shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  actionLabel: { color: "#1b4965", fontWeight: "600", fontSize: 14, textAlign: "center" },
  tipCard: { backgroundColor: "#7fdcb5", borderRadius: 24, paddingHorizontal: 24, paddingVertical: 24, alignItems: "center", marginTop: 8 },
  tipTitle: { color: "#1b4965", fontWeight: "700", fontSize: 18, marginBottom: 12 },
  tipBody: { color: "#1b4965", fontSize: 14, textAlign: "center", lineHeight: 20 },
});