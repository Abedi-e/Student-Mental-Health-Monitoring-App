import React from "react";
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import AppHeader from "./AppHeader";
import { Page, UserProfile, DEFAULT_STATS } from "./types";

interface ProfileScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onLogout: () => void;
  onBack: () => void;
}

const NAV_ROWS: { label: string; emoji: string; page: Page }[] = [
  { label: "Account Settings", emoji: "⚙️", page: "settings" },
  { label: "Privacy & Security", emoji: "🔒", page: "privacy" },
  { label: "Notifications", emoji: "🔔", page: "notifications" },
  { label: "Help & Support", emoji: "❓", page: "help" },
];

export default function ProfileScreen({ user, onOpenMenu, onNavigate, onLogout, onBack }: ProfileScreenProps) {
  const stats = user.stats || DEFAULT_STATS;

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => {}} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <LinearGradient colors={["#d6eaf8", "#d5f5e3"]} style={styles.gradientCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
          </View>
        </LinearGradient>

        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.role}>{user.role || (user.isAnonymous ? "Guest" : "Student")}</Text>
        <Text style={styles.statusLine}>
          <Text style={styles.statusLabel}>Status: </Text>
          <Text style={styles.statusActive}>Active</Text>
        </Text>
        <Text style={styles.statusLine}>
          <Text style={styles.statusLabel}>Anonymous mode: </Text>
          <Text style={styles.statusValue}>{user.isAnonymous ? "On" : "Off"}</Text>
        </Text>

        <Text style={styles.sectionTitle}>Activity Summary</Text>
        <View style={styles.statsCard}>
          <Text style={styles.statLine}>Assessments: {stats.assessments}</Text>
          <Text style={styles.statLine}>Breathing sessions: {stats.breathingSessions}</Text>
          <Text style={styles.statLine}>Music sessions: {stats.musicSessions}</Text>
        </View>

        {NAV_ROWS.map((row) => (
          <TouchableOpacity key={row.page} onPress={() => onNavigate(row.page)} activeOpacity={0.7} style={styles.navRow}>
            <Text style={styles.navEmoji}>{row.emoji}</Text>
            <Text style={styles.navLabel}>{row.label}</Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity onPress={onLogout} activeOpacity={0.7} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#dcdcdc" },
  scrollView: { paddingHorizontal: 24 },
  scrollContent: { paddingBottom: 48 },
  backButton: { marginTop: 8, marginBottom: 4, alignSelf: "flex-start" },
  backText: { color: "#4a5a6a", fontWeight: "500", fontSize: 14 },
  gradientCard: { width: 128, height: 128, borderRadius: 28, alignItems: "center", justifyContent: "center", alignSelf: "center", marginTop: 8 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: "#5dade2", alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#ffffff", fontWeight: "700", fontSize: 30 },
  name: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginTop: 16 },
  role: { color: "#4a5a6a", fontSize: 16, textAlign: "center", marginTop: 4 },
  statusLine: { fontSize: 16, textAlign: "center", marginTop: 8 },
  statusLabel: { color: "#4a5a6a" },
  statusActive: { color: "#22c55e", fontWeight: "600" },
  statusValue: { color: "#1b4965", fontWeight: "600" },
  sectionTitle: { color: "#1b4965", fontWeight: "600", fontSize: 20, textAlign: "center", marginTop: 24, marginBottom: 12 },
  statsCard: { backgroundColor: "#ffffff", borderRadius: 24, paddingHorizontal: 24, paddingVertical: 20, alignItems: "center", marginBottom: 24, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  statLine: { color: "#1b4965", fontSize: 16, marginBottom: 4 },
  navRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 12 },
  navEmoji: { fontSize: 16 },
  navLabel: { color: "#1b4965", fontWeight: "500", fontSize: 16 },
  logoutButton: { alignItems: "center", paddingVertical: 16, marginTop: 8 },
  logoutText: { color: "#ef4444", fontWeight: "600", fontSize: 16 },
});