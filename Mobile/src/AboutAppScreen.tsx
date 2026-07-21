import React from "react";
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, StyleSheet } from "react-native";
import { Page } from "./types";

interface AboutAppScreenProps {
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

export default function AboutAppScreen({ onNavigate, onBack }: AboutAppScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.iconWrap}>
          <Text style={styles.iconEmoji}>🌬️</Text>
        </View>

        <Text style={styles.title}>Student Wellness</Text>
        <Text style={styles.subtitle}>
          A safe space to check in with yourself, breathe easier, and reach support whenever you need it.
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>What we offer</Text>
          <Text style={styles.cardBody}>
            Mood check-ins, guided breathing and relaxation, calming audio, wellness resources, confidential
            counsellor chat, and appointment booking — all in one place for UEAB students.
          </Text>
        </View>

        <TouchableOpacity onPress={() => onNavigate("help")} activeOpacity={0.7} style={styles.row}>
          <Text style={styles.rowEmoji}>❓</Text>
          <Text style={styles.rowLabel}>Help & Support</Text>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => onNavigate("privacy")} activeOpacity={0.7} style={styles.row}>
          <Text style={styles.rowEmoji}>🔒</Text>
          <Text style={styles.rowLabel}>Privacy Policy</Text>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.version}>Version 1.0</Text>
          <Text style={styles.copyright}>© 2026 Student Wellness</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#dcdcdc" },
  scrollView: { paddingHorizontal: 24 },
  scrollContent: { paddingTop: 24, paddingBottom: 48 },
  backButton: { marginBottom: 8 },
  backText: { color: "#4a5a6a", fontWeight: "500", fontSize: 14 },
  iconWrap: { width: 80, height: 80, borderRadius: 24, backgroundColor: "rgba(93,173,226,0.2)", alignItems: "center", justifyContent: "center", alignSelf: "center", marginTop: 16, marginBottom: 16 },
  iconEmoji: { fontSize: 36 },
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center" },
  subtitle: { color: "#4a5a6a", fontSize: 14, textAlign: "center", marginTop: 8, marginBottom: 24, lineHeight: 20 },
  card: { backgroundColor: "#ffffff", borderRadius: 16, paddingHorizontal: 20, paddingVertical: 20, marginBottom: 16, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  cardTitle: { color: "#1b4965", fontWeight: "600", fontSize: 14, marginBottom: 8 },
  cardBody: { color: "#4a5a6a", fontSize: 14, lineHeight: 20 },
  row: { flexDirection: "row", alignItems: "center", backgroundColor: "#ffffff", borderRadius: 16, paddingHorizontal: 20, paddingVertical: 16, marginBottom: 12, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  rowEmoji: { fontSize: 18, marginRight: 12 },
  rowLabel: { color: "#1b4965", fontWeight: "500", fontSize: 16, flex: 1 },
  chevron: { color: "#4a5a6a", fontSize: 18 },
  footer: { alignItems: "center", marginTop: 24 },
  version: { color: "#4a5a6a", fontSize: 12 },
  copyright: { color: "#8a96a3", fontSize: 12, marginTop: 4 },
});