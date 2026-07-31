import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";
import { getUserSummaryStats } from "./api";

interface ProfileScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onLogout: () => void;
  onBack: () => void;
}

const NAV_ROWS: { label: string; emoji: string; page: Page }[] = [
  { label: "Account Settings", emoji: "⚙️", page: "settings" },
  { label: "Privacy & Security", emoji: "🔒", page: "privacy" },
  { label: "Notifications", emoji: "🔔", page: "notifications" },
  { label: "Help & Support", emoji: "❓", page: "help" },
];

export default function ProfileScreen({
  user,
  onOpenMenu,
  onNavigate,
  onLogout,
  onBack,
}: ProfileScreenProps) {
  const [stats, setStats] = useState({
    assessments: 0,
    breathingSessions: 0,
    musicSessions: 0,
  });
  const [loadingStats, setLoadingStats] = useState(true);

  // Safe fallback name in case user.name is missing or undefined
  const displayName = user?.name || "Friend";

  const isStudent =
    user?.role === "student" ||
    (!user?.role && !user?.isAnonymous) ||
    user?.role === "Student";

  // Re-fetch backend metrics whenever the component mounts or student state updates
  useEffect(() => {
    let isMounted = true;

    async function loadUserStats() {
      if (!isStudent) {
        setLoadingStats(false);
        return;
      }

      try {
        setLoadingStats(true);
        const data = await getUserSummaryStats();

        if (isMounted && data) {
          setStats({
            assessments: data.assessments ?? (data as any).assessment_count ?? 0,
            breathingSessions: data.breathingSessions ?? (data as any).breathing_sessions ?? 0,
            musicSessions: data.musicSessions ?? (data as any).music_sessions ?? 0,
          });
        }
      } catch (error) {
        console.warn("Failed to load user activity stats from backend:", error);
      } finally {
        if (isMounted) {
          setLoadingStats(false);
        }
      }
    }

    loadUserStats();

    return () => {
      isMounted = false;
    };
  }, [isStudent]);

  return (
    <SafeAreaView
      className="flex-1 bg-slate-100 dark:bg-slate-900"
      edges={["top", "bottom"]}
    >
      <AppHeader
        userName={displayName}
        onMenuPress={onOpenMenu}
        onAvatarPress={() => {}}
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
          className="mt-2 mb-1 self-start py-1"
        >
          <Text className="text-slate-600 dark:text-sky-300 font-medium text-sm">
            ← Back
          </Text>
        </TouchableOpacity>

        {/* Hero Avatar Card */}
        <LinearGradient
          colors={["#d6eaf8", "#d5f5e3"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className="w-32 h-32 rounded-3xl items-center justify-center self-center mt-2 shadow-sm dark:opacity-90"
        >
          <View className="w-20 h-20 rounded-full bg-sky-500 items-center justify-center shadow-md">
            <Text className="text-white font-bold text-3xl">
              {displayName.charAt(0).toUpperCase()}
            </Text>
          </View>
        </LinearGradient>

        {/* User Identity Details */}
        <Text className="text-sky-950 dark:text-sky-100 font-bold text-2xl text-center mt-4">
          {displayName}
        </Text>
        <Text className="text-slate-600 dark:text-slate-300 text-base text-center mt-1 font-medium capitalize">
          {user?.role || (user?.isAnonymous ? "Guest" : "Student")}
        </Text>

        {/* Badges / Status Bar */}
        <View className="flex-row items-center justify-center gap-4 mt-3 mb-4">
          <View className="flex-row items-center bg-white dark:bg-slate-800 px-3 py-1.5 rounded-full border border-slate-200/60 dark:border-slate-700/60">
            <Text className="text-slate-500 dark:text-slate-400 text-xs mr-1">
              Status:
            </Text>
            <Text className="text-emerald-500 font-semibold text-xs">
              Active
            </Text>
          </View>

          <View className="flex-row items-center bg-white dark:bg-slate-800 px-3 py-1.5 rounded-full border border-slate-200/60 dark:border-slate-700/60">
            <Text className="text-slate-500 dark:text-slate-400 text-xs mr-1">
              Anonymous:
            </Text>
            <Text className="text-sky-950 dark:text-sky-100 font-semibold text-xs">
              {user?.isAnonymous ? "On" : "Off"}
            </Text>
          </View>
        </View>

        {/* Dynamic Activity Summary Section — ONLY visible for students */}
        {isStudent && (
          <View>
            <Text className="text-sky-950 dark:text-sky-100 font-semibold text-lg text-center mt-2 mb-3">
              Activity Summary
            </Text>

            <View className="flex-row justify-between gap-3 mb-6">
              <View className="flex-1 bg-white dark:bg-slate-800 rounded-2xl p-3.5 items-center border border-slate-200/60 dark:border-slate-700/60 shadow-sm min-h-[76px] justify-center">
                {loadingStats ? (
                  <ActivityIndicator size="small" color="#0284c7" />
                ) : (
                  <>
                    <Text className="text-sky-950 dark:text-sky-100 font-bold text-xl">
                      {stats.assessments}
                    </Text>
                    <Text className="text-slate-500 dark:text-slate-400 text-xs text-center mt-1">
                      Assessments
                    </Text>
                  </>
                )}
              </View>

              <View className="flex-1 bg-white dark:bg-slate-800 rounded-2xl p-3.5 items-center border border-slate-200/60 dark:border-slate-700/60 shadow-sm min-h-[76px] justify-center">
                {loadingStats ? (
                  <ActivityIndicator size="small" color="#0284c7" />
                ) : (
                  <>
                    <Text className="text-sky-950 dark:text-sky-100 font-bold text-xl">
                      {stats.breathingSessions}
                    </Text>
                    <Text className="text-slate-500 dark:text-slate-400 text-xs text-center mt-1">
                      Breathing
                    </Text>
                  </>
                )}
              </View>

              <View className="flex-1 bg-white dark:bg-slate-800 rounded-2xl p-3.5 items-center border border-slate-200/60 dark:border-slate-700/60 shadow-sm min-h-[76px] justify-center">
                {loadingStats ? (
                  <ActivityIndicator size="small" color="#0284c7" />
                ) : (
                  <>
                    <Text className="text-sky-950 dark:text-sky-100 font-bold text-xl">
                      {stats.musicSessions}
                    </Text>
                    <Text className="text-slate-500 dark:text-slate-400 text-xs text-center mt-1">
                      Music
                    </Text>
                  </>
                )}
              </View>
            </View>
          </View>
        )}

        {/* Navigation List Group */}
        <View className="bg-white dark:bg-slate-800 rounded-2xl p-2 mb-6 border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
          {NAV_ROWS.map((row, index) => (
            <TouchableOpacity
              key={row.page}
              onPress={() => onNavigate(row.page)}
              activeOpacity={0.7}
              className={`flex-row items-center px-4 py-3.5 ${
                index !== NAV_ROWS.length - 1
                  ? "border-b border-slate-100 dark:border-slate-700/50"
                  : ""
              }`}
            >
              <Text className="text-lg mr-3">{row.emoji}</Text>
              <Text className="text-sky-950 dark:text-sky-100 font-medium text-base flex-1">
                {row.label}
              </Text>
              <Text className="text-slate-400 dark:text-slate-500 text-lg">
                ›
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Destructive Logout Action */}
        <TouchableOpacity
          onPress={onLogout}
          activeOpacity={0.7}
          className="items-center justify-center bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 rounded-2xl py-3.5"
        >
          <Text className="text-red-500 dark:text-red-400 font-semibold text-base">
            Logout
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}