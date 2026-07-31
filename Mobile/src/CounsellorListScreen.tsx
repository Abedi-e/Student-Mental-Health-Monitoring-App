import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";
import { fetchCounsellors, ApiCounsellor } from "./api";

interface CounsellorListScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
  onSelectCounsellor: (counsellor: ApiCounsellor) => void;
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

export default function CounsellorListScreen({
  user,
  onOpenMenu,
  onNavigate,
  onBack,
  onSelectCounsellor,
}: CounsellorListScreenProps) {
  const [counsellors, setCounsellors] = useState<ApiCounsellor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchCounsellors();
        setCounsellors(data);
      } catch (e: any) {
        setError(e?.message || "Failed to load counsellors.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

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
          Talk to a Counsellor
        </Text>
        <Text className="text-slate-600 dark:text-slate-400 text-sm text-center mt-2 mb-6">
          Choose who you'd like to chat with.
        </Text>

        {loading && <ActivityIndicator color="#38bdf8" size="large" className="mt-6" />}

        {!loading && error && (
          <Text className="text-red-500 dark:text-red-400 text-sm text-center mt-6">
            {error}
          </Text>
        )}

        {!loading && !error && counsellors.length === 0 && (
          <Text className="text-slate-600 dark:text-slate-400 text-sm text-center mt-6 leading-relaxed">
            No counsellors are available right now. Please check back later.
          </Text>
        )}

        {!loading &&
          !error &&
          counsellors.map((c) => (
            <TouchableOpacity
              key={c.id}
              onPress={() => onSelectCounsellor(c)}
              activeOpacity={0.8}
              className="flex-row items-center bg-white dark:bg-slate-800 rounded-2xl px-4 py-4 mb-3.5 border border-slate-200/60 dark:border-slate-700/60 shadow-sm"
            >
              <View className="w-12 h-12 rounded-full bg-sky-500 items-center justify-center mr-3.5">
                <Text className="text-white font-bold text-sm">
                  {initialsOf(c.name)}
                </Text>
              </View>

              <View className="flex-1">
                <Text className="text-sky-950 dark:text-slate-100 font-bold text-base">
                  {c.name}
                </Text>
                {!!c.specialization && (
                  <Text className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                    {c.specialization}
                  </Text>
                )}
                <View className="flex-row items-center gap-1.5 mt-1.5">
                  <View
                    className={`w-2 h-2 rounded-full ${
                      c.is_available ? "bg-emerald-500" : "bg-slate-400"
                    }`}
                  />
                  <Text
                    className={`text-xs font-semibold ${
                      c.is_available
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-slate-400 dark:text-slate-500"
                    }`}
                  >
                    {c.is_available ? "Available" : "Currently unavailable"}
                  </Text>
                </View>
              </View>

              <Text className="text-slate-400 dark:text-slate-500 text-xl pl-2">
                ›
              </Text>
            </TouchableOpacity>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}