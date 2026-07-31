import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";

interface RelaxationSessionScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
  onSessionComplete: () => void;
}

const DURATION_MINUTES = 10;

export default function RelaxationSessionScreen({
  user,
  onOpenMenu,
  onNavigate,
  onBack,
  onSessionComplete,
}: RelaxationSessionScreenProps) {
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(DURATION_MINUTES * 60);

  useEffect(() => {
    if (!running) return;
    if (secondsLeft <= 0) {
      setRunning(false);
      onSessionComplete();
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [running, secondsLeft]);

  const formatTime = (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const handlePause = () => setRunning(false);

  const handleReset = () => {
    setRunning(false);
    setSecondsLeft(DURATION_MINUTES * 60);
  };

  return (
    <SafeAreaView
      className="flex-1 bg-slate-100 dark:bg-slate-900"
      edges={["top", "bottom"]}
    >
      <AppHeader
        userName={user.name}
        onMenuPress={onOpenMenu}
        onAvatarPress={() => onNavigate("profile")}
      />

      <ScrollView
        className="px-6"
        contentContainerStyle={{ paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Back Button */}
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          className="my-2 self-start py-1"
        >
          <Text className="text-slate-600 dark:text-sky-300 font-medium text-sm">
            ← Back
          </Text>
        </TouchableOpacity>

        {/* Hero Visual Badge */}
        <LinearGradient
          colors={["#5b7fc4", "#2e4a8f"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className="w-28 h-28 rounded-3xl items-center justify-center self-center my-6 shadow-md dark:opacity-90"
        >
          <Text className="text-5xl">🧘</Text>
        </LinearGradient>

        {/* Header Titles */}
        <Text className="text-sky-950 dark:text-sky-100 font-bold text-2xl text-center">
          Guided relaxation
        </Text>
        <Text className="text-slate-600 dark:text-slate-300 text-sm text-center mt-2 mb-6 leading-5">
          Follow a guided session to relax your mind and body.
        </Text>

        {/* Duration / Timer Display Card */}
        <View className="bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 rounded-2xl px-6 py-5 items-center self-center mb-8 min-w-[200px] shadow-sm">
          <Text className="text-sky-950 dark:text-sky-200 font-medium text-sm">
            ⏱ Duration
          </Text>
          <Text className="text-sky-950 dark:text-sky-100 font-bold text-3xl mt-1 tracking-wider">
            {running ? formatTime(secondsLeft) : `${DURATION_MINUTES}:00`}
          </Text>
        </View>

        {/* Action Controls */}
        <View className="gap-3">
          {!running ? (
            <TouchableOpacity
              onPress={() => setRunning(true)}
              activeOpacity={0.85}
              className="bg-sky-500 hover:bg-sky-600 active:bg-sky-700 rounded-full py-4 items-center shadow-sm"
            >
              <Text className="text-white font-semibold text-base">
                {secondsLeft < DURATION_MINUTES * 60 ? "Resume Session" : "Start Session"}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={handlePause}
              activeOpacity={0.85}
              className="bg-amber-500 active:bg-amber-600 rounded-full py-4 items-center shadow-sm"
            >
              <Text className="text-white font-semibold text-base">
                Pause
              </Text>
            </TouchableOpacity>
          )}

          {/* Reset Action (Shown when paused mid-session) */}
          {!running && secondsLeft < DURATION_MINUTES * 60 && (
            <TouchableOpacity
              onPress={handleReset}
              activeOpacity={0.7}
              className="items-center py-2"
            >
              <Text className="text-slate-500 dark:text-slate-400 font-medium text-sm">
                Reset Timer
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}