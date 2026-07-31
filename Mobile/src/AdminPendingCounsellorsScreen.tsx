import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";
import { fetchPendingCounsellors, approveCounsellor, ApiPendingCounsellor } from "./api";

interface AdminPendingCounsellorsScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

export default function AdminPendingCounsellorsScreen({ user, onOpenMenu, onNavigate, onBack }: AdminPendingCounsellorsScreenProps) {
  const [pending, setPending] = useState<ApiPendingCounsellor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingOnId, setActingOnId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPendingCounsellors();
      setPending(data);
    } catch (e: any) {
      setError(e?.message || "Failed to load pending counsellors.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDecision = async (counsellor: ApiPendingCounsellor, approve: boolean) => {
    setActingOnId(counsellor.id);
    try {
      await approveCounsellor(counsellor.id, approve);
      setPending((prev) => prev.filter((c) => c.id !== counsellor.id));
    } catch (e: any) {
      Alert.alert("Couldn't update", e?.message || "Please try again.");
    } finally {
      setActingOnId(null);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-200 dark:bg-slate-900">
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => {}} />
      <ScrollView 
        className="px-6" 
        contentContainerStyle={{ paddingBottom: 48 }} 
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} className="my-2">
          <Text className="text-gray-600 dark:text-slate-400 font-medium text-sm">← Back</Text>
        </TouchableOpacity>

        <Text className="text-cyan-900 dark:text-cyan-200 font-bold text-2xl text-center mt-2">
          Pending Counsellors
        </Text>
        <Text className="text-gray-600 dark:text-slate-400 text-xs text-center mt-2 mb-5 leading-5">
          New counsellor accounts need your approval before students can book or chat with them.
        </Text>

        {loading && <ActivityIndicator color="#5dade2" className="mt-6" />}
        {!loading && error && <Text className="text-red-500 text-sm text-center mt-6">{error}</Text>}
        {!loading && !error && pending.length === 0 && (
          <Text className="text-gray-400 dark:text-slate-500 text-xs text-center mt-6">
            No pending applications right now.
          </Text>
        )}

        {!loading &&
          !error &&
          pending.map((c) => (
            <View key={c.id} className="bg-white dark:bg-slate-800 rounded-2xl p-4 mb-3.5 shadow-sm">
              <Text className="text-cyan-900 dark:text-cyan-100 font-bold text-base">{c.user.full_name}</Text>
              <Text className="text-gray-600 dark:text-slate-400 text-xs mt-0.5">{c.user.email}</Text>
              {!!c.specialization && (
                <Text className="text-sky-500 dark:text-sky-400 font-semibold text-xs mt-2">
                  {c.specialization}
                </Text>
              )}
              {!!c.bio && (
                <Text className="text-gray-600 dark:text-slate-300 text-xs mt-1.5 leading-5">
                  {c.bio}
                </Text>
              )}

              <View className="flex-row gap-2.5 mt-3.5">
                <TouchableOpacity
                  onPress={() => handleDecision(c, false)}
                  activeOpacity={0.7}
                  disabled={actingOnId === c.id}
                  className="flex-1 py-3 rounded-xl bg-red-100 dark:bg-red-950/60 items-center"
                >
                  <Text className="text-red-500 dark:text-red-400 font-semibold text-sm">Reject</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleDecision(c, true)}
                  activeOpacity={0.7}
                  disabled={actingOnId === c.id}
                  className="flex-1 py-3 rounded-xl bg-green-500 dark:bg-green-600 items-center"
                >
                  {actingOnId === c.id ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <Text className="text-white font-semibold text-sm">Approve</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}