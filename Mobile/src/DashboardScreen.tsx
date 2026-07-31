import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "./AppHeader";
import { Page } from "./types";
import { fetchMoodHistory, logMood } from "./api";

interface DashboardScreenProps {
  userName: string;
  onLogout: () => void;
  onNavigate: (page: Page) => void;
  onOpenMenu: () => void;
}

const MOODS = [
  { emoji: "😄", label: "Great" },
  { emoji: "🙂", label: "Good" },
  { emoji: "😐", label: "Okay" },
  { emoji: "😟", label: "Down" },
  { emoji: "😭", label: "Struggling" },
];

const QUICK_ACTIONS: { label: string; icon: string; page: Page; color: string }[] = [
  { label: "Start Assessment", icon: "📋", page: "startAssessment", color: "bg-sky-50 dark:bg-sky-950/40" },
  { label: "Wellness Tools", icon: "🌱", page: "wellnessTools", color: "bg-emerald-50 dark:bg-emerald-950/40" },
  { label: "Talk to Counsellor", icon: "💬", page: "counsellorList", color: "bg-indigo-50 dark:bg-indigo-950/40" },
  { label: "Book Appointment", icon: "📅", page: "bookAppointment", color: "bg-amber-50 dark:bg-amber-950/40" },
];

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function DashboardScreen({
  userName,
  onLogout,
  onNavigate,
  onOpenMenu,
}: DashboardScreenProps) {
  const [selectedMood, setSelectedMood] = useState<number | null>(null);
  const [savingMood, setSavingMood] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const history = await fetchMoodHistory();
        const todaysEntry = history.find((h) => h.entry_date === todayISO());
        if (todaysEntry) setSelectedMood(todaysEntry.mood_index);
      } catch (e) {
        console.warn("Failed to load mood history", e);
      }
    })();
  }, []);

  const handleSelectMood = async (index: number) => {
    setSelectedMood(index); // Optimistic UI update
    setSavingMood(true);
    try {
      await logMood(index);
    } catch (e: any) {
      console.warn("Failed to save mood entry", e);
      Alert.alert(
        "Couldn't save your mood",
        e?.message || "Check your connection and try again."
      );
    } finally {
      setSavingMood(false);
    }
  };

  return (
    <SafeAreaView
      className="flex-1 bg-slate-100 dark:bg-slate-900"
      edges={["top", "bottom"]}
    >
      <AppHeader
        userName={userName}
        onMenuPress={onOpenMenu}
        onAvatarPress={() => onNavigate("profile")}
      />

      <ScrollView
        className="px-5"
        contentContainerStyle={{ paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Welcome Greeting */}
        <View className="mt-4 mb-6">
          <Text className="text-sky-950 dark:text-sky-100 font-bold text-2xl text-center">
            Hello, {userName.split(" ")[0] || "Friend"} 👋
          </Text>
          <Text className="text-slate-500 dark:text-slate-400 text-sm text-center mt-1">
            How are you feeling today?
          </Text>
        </View>

        {/* Quick Mood Card */}
        <View className="bg-white dark:bg-slate-800 rounded-3xl p-6 items-center border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
          <Text className="text-sky-950 dark:text-sky-100 font-semibold text-base">
            Daily Mood Check
          </Text>
          <Text className="text-slate-500 dark:text-slate-400 text-xs mt-1 mb-5">
            Tap an emoji to record your mood
          </Text>

          <View className="flex-row justify-between w-full px-2">
            {MOODS.map((item, i) => {
              const isSelected = selectedMood === i;
              return (
                <TouchableOpacity
                  key={i}
                  onPress={() => handleSelectMood(i)}
                  activeOpacity={0.7}
                  className={`items-center p-2.5 rounded-2xl ${
                    isSelected
                      ? "bg-sky-100 dark:bg-sky-900/60 border border-sky-400 dark:border-sky-500"
                      : "bg-slate-50 dark:bg-slate-700/40 border border-transparent"
                  }`}
                >
                  <Text className="text-3xl">{item.emoji}</Text>
                  <Text
                    className={`text-[10px] mt-1 font-medium ${
                      isSelected
                        ? "text-sky-700 dark:text-sky-300 font-bold"
                        : "text-slate-400 dark:text-slate-500"
                    }`}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {savingMood && (
            <Text className="text-sky-500 dark:text-sky-400 text-xs mt-3 animate-pulse">
              Saving entry...
            </Text>
          )}
        </View>

        {/* Quick Actions Grid */}
        <Text className="text-sky-950 dark:text-sky-100 font-semibold text-lg mt-7 mb-3">
          Quick Actions
        </Text>
        <View className="flex-row flex-wrap justify-between">
          {QUICK_ACTIONS.map((action) => (
            <TouchableOpacity
              key={action.page}
              onPress={() => onNavigate(action.page)}
              activeOpacity={0.7}
              className={`w-[48%] bg-white dark:bg-slate-800 rounded-2xl p-4 mb-3.5 border border-slate-200/60 dark:border-slate-700/60 shadow-sm justify-between ${action.color}`}
            >
              <Text className="text-2xl mb-2">{action.icon}</Text>
              <Text className="text-sky-950 dark:text-sky-100 font-semibold text-sm">
                {action.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Wellness Tip Card */}
        <View className="bg-emerald-500/10 dark:bg-emerald-950/40 border border-emerald-500/20 rounded-3xl p-5 mt-2 flex-row items-center">
          <View className="w-12 h-12 rounded-2xl bg-emerald-500/20 items-center justify-center mr-4">
            <Text className="text-2xl">💡</Text>
          </View>
          <View className="flex-1">
            <Text className="text-emerald-900 dark:text-emerald-200 font-bold text-sm mb-1">
              Today's Wellness Tip
            </Text>
            <Text className="text-emerald-700 dark:text-emerald-300 text-xs leading-relaxed">
              Take a short break and focus on deep breathing for two minutes to lower stress levels.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}