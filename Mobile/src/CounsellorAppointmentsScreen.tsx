import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";
import {
  fetchMyAppointmentsAsCounsellor,
  updateAppointment,
  ApiAppointment,
} from "./api";

interface CounsellorAppointmentsScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

type AppointmentStatus = "upcoming" | "completed" | "cancelled" | "unattended";

// High-contrast badge styling tailored for dark mode readability
const STATUS_STYLES: Record<string, { container: string; label: string }> = {
  upcoming: {
    container: "bg-sky-500/20 border border-sky-400/40",
    label: "text-sky-300 dark:text-sky-300 font-semibold",
  },
  completed: {
    container: "bg-emerald-500/20 border border-emerald-400/40",
    label: "text-emerald-300 dark:text-emerald-300 font-semibold",
  },
  cancelled: {
    container: "bg-slate-500/20 border border-slate-400/40",
    label: "text-slate-300 dark:text-slate-300 font-semibold",
  },
  unattended: {
    container: "bg-amber-500/20 border border-amber-400/40",
    label: "text-amber-300 dark:text-amber-300 font-semibold",
  },
};

// Helper for professional status display labels
const getStatusDisplayLabel = (status: string): string => {
  switch (status?.toLowerCase()) {
    case "unattended":
      return "Missed";
    case "upcoming":
      return "Upcoming";
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
    default:
      return status;
  }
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

  // Selected appointment state for detail view modal
  const [selectedAppointment, setSelectedAppointment] = useState<ApiAppointment | null>(null);
  const [updating, setUpdating] = useState(false);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMyAppointmentsAsCounsellor();

      const now = new Date();
      const updatedData: ApiAppointment[] = data.map((appt) => {
        const apptDate = new Date(appt.appointment_date);
        if (apptDate < now && appt.status === "upcoming") {
          return { ...appt, status: "unattended" as AppointmentStatus };
        }
        return appt as ApiAppointment;
      });

      setAppointments(updatedData);
    } catch (e: any) {
      setError(e?.message || "Failed to load your appointments.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const handleStatusUpdate = async (newStatus: AppointmentStatus) => {
    if (!selectedAppointment) return;

    setUpdating(true);
    try {
      await updateAppointment(selectedAppointment.id, { status: newStatus });

      setAppointments((prev) =>
        prev.map((item) =>
          item.id === selectedAppointment.id ? { ...item, status: newStatus } : item
        )
      );
      setSelectedAppointment((prev) => (prev ? { ...prev, status: newStatus } : null));
      Alert.alert("Success", `Appointment status updated to ${getStatusDisplayLabel(newStatus)}.`);
    } catch (e: any) {
      Alert.alert("Error", e?.message || "Could not update appointment status.");
    } finally {
      setUpdating(false);
    }
  };

  const getStudentName = (a: ApiAppointment): string => {
    return (
      a.student_name ||
      (a as any).student?.name ||
      (a as any).student?.full_name ||
      (a as any).student_email ||
      "Student"
    );
  };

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
            const studentName = getStudentName(a);
            const badgeStyle = STATUS_STYLES[a.status] || {
              container: "bg-slate-500/20 border border-slate-400/40",
              label: "text-slate-300 font-semibold",
            };

            return (
              <TouchableOpacity
                key={a.id}
                activeOpacity={0.8}
                onPress={() => setSelectedAppointment(a)}
                className="bg-white dark:bg-slate-800 rounded-2xl p-4 mb-3 shadow-sm border border-slate-100 dark:border-slate-700/60 flex-row justify-between items-center"
              >
                <View className="flex-1 pr-2">
                  <Text className="text-sky-950 dark:text-slate-100 font-bold text-base">
                    {studentName}
                  </Text>

                  <Text className="text-slate-600 dark:text-slate-300 text-xs mt-1">
                    {new Date(a.appointment_date).toLocaleDateString()} ·{" "}
                    {new Date(a.appointment_date).toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </Text>
                </View>

                {/* High contrast status badge */}
                <View className={`px-3 py-1 rounded-full ${badgeStyle.container}`}>
                  <Text className={`text-xs ${badgeStyle.label}`}>
                    {getStatusDisplayLabel(a.status)}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
      </ScrollView>

      {/* Student Detail & Action Modal */}
      {selectedAppointment && (
        <Modal
          animationType="slide"
          transparent={true}
          visible={!!selectedAppointment}
          onRequestClose={() => setSelectedAppointment(null)}
        >
          <View className="flex-1 justify-end bg-black/50">
            <View className="bg-white dark:bg-slate-800 rounded-t-3xl p-6 border-t border-slate-200 dark:border-slate-700">
              <View className="flex-row justify-between items-center mb-4">
                <Text className="text-xl font-bold text-sky-950 dark:text-slate-100">
                  Appointment Details
                </Text>
                <TouchableOpacity onPress={() => setSelectedAppointment(null)}>
                  <Text className="text-slate-400 font-bold text-lg">✕</Text>
                </TouchableOpacity>
              </View>

              <Text className="text-base font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Student: {getStudentName(selectedAppointment)}
              </Text>

              <Text className="text-sm text-slate-500 dark:text-slate-400 mb-2">
                Date: {new Date(selectedAppointment.appointment_date).toLocaleString()}
              </Text>

              {!!selectedAppointment.notes && (
                <View className="bg-slate-100 dark:bg-slate-900 p-3 rounded-xl my-2">
                  <Text className="text-xs italic text-slate-600 dark:text-slate-400">
                    "{selectedAppointment.notes}"
                  </Text>
                </View>
              )}

              <Text className="text-xs font-bold text-slate-400 uppercase mt-4 mb-2 tracking-wider">
                Update Appointment Status
              </Text>

              {updating ? (
                <ActivityIndicator color="#38bdf8" className="my-4" />
              ) : (
                <View className="flex-row flex-wrap gap-2">
                  <TouchableOpacity
                    onPress={() => handleStatusUpdate("completed")}
                    className="flex-1 bg-emerald-500 p-3 rounded-xl items-center"
                  >
                    <Text className="text-white font-bold text-sm">Completed</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => handleStatusUpdate("cancelled")}
                    className="flex-1 bg-slate-500 p-3 rounded-xl items-center"
                  >
                    <Text className="text-white font-bold text-sm">Cancelled</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => handleStatusUpdate("unattended")}
                    className="flex-1 bg-amber-500 p-3 rounded-xl items-center"
                  >
                    <Text className="text-white font-bold text-sm">Mark Missed</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}