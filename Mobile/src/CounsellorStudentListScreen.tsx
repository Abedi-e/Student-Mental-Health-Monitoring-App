import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";
import { fetchMyStudents, ApiUser } from "./api";

interface CounsellorStudentListScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
  onSelectStudent: (student: ApiUser) => void;
}

function initialsOf(name: string): string {
  if (!name) return "";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export default function CounsellorStudentListScreen({
  user,
  onOpenMenu,
  onNavigate,
  onBack,
  onSelectStudent,
}: CounsellorStudentListScreenProps) {
  const [students, setStudents] = useState<ApiUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStudents = async (isRefreshing = false) => {
    if (!isRefreshing) setLoading(true);
    setError(null);
    try {
      const data = await fetchMyStudents();
      setStudents(data);
    } catch (e: any) {
      setError(e?.message || "Failed to load your students.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadStudents(true);
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-100 dark:bg-slate-900" edges={["top", "bottom"]}>
      <AppHeader
        userName={user.name}
        onMenuPress={onOpenMenu}
        onAvatarPress={() => onNavigate("profile")}
      />

      <ScrollView
        className="px-6"
        contentContainerStyle={{ paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#38bdf8"
          />
        }
      >
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          className="my-2 self-start"
        >
          <Text className="text-slate-600 dark:text-sky-300 font-medium text-sm">
            ← Back
          </Text>
        </TouchableOpacity>

        <Text className="text-sky-950 dark:text-sky-100 font-bold text-2xl text-center mt-2">
          My Students
        </Text>
        <Text className="text-slate-600 dark:text-slate-400 text-sm text-center mt-2 mb-6">
          Students you have an appointment or chat history with.
        </Text>

        {loading && <ActivityIndicator color="#38bdf8" size="large" className="mt-6" />}

        {!loading && error && (
          <View className="items-center mt-6">
            <Text className="text-red-500 dark:text-red-400 text-sm text-center mb-3">
              {error}
            </Text>
            <TouchableOpacity
              onPress={() => loadStudents()}
              className="px-4 py-2 bg-slate-200 dark:bg-slate-800 rounded-lg"
            >
              <Text className="text-slate-700 dark:text-slate-300 font-medium text-xs">
                Try Again
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {!loading && !error && students.length === 0 && (
          <Text className="text-slate-600 dark:text-slate-400 text-sm text-center mt-6 leading-relaxed">
            No students yet — once someone books an appointment or starts a chat with you, they'll show up here.
          </Text>
        )}

        {!loading &&
          !error &&
          students.map((s) => (
            <TouchableOpacity
              key={s.id}
              onPress={() => onSelectStudent(s)}
              activeOpacity={0.8}
              className="flex-row items-center bg-white dark:bg-slate-800 rounded-2xl px-4 py-4 mb-3.5 border border-slate-200/60 dark:border-slate-700/60 shadow-sm"
            >
              <View className="w-11 h-11 rounded-full bg-sky-950 dark:bg-sky-500 items-center justify-center mr-3.5">
                <Text className="text-white font-bold text-xs">
                  {initialsOf(s.full_name)}
                </Text>
              </View>

              <Text className="flex-1 text-sky-950 dark:text-slate-100 font-bold text-base">
                {s.full_name}
              </Text>

              <Text className="text-slate-400 dark:text-slate-500 text-xl pl-2">
                ›
              </Text>
            </TouchableOpacity>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}