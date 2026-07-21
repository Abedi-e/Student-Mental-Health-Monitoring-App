import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { ApiQuestion } from "./api";

interface ResponseOption {
  label: string;
  score: number;
}

interface QuizProps {
  selectedTitle: "PSS-10" | "DASS-21";
  step: number;
  totalQuestions: number;
  currentQuestion: ApiQuestion | undefined;
  progress: number;
  responseOptions: ResponseOption[];
  onSelectAnswer: (scoreValue: number) => void;
  onCancel: () => void;
}

export default function AssessmentActiveQuizView({
  selectedTitle,
  step,
  totalQuestions,
  currentQuestion,
  progress,
  responseOptions,
  onSelectAnswer,
  onCancel,
}: QuizProps) {
  // Enforce bounding limits [0, 100] to safeguard unexpected styling flex overflows
  const clampedProgress = Math.min(Math.max(progress, 0), 100);

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        onPress={onCancel} 
        activeOpacity={0.7} 
        style={styles.backButton}
        accessibilityRole="button"
        accessibilityLabel="Go back to scale selection"
      >
        <Text style={styles.backText}>← Choose Another Scale</Text>
      </TouchableOpacity>
      
      <Text style={styles.title}>{selectedTitle} Check-in</Text>
      <Text style={styles.subtitle}>Question {step + 1} of {totalQuestions}</Text>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${clampedProgress}%` }]} />
      </View>

      {currentQuestion && (
        <View style={styles.questionCard}>
          <Text style={styles.questionText}>{currentQuestion.text}</Text>
          
          {responseOptions.map((opt, index) => (
            <TouchableOpacity 
              key={`${opt.score}-${index}`} // FIXED: Avoids duplicate key conflict crash across options
              onPress={() => onSelectAnswer(opt.score)} 
              activeOpacity={0.8} 
              style={styles.optionButton}
              accessibilityRole="button"
              accessibilityLabel={`Select option: ${opt.label}`}
            >
              <Text style={styles.optionText}>{opt.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      <Text style={styles.privacyNote}>Your answers remain private and confidential.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  backButton: { 
    marginBottom: 12, 
    marginTop: 12,
    alignSelf: "flex-start", // Restricts touch footprint to text boundaries only
  },
  backText: { color: "#4a5a6a", fontWeight: "600", fontSize: 14 },
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginTop: 8 },
  subtitle: { color: "#4a5a6a", fontSize: 14, textAlign: "center", marginTop: 8, marginBottom: 24 },
  progressTrack: { width: "100%", height: 8, backgroundColor: "#ffffff", borderRadius: 4, marginBottom: 32, overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: "#5dade2" },
  questionCard: { 
    backgroundColor: "#ffffff", 
    borderRadius: 24, 
    paddingHorizontal: 24, 
    paddingVertical: 28, 
    shadowColor: "#000", 
    shadowOpacity: 0.05, 
    shadowRadius: 6, 
    shadowOffset: { width: 0, height: 2 },
    elevation: 2, // Smooth drop shadow presentation structure for Android hardware layers
  },
  questionText: { color: "#1b4965", fontWeight: "600", fontSize: 18, textAlign: "center", marginBottom: 24, lineHeight: 26 },
  optionButton: { 
    borderWidth: 1, 
    borderColor: "rgba(93,173,226,0.3)", 
    borderRadius: 16, 
    paddingVertical: 16, 
    marginBottom: 12, 
    alignItems: "center", 
    paddingHorizontal: 16, // Extra pad spacing to secure responsive word wraps
  },
  optionText: { color: "#1b4965", fontWeight: "500", fontSize: 16, textAlign: "center" },
  privacyNote: { color: "#8a96a3", fontSize: 12, textAlign: "center", marginTop: 24 },
});