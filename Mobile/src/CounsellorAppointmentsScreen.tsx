import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";
import { fetchMyAppointmentsAsCounsellor, ApiAppointment } from "./api";

interface CounsellorAppointmentsScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

const STATUS_CLASSES: Record<string, string> = {
  upcoming: "text-sky-500 dark:text-sky-400",
  completed: "text-emerald-500 dark:text-emerald-400",
  cancelled: "text-slate-400 dark:text-slate-500",
};

export default function CounsellorAppointmentsScreen({
  user,
  onOpenMenu,
  onNavigate,
  onBack,
}: CounsellorAppointmentsScreenProps) {
  const [appointments, setAppointments] = useState<ApiAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchMyAppointmentsAsCounsellor();
        setAppointments(data);
      } catch (e: any) {
        setError(e?.message || "Failed to load your appointments.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <SafeAreaView className="flex-1 bg-slate-200 dark:bg-slate-900" edges={["top", "bottom"]}>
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
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} className="my-2 self-start">
          <Text className="text-slate-600 dark:text-sky-300 font-medium text-sm">← Back</Text>
        </TouchableOpacity>

        <Text className="text-2xl font-bold text-sky-950 dark:text-sky-100 text-center mt-2 mb-5">
          My Appointments
        </Text>

        {loading && <ActivityIndicator color="#38bdf8" className="mt-6" size="large" />}

        {!loading && error && (
          <Text className="text-red-500 dark:text-red-400 text-sm text-center mt-6">
            {error}
          </Text>
        )}

        {!loading && !error && appointments.length === 0 && (
          <Text className="text-slate-500 dark:text-slate-400 text-xs text-center mt-6">
            No appointments booked with you yet.
          </Text>
        )}

        {!loading &&
          !error &&
          appointments.map((a) => {
            const statusClass = STATUS_CLASSES[a.status] || "text-slate-600 dark:text-slate-400";

            return (
              <View
                key={a.id}
                className="bg-white dark:bg-slate-800 rounded-2xl p-4 mb-3 shadow-sm border border-slate-100 dark:border-slate-700/60"
              >
                <Text className="text-sky-950 dark:text-slate-100 font-bold text-base">
                  {a.student_name}
                </Text>

                <Text className="text-slate-600 dark:text-slate-300 text-xs mt-1">
                  {new Date(a.appointment_date).toLocaleDateString()} ·{" "}
                  {new Date(a.appointment_date).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </Text>

                <Text className={`text-xs font-semibold mt-1 capitalize ${statusClass}`}>
                  {a.status}
                </Text>

                {!!a.notes && (
                  <Text className="text-slate-500 dark:text-slate-400 text-xs mt-1.5 italic">
                    {a.notes}
                  </Text>
                )}
              </View>
            );
          })}
      </ScrollView>
    </SafeAreaView>
  );
}