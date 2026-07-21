import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, Switch, Alert, StyleSheet } from "react-native";
import { Page } from "./types";

interface PrivacyScreenProps {
  isAnonymous: boolean;
  onToggleAnonymous: (value: boolean) => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
  onDeleteData: () => void;
}

export default function PrivacyScreen({ isAnonymous, onToggleAnonymous, onNavigate, onBack, onDeleteData }: PrivacyScreenProps) {
  const [shareActivity, setShareActivity] = useState(false);
  const [dataCollection, setDataCollection] = useState(true);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  const TOGGLES = [
    {
      label: "Anonymous mode",
      emoji: "🕶️",
      value: isAnonymous,
      onChange: onToggleAnonymous,
      desc: "Hide your identity across the app",
    },
    { label: "Share activity with counsellor", emoji: "📊", value: shareActivity, onChange: setShareActivity, desc: "Let your counsellor see session history" },
    { label: "Usage data collection", emoji: "📈", value: dataCollection, onChange: setDataCollection, desc: "Help us improve the app anonymously" },
  ];

  const handleConfirmDelete = () => {
    setDeleteModalVisible(false);
    onDeleteData();
    Alert.alert("Data deleted", "Your local activity data has been cleared.");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Privacy & Security</Text>
        <Text style={styles.subtitle}>Control how your information is stored and shared.</Text>

        {TOGGLES.map((row) => (
          <View key={row.label} style={styles.toggleCard}>
            <View style={styles.toggleRow}>
              <View style={styles.toggleLabelWrap}>
                <Text style={styles.rowEmoji}>{row.emoji}</Text>
                <Text style={styles.toggleLabel}>{row.label}</Text>
              </View>
              <Switch value={row.value} onValueChange={row.onChange} trackColor={{ false: "#d1d5db", true: "#34d399" }} thumbColor="#ffffff" />
            </View>
            <Text style={styles.toggleDesc}>{row.desc}</Text>
          </View>
        ))}

        <TouchableOpacity onPress={() => onNavigate("changePassword")} activeOpacity={0.7} style={styles.row}>
          <Text style={styles.rowEmoji}>🔑</Text>
          <Text style={styles.rowLabel}>Change password</Text>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity activeOpacity={0.7} style={styles.row}>
          <Text style={styles.rowEmoji}>📄</Text>
          <Text style={styles.rowLabel}>View privacy policy</Text>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setDeleteModalVisible(true)} activeOpacity={0.7} style={[styles.row, { marginBottom: 0 }]}>
          <Text style={styles.rowEmoji}>🗑️</Text>
          <Text style={styles.deleteLabel}>Delete my data</Text>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
      </ScrollView>

      {deleteModalVisible && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalEmoji}>⚠️</Text>
            <Text style={styles.modalTitle}>Delete your data?</Text>
            <Text style={styles.modalBody}>
              This will permanently remove your activity history, mood logs, and saved appointments from this
              device. This action cannot be undone.
            </Text>
            <View style={styles.modalButtonRow}>
              <TouchableOpacity onPress={() => setDeleteModalVisible(false)} activeOpacity={0.8} style={styles.modalButtonNo}>
                <Text style={styles.modalButtonNoText}>No, keep it</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleConfirmDelete} activeOpacity={0.8} style={styles.modalButtonYes}>
                <Text style={styles.modalButtonYesText}>Yes, delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#dcdcdc" },
  scrollView: { paddingHorizontal: 24 },
  scrollContent: { paddingTop: 24, paddingBottom: 48 },
  backButton: { marginBottom: 8 },
  backText: { color: "#4a5a6a", fontWeight: "500", fontSize: 14 },
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginBottom: 8 },
  subtitle: { color: "#4a5a6a", fontSize: 14, textAlign: "center", marginBottom: 24, lineHeight: 20 },
  toggleCard: { backgroundColor: "#ffffff", borderRadius: 16, paddingHorizontal: 20, paddingVertical: 16, marginBottom: 12, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  toggleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  toggleLabelWrap: { flexDirection: "row", alignItems: "center", flex: 1, marginRight: 12 },
  toggleLabel: { color: "#1b4965", fontWeight: "500", fontSize: 16, flex: 1 },
  toggleDesc: { color: "#8a96a3", fontSize: 12, marginTop: 8 },
  row: { flexDirection: "row", alignItems: "center", backgroundColor: "#ffffff", borderRadius: 16, paddingHorizontal: 20, paddingVertical: 16, marginBottom: 12, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  rowEmoji: { fontSize: 18, marginRight: 12 },
  rowLabel: { color: "#1b4965", fontWeight: "500", fontSize: 16, flex: 1 },
  deleteLabel: { color: "#ef4444", fontWeight: "500", fontSize: 16, flex: 1 },
  chevron: { color: "#4a5a6a", fontSize: 18 },
  modalOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  modalCard: { backgroundColor: "#ffffff", borderRadius: 24, paddingHorizontal: 24, paddingVertical: 28, alignItems: "center", width: "100%" },
  modalEmoji: { fontSize: 36, marginBottom: 12 },
  modalTitle: { color: "#1b4965", fontWeight: "700", fontSize: 18, marginBottom: 10 },
  modalBody: { color: "#4a5a6a", fontSize: 14, textAlign: "center", lineHeight: 20, marginBottom: 24 },
  modalButtonRow: { flexDirection: "row", gap: 12, width: "100%" },
  modalButtonNo: { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: "#f1f3f5", alignItems: "center" },
  modalButtonNoText: { color: "#1b4965", fontWeight: "600", fontSize: 14 },
  modalButtonYes: { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: "#ef4444", alignItems: "center" },
  modalButtonYesText: { color: "#ffffff", fontWeight: "600", fontSize: 14 },
});