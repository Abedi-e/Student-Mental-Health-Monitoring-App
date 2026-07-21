import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { Page } from "./types";

interface SubScaleData {
  score: number;
  severity?: string;
  stress_level?: string; // Captures snake_case model tracking variants safely
}

interface ResultsProps {
  selectedTitle: "PSS-10" | "DASS-21";
  finalResult: {
    score: number;
    stress_level: string;
    breakdown?: Record<string, SubScaleData>;
  };
  onNavigate: (page: Page) => void;
}

export default function AssessmentResultsView({ selectedTitle, finalResult, onNavigate }: ResultsProps) {
  
  const getTherapeuticAdvice = (severity: string) => {
    const cleanSev = (severity || "").toLowerCase();
    if (cleanSev.includes("severe") || cleanSev.includes("high") || cleanSev.includes("extremely")) {
      return {
        advice: "You are dealing with an intense emotional load right now. Remember that these scores are temporary reflections of stress, not permanent labels of who you are.",
        steps: [
          "🚨 Consider tapping the side menu to connect with a campus counsellor.",
          "💬 Open the chat module to initiate a supportive peer dialogue session.",
          "🛑 Take an intentional evening break away from digital tools to clear your mind."
        ]
      };
    } else if (cleanSev.includes("moderate")) {
      return {
        advice: "Your tracking logs reflect moderately elevated pressures. This is typically a gentle reminder from your body to deliberately slow down and introduce balance.",
        steps: [
          "📅 Set up a preventative check-in block via the appointments module.",
          "🧘 Try a brief 5-minute deep-breathing routine during transitional gaps today.",
          "📝 Note down any non-essential responsibilities you can comfortably postpone."
        ]
      };
    } else {
      return {
        advice: "Your baseline values are currently resting within balanced, safe parameters. Continue preserving your present lifestyle habits!",
        steps: [
          "✅ Maintain consistency with daily mood check-ins to monitor wellness patterns.",
          "💧 Keep protecting regular hydration, physical motion intervals, and solid sleep.",
          "🤝 Extend a word of encouragement to a fellow classmate today."
        ]
      };
    }
  };

  const adviceContent = getTherapeuticAdvice(finalResult.stress_level);

  return (
    <ScrollView 
      style={styles.resultsBlock} 
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.scrollContainer}
    >
      <Text style={styles.title}>Your Assessment Report</Text>
      <Text style={styles.subtitle}>Evaluated on {new Date().toLocaleDateString()}</Text>

      <View style={styles.scoreBadgeCard}>
        <Text style={styles.resultsLabel}>Cumulative Score Value</Text>
        <Text style={styles.hugeScore}>{finalResult.score}</Text>
        <View style={styles.badgeIndicator}>
          <Text style={styles.badgeText}>{(finalResult.stress_level || "UNKNOWN").toUpperCase()}</Text>
        </View>
      </View>

      {/* DASS-21 Multi-Metric Sub-scale Analysis */}
      {selectedTitle === "DASS-21" && finalResult.breakdown && (
        <View style={styles.breakdownContainer}>
          <Text style={styles.sectionHeader}>Scale Multi-Metric Summary</Text>
          {Object.entries(finalResult.breakdown).map(([category, info]) => {
            // Defensively evaluate both camelCase and snake_case API data shapes
            const currentSeverity = info.severity || info.stress_level || "Normal";
            
            return (
              <View key={category} style={styles.breakdownRow}>
                <Text style={styles.breakdownCat}>{category.toUpperCase()}</Text>
                <Text style={styles.breakdownVal}>
                  {info.score} ({currentSeverity})
                </Text>
              </View>
            );
          })}
        </View>
      )}

      <Text style={styles.sectionHeader}>A Message for You</Text>
      <Text style={styles.adviceParagraph}>{adviceContent.advice}</Text>

      <Text style={styles.sectionHeader}>Recommended Action Steps</Text>
      {adviceContent.steps.map((stepItem, index) => (
        <View key={index} style={styles.actionItemRow}>
          <Text style={styles.actionItemText}>{stepItem}</Text>
        </View>
      ))}

      <TouchableOpacity style={styles.primaryFinishBtn} onPress={() => onNavigate("dashboard")} activeOpacity={0.8}>
        <Text style={styles.finishBtnText}>Return to Dashboard</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  resultsBlock: { marginTop: 8 },
  scrollContainer: { paddingBottom: 32 }, // Ensures bottom button isn't clipped by devices with navigation notches
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginTop: 8 },
  subtitle: { color: "#4a5a6a", fontSize: 14, textAlign: "center", marginTop: 8, marginBottom: 24 },
  scoreBadgeCard: { backgroundColor: "#ffffff", borderRadius: 24, padding: 24, alignItems: "center", marginBottom: 24 },
  resultsLabel: { fontSize: 13, color: "#8a96a3", fontWeight: "600" },
  hugeScore: { fontSize: 54, fontWeight: "800", color: "#1b4965", marginVertical: 4 },
  badgeIndicator: { backgroundColor: "#e8f4fd", paddingHorizontal: 14, paddingVertical: 6, borderRadius: 12 },
  badgeText: { fontSize: 12, fontWeight: "700", color: "#2e86c1" },
  sectionHeader: { fontSize: 16, fontWeight: "700", color: "#1b4965", marginTop: 16, marginBottom: 8 },
  adviceParagraph: { fontSize: 14, color: "#4a5a6a", lineHeight: 22, backgroundColor: "#ffffff", padding: 16, borderRadius: 16 },
  actionItemRow: { backgroundColor: "#ffffff", padding: 14, borderRadius: 12, marginBottom: 8, borderLeftWidth: 4, borderLeftColor: "#5dade2" },
  actionItemText: { fontSize: 13, color: "#333", lineHeight: 18 },
  breakdownContainer: { backgroundColor: "#ffffff", borderRadius: 16, padding: 16, marginBottom: 8 },
  breakdownRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#f0f0f0" },
  breakdownCat: { fontSize: 12, fontWeight: "700", color: "#5a6a7a" },
  breakdownVal: { fontSize: 13, color: "#1b4965", fontWeight: "600" },
  primaryFinishBtn: { backgroundColor: "#1b4965", borderRadius: 16, paddingVertical: 16, alignItems: "center", marginTop: 24, marginBottom: 12 },
  finishBtnText: { color: "#ffffff", fontSize: 16, fontWeight: "700" }
});