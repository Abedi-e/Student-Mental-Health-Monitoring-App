import React, { useEffect, useRef, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, Animated, Easing, StyleSheet } from "react-native";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";

interface BreathingExerciseScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
  onSessionComplete: () => void;
}

type Phase = "Breath in..." | "Hold..." | "Breath out...";
const PHASE_DURATIONS: { phase: Phase; seconds: number }[] = [
  { phase: "Breath in...", seconds: 4 },
  { phase: "Hold...", seconds: 4 },
  { phase: "Breath out...", seconds: 4 },
];

export default function BreathingExerciseScreen({ user, onOpenMenu, onNavigate, onBack, onSessionComplete }: BreathingExerciseScreenProps) {
  const [running, setRunning] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(PHASE_DURATIONS[0].seconds);
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!running) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setPhaseIndex((idx) => (idx + 1) % PHASE_DURATIONS.length);
          return PHASE_DURATIONS[(phaseIndex + 1) % PHASE_DURATIONS.length].seconds;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [running, phaseIndex]);

  useEffect(() => {
    if (!running) return;
    const target = PHASE_DURATIONS[phaseIndex].phase === "Breath out..." ? 0.85 : 1.15;
    Animated.timing(scale, {
      toValue: target,
      duration: PHASE_DURATIONS[phaseIndex].seconds * 1000,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [phaseIndex, running]);

  const handleStart = () => {
    setRunning(true);
    setPhaseIndex(0);
    setSecondsLeft(PHASE_DURATIONS[0].seconds);
  };

  const handlePause = () => {
    setRunning(false);
    scale.stopAnimation();
    onSessionComplete();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => onNavigate("profile")} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Take a moment</Text>
        <Text style={styles.subtitle}>Breathe, relax and take care of yourself</Text>

        <View style={styles.circleWrap}>
          <Animated.View style={[styles.circle, { transform: [{ scale }] }]}>
            <Text style={styles.circleText}>{running ? PHASE_DURATIONS[phaseIndex].phase : "Breath in..."}</Text>
          </Animated.View>
        </View>

        <Text style={styles.countdown}>{running ? secondsLeft : 4}s</Text>

        <TouchableOpacity onPress={handleStart} activeOpacity={0.85} disabled={running} style={[styles.startButton, running && styles.startButtonDisabled]}>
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
  scrollContent: { paddingBottom: 48, flexGrow: 1 },
  backButton: { marginBottom: 8, marginTop: 8 },
  backText: { color: "#4a5a6a", fontWeight: "500", fontSize: 14 },
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginTop: 8 },
  subtitle: { color: "#4a5a6a", fontSize: 14, textAlign: "center", marginTop: 8, marginBottom: 40 },
  circleWrap: { alignItems: "center", justifyContent: "center", marginBottom: 32 },
  circle: { width: 192, height: 192, borderRadius: 96, backgroundColor: "#5dade2", alignItems: "center", justifyContent: "center" },
  circleText: { color: "#ffffff", fontWeight: "500", fontSize: 16 },
  countdown: { fontSize: 48, color: "#1b4965", textAlign: "center", fontWeight: "300", marginBottom: 40 },
  startButton: { backgroundColor: "#5dade2", borderRadius: 24, paddingVertical: 16, alignItems: "center", marginBottom: 12 },
  startButtonDisabled: { backgroundColor: "#a9cce3" },
  startText: { color: "#ffffff", fontWeight: "600", fontSize: 16 },
  pauseButton: { backgroundColor: "#ffffff", borderRadius: 24, paddingVertical: 16, alignItems: "center", shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  pauseText: { color: "#1b4965", fontWeight: "600", fontSize: 16 },
});