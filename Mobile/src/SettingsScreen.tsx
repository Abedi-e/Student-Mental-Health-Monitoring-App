import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, Switch, StyleSheet } from "react-native";
import { Page } from "./types";

interface SettingsScreenProps {
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

export default function SettingsScreen({ onNavigate, onBack }: SettingsScreenProps) {
  const [darkMode, setDarkMode] = useState(true);

  const ROWS: { label: string; emoji: string; action: () => void; isToggle?: boolean }[] = [
    { label: "Privacy & Security", emoji: "🔒", action: () => onNavigate("privacy") },
    { label: "Notifications", emoji: "🔔", action: () => onNavigate("notifications") },
    { label: "Appearance", emoji: "🎨", action: () => {} },
    { label: "Dark mode", emoji: "🌙", action: () => setDarkMode((v) => !v), isToggle: true },
    { label: "Help & Support", emoji: "❓", action: () => onNavigate("help") },
    { label: "About app", emoji: "ℹ️", action: () => onNavigate("aboutApp") },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>

        {ROWS.map((row) => (
          <TouchableOpacity
            key={row.label}
            onPress={row.isToggle ? undefined : row.action}
            activeOpacity={row.isToggle ? 1 : 0.7}
            disabled={row.isToggle}
            style={styles.row}
          >
            <Text style={styles.rowEmoji}>{row.emoji}</Text>
            <Text style={styles.rowLabel}>{row.label}</Text>
            {row.isToggle ? (
              <Switch value={darkMode} onValueChange={setDarkMode} trackColor={{ false: "#d1d5db", true: "#34d399" }} thumbColor="#ffffff" />
            ) : (
              <Text style={styles.chevron}>›</Text>
            )}
          </TouchableOpacity>
        ))}

        <Text style={styles.version}>Version 1.0</Text>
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
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginBottom: 24 },
  row: { flexDirection: "row", alignItems: "center", backgroundColor: "#ffffff", borderRadius: 16, paddingHorizontal: 20, paddingVertical: 16, marginBottom: 12, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  rowEmoji: { fontSize: 18, marginRight: 12 },
  rowLabel: { color: "#1b4965", fontWeight: "500", fontSize: 16, flex: 1 },
  chevron: { color: "#4a5a6a", fontSize: 18 },
  version: { color: "#4a5a6a", fontSize: 12, textAlign: "center", marginTop: 24 },
});