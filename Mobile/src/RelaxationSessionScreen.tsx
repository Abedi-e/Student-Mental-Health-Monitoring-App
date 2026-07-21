import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";

interface RelaxationSessionScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
  onSessionComplete: () => void;
}

const DURATION_MINUTES = 10;

export default function RelaxationSessionScreen({ user, onOpenMenu, onNavigate, onBack, onSessionComplete }: RelaxationSessionScreenProps) {
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(DURATION_MINUTES * 60);

  useEffect(() => {
    if (!running) return;
    if (secondsLeft <= 0) {
      setRunning(false);
      onSessionComplete();
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [running, secondsLeft]);

  const formatTime = (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const handlePause = () => setRunning(false);

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => onNavigate("profile")} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <LinearGradient colors={["#5b7fc4", "#2e4a8f"]} style={styles.iconCard}>
          <Text style={styles.iconEmoji}>🧘</Text>
        </LinearGradient>

        <Text style={styles.title}>Guided relaxation</Text>
        <Text style={styles.subtitle}>Follow a guided session to relax your mind and body.</Text>

        <View style={styles.durationCard}>
          <Text style={styles.durationLabel}>⏱ Duration</Text>
          <Text style={styles.durationValue}>{running ? formatTime(secondsLeft) : `${DURATION_MINUTES} Minutes`}</Text>
        </View>

        <TouchableOpacity onPress={() => setRunning(true)} activeOpacity={0.85} disabled={running} style={[styles.startButton, running && styles.startButtonDisabled]}>
          <Text style={styles.startText}>{running ? "Session in progress..." : "Start Session"}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handlePause} activeOpacity={0.85} style={styles.pauseButton}>
          <Text style={styles.pauseText}>Pause</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#eef7f2" },
  scrollView: { paddingHorizontal: 24 },
  scrollContent: { paddingBottom: 48 },
  backButton: { marginBottom: 8, marginTop: 8 },
  backText: { color: "#4a5a6a", fontWeight: "500", fontSize: 14 },
  iconCard: { width: 112, height: 112, borderRadius: 24, alignItems: "center", justifyContent: "center", alignSelf: "center", marginTop: 24, marginBottom: 24 },
  iconEmoji: { fontSize: 48 },
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center" },
  subtitle: { color: "#4a5a6a", fontSize: 14, textAlign: "center", marginTop: 8, marginBottom: 24, lineHeight: 20 },
  durationCard: { backgroundColor: "#e5e7eb", borderRadius: 16, paddingHorizontal: 24, paddingVertical: 20, alignItems: "center", alignSelf: "center", marginBottom: 24, minWidth: 200 },
  durationLabel: { color: "#1b4965", fontWeight: "500", fontSize: 16 },
  durationValue: { color: "#1b4965", fontWeight: "500", fontSize: 16, marginTop: 4 },
  startButton: { backgroundColor: "#5dade2", borderRadius: 24, paddingVertical: 16, alignItems: "center", marginBottom: 12 },
  startButtonDisabled: { backgroundColor: "#a9cce3" },
  startText: { color: "#ffffff", fontWeight: "600", fontSize: 16 },
  pauseButton: { backgroundColor: "#ffffff", borderRadius: 24, paddingVertical: 16, alignItems: "center", shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  pauseText: { color: "#1b4965", fontWeight: "600", fontSize: 16 },
});