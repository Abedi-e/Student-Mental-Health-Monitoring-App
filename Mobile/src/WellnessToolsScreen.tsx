import React from "react";
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, StyleSheet } from "react-native";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";

interface WellnessToolsScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

const TOOLS: { title: string; desc: string; page: Page }[] = [
  { title: "Breathing exercise", desc: "Follow guided breathing patterns to relax and reduce stress.", page: "breathingExercise" },
  { title: "Calming music", desc: "Listen to calming sounds and peaceful music.", page: "calmingMusic" },
  { title: "Relaxation session", desc: "Short guided exercises for emotional relaxation.", page: "relaxationSession" },
  { title: "Wellness Resources", desc: "Helpful self-care tips and emotional support resources.", page: "wellnessResources" },
];

export default function WellnessToolsScreen({ user, onOpenMenu, onNavigate, onBack }: WellnessToolsScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => onNavigate("profile")} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Take a moment</Text>
        <Text style={styles.subtitle}>Breathe, relax and take care of yourself</Text>

        {TOOLS.map((tool) => (
          <View key={tool.page} style={styles.toolCard}>
            <Text style={styles.toolTitle}>{tool.title}</Text>
            <Text style={styles.toolDesc}>{tool.desc}</Text>
            <TouchableOpacity onPress={() => onNavigate(tool.page)} activeOpacity={0.85} style={styles.startButton}>
              <Text style={styles.startText}>Start</Text>
            </TouchableOpacity>
          </View>
        ))}

        <View style={styles.tipCard}>
          <Text style={styles.tipTitle}>Wellness tip</Text>
          <Text style={styles.tipBody}>Take short breaks during study sessions to reduce fatigue</Text>
        </View>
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
  toolCard: { backgroundColor: "#ffffff", borderRadius: 24, paddingHorizontal: 24, paddingVertical: 24, alignItems: "center", marginBottom: 16, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  toolTitle: { color: "#1b4965", fontWeight: "600", fontSize: 18, marginBottom: 8 },
  toolDesc: { color: "#4a5a6a", fontSize: 14, textAlign: "center", marginBottom: 16, lineHeight: 20 },
  startButton: { backgroundColor: "#5dade2", borderRadius: 24, paddingHorizontal: 40, paddingVertical: 12 },
  startText: { color: "#ffffff", fontWeight: "600", fontSize: 14 },
  tipCard: { backgroundColor: "#d6eaf8", borderRadius: 24, paddingHorizontal: 24, paddingVertical: 24, alignItems: "center" },
  tipTitle: { color: "#1b4965", fontWeight: "600", fontSize: 16, marginBottom: 8 },
  tipBody: { color: "#4a5a6a", fontSize: 14, textAlign: "center", lineHeight: 20 },
});