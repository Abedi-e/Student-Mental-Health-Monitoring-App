import React from "react";
import { View, Text, ScrollView, SafeAreaView, TouchableOpacity, StyleSheet } from "react-native";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";

interface NotificationsScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

const TODAY = [{ title: "Time for your breathing session", subtitle: "Take 2 minutes to relax and recharge", time: "2m ago" }];
const EARLIER = [{ title: "Time for your breathing session", subtitle: "Take 2 minutes to relax and recharge", time: "19-09-2022, 10:11 a.m" }];

export default function NotificationsScreen({ user, onOpenMenu, onNavigate, onBack }: NotificationsScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => onNavigate("profile")} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Notifications</Text>

        <Text style={styles.sectionTitle}>Today</Text>
        {TODAY.map((n, i) => (
          <View key={`today-${i}`} style={styles.card}>
            <Text style={styles.cardTitle}>{n.title}</Text>
            <Text style={styles.cardSubtitle}>{n.subtitle}</Text>
            <View style={styles.timeRow}>
              <Text style={styles.timeText}>{n.time}</Text>
              <View style={styles.dot} />
            </View>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Earlier</Text>
        {EARLIER.map((n, i) => (
          <View key={`earlier-${i}`} style={styles.card}>
            <Text style={styles.cardTitle}>{n.title}</Text>
            <Text style={styles.cardSubtitle}>{n.subtitle}</Text>
            <View style={styles.timeRow}>
              <Text style={styles.timeText}>{n.time}</Text>
              <View style={styles.dot} />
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
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginTop: 8, marginBottom: 24 },
  sectionTitle: { color: "#1b4965", fontWeight: "600", fontSize: 18, textAlign: "center", marginBottom: 12 },
  card: { backgroundColor: "rgba(255,255,255,0.9)", borderRadius: 16, paddingHorizontal: 20, paddingVertical: 16, marginBottom: 16, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  cardTitle: { color: "#1b4965", fontWeight: "700", fontSize: 14 },
  cardSubtitle: { color: "#4a5a6a", fontSize: 14, marginTop: 4 },
  timeRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 },
  timeText: { color: "#8a96a3", fontSize: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#5dade2" },
});