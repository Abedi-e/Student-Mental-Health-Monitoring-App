import React, { useEffect, useRef, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, Animated, Easing, Platform, StatusBar } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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

export default function BreathingExerciseScreen({
  user,
  onOpenMenu,
  onNavigate,
  onBack,
  onSessionComplete,
}: BreathingExerciseScreenProps) {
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
  }, [phaseIndex, running, scale]);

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
  <View className="flex-1 bg-[#eef7f2] dark:bg-slate-900 style={{ paddingTop: 56 }}">
    {/* Explicit spacer to force the header down past the Android status bar/camera notch */}
    <View style={{ height: Platform.OS === "android" ? (StatusBar.currentHeight || 40) : 44 }} />

    <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => onNavigate("profile")} />

    <ScrollView
      className="px-6"
      contentContainerStyle={{ paddingBottom: 48, flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity onPress={onBack} activeOpacity={0.7} className="my-2 self-start">
        <Text className="text-slate-600 dark:text-slate-400 font-medium text-sm">← Back</Text>
      </TouchableOpacity>

        <Text className="text-sky-950 dark:text-sky-100 font-bold text-2xl text-center mt-2">
          Take a moment
        </Text>
        <Text className="text-slate-600 dark:text-slate-300 text-sm text-center mt-2 mb-10 leading-5">
          Breathe, relax and take care of yourself
        </Text>

        <View className="items-center justify-center mb-8">
          <Animated.View
            className="w-48 h-48 rounded-full bg-sky-400 dark:bg-sky-500 items-center justify-center shadow-lg shadow-sky-500/20"
            style={{ transform: [{ scale }] }}
          >
            <Text className="text-white font-medium text-base">
              {running ? PHASE_DURATIONS[phaseIndex].phase : "Breath in..."}
            </Text>
          </Animated.View>
        </View>

        <Text className="text-5xl text-sky-950 dark:text-sky-100 text-center font-light mb-10">
          {running ? secondsLeft : 4}s
        </Text>

        <TouchableOpacity
          onPress={handleStart}
          activeOpacity={0.85}
          disabled={running}
          className={`rounded-full py-4 items-center mb-3 ${
            running ? "bg-sky-300 dark:bg-sky-800" : "bg-sky-400 dark:bg-sky-500 active:bg-sky-500"
          }`}
        >
          <Text className="text-white font-semibold text-base">
            {running ? "Session in progress..." : "Start Session"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handlePause}
          activeOpacity={0.85}
          className="bg-white dark:bg-slate-800 rounded-full py-4 items-center border border-slate-200/60 dark:border-slate-700 shadow-sm"
        >
          <Text className="text-sky-950 dark:text-sky-100 font-semibold text-base">Pause</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}