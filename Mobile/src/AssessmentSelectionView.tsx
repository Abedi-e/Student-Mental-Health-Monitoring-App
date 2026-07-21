import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";

interface SelectionProps {
  onSelect: (title: "PSS-10" | "DASS-21") => void;
  onBack: () => void;
}

export default function AssessmentSelectionView({ onSelect, onBack }: SelectionProps) {
  return (
    <View style={styles.selectionBlock}>
      <TouchableOpacity onPress={onBack} style={styles.backButton}>
        <Text style={styles.backText}>← Back to Dashboard</Text>
      </TouchableOpacity>
      
      <Text style={styles.mainFlowHeader}>Select Assessment</Text>
      <Text style={styles.mainFlowDesc}>
        Choose a screening tool below to check your current mental wellness metrics.
      </Text>

      {/* PSS-10 Card */}
      <TouchableOpacity style={styles.selectionCard} onPress={() => onSelect("PSS-10")} activeOpacity={0.8}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>PSS-10 Check-in</Text>
          <View style={[styles.lenBadge, { backgroundColor: "#eaf2f8" }]}>
            <Text style={[styles.lenBadgeText, { color: "#2980b9" }]}>10 Questions</Text>
          </View>
        </View>
        <Text style={styles.cardBody}>
          Perceived Stress Scale. Evaluates how unpredictable or overloaded your life circumstances have felt over the past month.
        </Text>
      </TouchableOpacity>

      {/* DASS-21 Card */}
      <TouchableOpacity style={styles.selectionCard} onPress={() => onSelect("DASS-21")} activeOpacity={0.8}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>DASS-21 Evaluation</Text>
          <View style={[styles.lenBadge, { backgroundColor: "#fdf2e9" }]}>
            <Text style={[styles.lenBadgeText, { color: "#d35400" }]}>21 Questions</Text>
          </View>
        </View>
        <Text style={styles.cardBody}>
          Depression, Anxiety, and Stress Scales. Identifies independent emotional factors experienced over the past week.
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  selectionBlock: { marginTop: 8 },
  backButton: { marginBottom: 12, marginTop: 12 },
  backText: { color: "#4a5a6a", fontWeight: "600", fontSize: 14 },
  mainFlowHeader: { fontSize: 24, fontWeight: "700", color: "#1b4965", textAlign: "center", marginBottom: 8 },
  mainFlowDesc: { fontSize: 14, color: "#4a5a6a", textAlign: "center", marginBottom: 28, lineHeight: 20 },
  selectionCard: { 
    backgroundColor: "#ffffff", 
    borderRadius: 20, 
    padding: 20, 
    marginBottom: 16, 
    shadowColor: "#000", 
    shadowOpacity: 0.04, 
    shadowRadius: 5, 
    shadowOffset: { width: 0, height: 2 },
    elevation: 2 // Shadow fallback for Android development testing
  },
  cardHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  cardTitle: { color: "#1b4965", fontWeight: "700", fontSize: 18 },
  lenBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  lenBadgeText: { fontSize: 11, fontWeight: "700" },
  cardBody: { color: "#5a6a7a", fontSize: 13, lineHeight: 18 },
});