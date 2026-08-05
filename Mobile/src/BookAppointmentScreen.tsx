import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
  FlatList,
  useColorScheme,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import AppHeader from "./AppHeader";
import { Calendar } from "react-native-calendars";
import { SafeAreaView } from "react-native-safe-area-context";
import { Page, UserProfile } from "./types";
import {
  ApiAppointment,
  ApiCounsellor,
  createAppointment,
  fetchAppointments,
  fetchCounsellors,
  updateAppointment,
} from "./api";
import {
  scheduleAppointmentReminder,
  cancelAppointmentReminder,
} from "./notificationService";
import { MapPin } from "lucide-react-native";

interface BookAppointmentScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

/**
 * Converts JS getUTCDay() (0=Sun, 1=Mon...6=Sat) 
 * to Django/Python weekday (0=Mon, 1=Tue...6=Sun)
 */
function toBackendWeekday(jsWeekday: number): number {
  return (jsWeekday + 6) % 7;
}

/**
 * UTC-safe ISO date string parser to prevent timezone shifts from changing the weekday
 */
function weekdayOfISODate(dateISO: string): number {
  const [y, m, d] = dateISO.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function formatSlotTime(hhmmss: string): string {
  const [hStr, mStr] = hhmmss.split(":");
  let h = parseInt(hStr, 10);
  const period = h >= 12 ? "PM" : "AM";
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return `${h}:${mStr} ${period}`;
}

function formatDateLabel(dateISO: string): string {
  const [y, m, d] = dateISO.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][date.getUTCDay()];
  const month = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ][date.getUTCMonth()];
  return `${weekday}, ${date.getUTCDate()} ${month}`;
}

export default function BookAppointmentScreen({
  user,
  onOpenMenu,
  onNavigate,
  onBack,
}: BookAppointmentScreenProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  const [counsellors, setCounsellors] = useState<ApiCounsellor[]>([]);
  const [appointments, setAppointments] = useState<ApiAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Modal State for Counsellor Selection
  const [isPickerVisible, setIsPickerVisible] = useState(false);

  const [reschedulingId, setReschedulingId] = useState<string | null>(null);
  const [selectedCounsellorId, setSelectedCounsellorId] = useState<string | null>(null);
  const [selectedDateISO, setSelectedDateISO] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [notes, setNotes] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [counsellorList, appointmentList] = await Promise.all([
        fetchCounsellors(),
        fetchAppointments(),
      ]);
      setCounsellors(counsellorList);
      setAppointments(appointmentList);

      if (counsellorList.length > 0) {
        setSelectedCounsellorId((prev) => prev ?? counsellorList[0].id);
      }
    } catch (e: any) {
      setLoadError(e?.message || "Failed to load booking information.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Re-fetch data every time screen receives focus
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const counsellor = counsellors.find((c) => String(c.id) === String(selectedCounsellorId)) || null;

  const isDayDisabled = useCallback(
    (dateString: string) => {
      if (!counsellor || !counsellor.availability_slots) return true;

      const targetWeekday = toBackendWeekday(weekdayOfISODate(dateString));
      const worksThisDay = counsellor.availability_slots.some(
        (slot) => Number(slot.weekday) === targetWeekday
      );

      const todayStr = new Date().toISOString().slice(0, 10);
      return !worksThisDay || dateString < todayStr;
    },
    [counsellor]
  );

  // Slots mapped with location data
  const timesForSelectedDate = useMemo(() => {
    if (!selectedDateISO || !counsellor || !counsellor.availability_slots) return [];

    const targetWeekday = toBackendWeekday(weekdayOfISODate(selectedDateISO));
    return counsellor.availability_slots
      .filter((slot) => Number(slot.weekday) === targetWeekday)
      .sort((a, b) => a.slot_time.localeCompare(b.slot_time));
  }, [selectedDateISO, counsellor]);

  // Selected slot details (for location extraction)
  const selectedSlot = useMemo(() => {
    return timesForSelectedDate.find((s) => s.slot_time === selectedTime) || null;
  }, [timesForSelectedDate, selectedTime]);

  // Calendar Markings
  const calendarMarkings = useMemo(() => {
    const config: Record<string, any> = {};
    if (!counsellor || !counsellor.availability_slots) return config;

    const availableWeekdays = [
      ...new Set(counsellor.availability_slots.map((s) => Number(s.weekday))),
    ];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < 60; i++) {
      const dateObj = new Date(today);
      dateObj.setDate(today.getDate() + i);

      const year = dateObj.getFullYear();
      const month = String(dateObj.getMonth() + 1).padStart(2, "0");
      const day = String(dateObj.getDate()).padStart(2, "0");
      const dateString = `${year}-${month}-${day}`;

      const backendWeekday = toBackendWeekday(weekdayOfISODate(dateString));

      if (availableWeekdays.includes(backendWeekday)) {
        config[dateString] = {
          markingType: "custom",
          marked: true,
          dotColor: "#38bdf8",
          customStyles: {
            container: {
              backgroundColor: isDark ? "#0284c730" : "#e0f2fe",
              borderRadius: 8,
              borderWidth: 1,
              borderColor: "#38bdf8",
            },
            text: {
              color: isDark ? "#38bdf8" : "#0284c7",
              fontWeight: "bold",
            },
          },
        };
      }
    }

    if (selectedDateISO) {
      config[selectedDateISO] = {
        ...config[selectedDateISO],
        markingType: "custom",
        selected: true,
        customStyles: {
          container: {
            backgroundColor: "#38bdf8",
            borderRadius: 8,
          },
          text: {
            color: "#ffffff",
            fontWeight: "bold",
          },
        },
      };
    }

    return config;
  }, [selectedDateISO, counsellor, isDark]);

  const resetForm = () => {
    setReschedulingId(null);
    setSelectedCounsellorId(counsellors[0]?.id ?? null);
    setSelectedDateISO(null);
    setSelectedTime(null);
    setNotes("");
  };

  const handleStartReschedule = (appt: ApiAppointment) => {
    setReschedulingId(appt.id);
    setSelectedCounsellorId(appt.counsellor);
    setSelectedDateISO(appt.appointment_date.slice(0, 10));
    setSelectedTime(appt.appointment_date.slice(11, 19));
    setNotes(appt.notes || "");
  };

  const handleCancelAppointment = (appt: ApiAppointment) => {
    Alert.alert("Cancel appointment?", "This will mark the appointment as cancelled.", [
      { text: "No", style: "cancel" },
      {
        text: "Yes, cancel",
        style: "destructive",
        onPress: async () => {
          try {
            await updateAppointment(appt.id, { status: "cancelled" });
            
            setAppointments((prev) =>
              prev.map((a) => (String(a.id) === String(appt.id) ? { ...a, status: "cancelled" } : a))
            );

            await cancelAppointmentReminder(appt.id);
          } catch (e: any) {
            Alert.alert("Couldn't cancel", e?.message || "Please try again.");
          }
        },
      },
    ]);
  };

  const handleConfirm = async () => {
    if (!selectedCounsellorId || !selectedDateISO || !selectedTime) {
      Alert.alert(
        "Missing info",
        "Please select a counsellor, date, and time before confirming."
      );
      return;
    }

    const formattedTime =
      selectedTime.split(":").length === 2
        ? `${selectedTime}:00`
        : selectedTime;

    const appointmentDateISO = `${selectedDateISO}T${formattedTime}`;
    const counsellorName = counsellor?.name || "your counsellor";
    const location = selectedSlot?.location || "Consultation Office";

    setSubmitting(true);
    try {
      if (reschedulingId) {
        const updated = await updateAppointment(reschedulingId, {
          counsellor: selectedCounsellorId,
          appointment_date: appointmentDateISO,
          notes: notes.trim(),
        });
        setAppointments((prev) =>
          prev.map((a) => (String(a.id) === String(updated.id) ? updated : a))
        );

        await scheduleAppointmentReminder(
          updated.id,
          counsellorName,
          location,
          new Date(`${selectedDateISO}T${formattedTime}`),
          30
        );

        Alert.alert(
          "Appointment updated",
          `Rescheduled with ${counsellorName} for ${formatDateLabel(selectedDateISO)} at ${formatSlotTime(
            selectedTime
          )} (${location}).`,
          [{ text: "OK", onPress: resetForm }]
        );
      } else {
        const created = await createAppointment({
          counsellor: selectedCounsellorId,
          appointment_date: appointmentDateISO,
          notes: notes.trim(),
        });
        setAppointments((prev) => [...prev, created]);

        await scheduleAppointmentReminder(
          created.id,
          counsellorName,
          location,
          new Date(`${selectedDateISO}T${formattedTime}`),
          30
        );

        Alert.alert(
          "Booking confirmed",
          `Your appointment with ${counsellorName} is set for ${formatDateLabel(
            selectedDateISO
          )} at ${formatSlotTime(selectedTime)} (${location}).`,
          [{ text: "OK", onPress: resetForm }]
        );
      }
    } catch (e: any) {
      console.error("Booking Error Details:", e?.response?.data || e);
      const backendError = e?.response?.data
        ? typeof e.response.data === "string"
          ? e.response.data
          : JSON.stringify(e.response.data)
        : e?.message;
      Alert.alert(
        reschedulingId ? "Couldn't reschedule" : "Couldn't book appointment",
        backendError || "Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const upcoming = appointments.filter((a) => a.status && a.status.toLowerCase() === "upcoming");

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-slate-100 dark:bg-slate-900">
        <AppHeader
          userName={user.name}
          onMenuPress={onOpenMenu}
          onAvatarPress={() => onNavigate("profile")}
        />
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#38bdf8" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-100 dark:bg-slate-900">
      <AppHeader
        userName={user.name}
        onMenuPress={onOpenMenu}
        onAvatarPress={() => onNavigate("profile")}
      />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
        className="px-6 mt-2"
      >
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          className="my-2 self-start"
        >
          <Text className="text-slate-600 dark:text-slate-400 font-medium text-sm">
            ← Back
          </Text>
        </TouchableOpacity>

        <Text className="text-sky-950 dark:text-sky-100 font-bold text-2xl text-center mt-1">
          Book Appointment
        </Text>
        <Text className="text-slate-600 dark:text-slate-300 text-sm text-center mt-2 mb-5 leading-5">
          Choose a suitable time to speak with a counsellor privately.
        </Text>

        {loadError && (
          <View className="bg-red-500/10 dark:bg-red-500/20 rounded-xl p-3.5 mb-4 border border-red-500/20">
            <Text className="text-red-500 text-xs">{loadError}</Text>
            <TouchableOpacity onPress={loadData} activeOpacity={0.7}>
              <Text className="text-red-500 font-semibold text-xs mt-1.5">
                Tap to retry
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {upcoming.length > 0 && (
          <View className="mb-6">
            <Text className="text-sky-950 dark:text-sky-100 font-bold text-base mb-3">
              Your Upcoming Appointments
            </Text>
            {upcoming.map((a) => {
                const apptCounsellor = counsellors.find((c) => String(c.id) === String(a.counsellor));
                const counsellorName = a.counsellor_name || apptCounsellor?.name || "Counsellor";
                
                // 1. Check if direct field exists on appointment object
                let location = (a as any).location || (a as any).location_name;

                // 2. If not found, look up the location from the counsellor's availability slots
                if (!location && apptCounsellor?.availability_slots) {
                  const apptTime = a.appointment_date.slice(11, 19); // "HH:MM:SS" or "HH:MM"
                  const apptWeekday = toBackendWeekday(weekdayOfISODate(a.appointment_date.slice(0, 10)));
                  
                  const matchedSlot = apptCounsellor.availability_slots.find(
                    (slot) => Number(slot.weekday) === apptWeekday && slot.slot_time.startsWith(apptTime.slice(0, 5))
                  );
                  
                  if (matchedSlot?.location) {
                    location = matchedSlot.location;
                  }
                }

                // Fallback if still not found
                location = location || "Consultation Office";

              return (
                <View
                  key={a.id}
                  className="bg-white dark:bg-slate-800 rounded-2xl p-5 mb-3 shadow-sm border border-sky-900/5 dark:border-slate-700"
                >
                  <Text className="text-sky-950 dark:text-sky-100 font-bold text-base">
                    {counsellorName}
                  </Text>
                  
                  <Text className="text-slate-600 dark:text-slate-300 text-sm mt-1">
                    {formatDateLabel(a.appointment_date.slice(0, 10))} ·{" "}
                    {formatSlotTime(a.appointment_date.slice(11, 19))}
                  </Text>

                  <View className="flex-row items-center mt-2">
                    <MapPin size={14} color={isDark ? "#94a3b8" : "#64748b"} />
                    <Text className="text-slate-500 dark:text-slate-400 text-xs font-medium ml-1.5">
                      {location}
                    </Text>
                  </View>

                  {!!a.notes && (
                    <Text className="text-slate-500 dark:text-slate-400 text-xs mt-2 italic">
                      "{a.notes}"
                    </Text>
                  )}

                  <View className="flex-row gap-2.5 mt-4">
                    <TouchableOpacity
                      onPress={() => handleStartReschedule(a)}
                      activeOpacity={0.7}
                      className="flex-1 py-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 items-center border border-sky-200 dark:border-sky-800"
                    >
                      <Text className="text-sky-600 dark:text-sky-400 font-semibold text-xs">
                        Reschedule
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleCancelAppointment(a)}
                      activeOpacity={0.7}
                      className="flex-1 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 items-center border border-red-200 dark:border-red-900/50"
                    >
                      <Text className="text-red-600 dark:text-red-400 font-semibold text-xs">
                        Cancel
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <Text className="text-sky-950 dark:text-sky-100 font-bold text-base mb-3">
          {reschedulingId ? "Reschedule Appointment" : "Book New Appointment"}
        </Text>

        <Text className="text-sky-950 dark:text-sky-100 font-semibold text-sm mb-2 mt-3">
          Counsellor
        </Text>
        {counsellors.length === 0 ? (
          <Text className="text-slate-500 dark:text-slate-400 text-xs mb-4 mt-1">
            No counsellors are available to book right now.
          </Text>
        ) : (
          <TouchableOpacity
            onPress={() => setIsPickerVisible(true)}
            activeOpacity={0.8}
            className="bg-white dark:bg-slate-800 rounded-2xl px-5 py-3.5 mb-3 flex-row items-center justify-between border border-sky-900/10 dark:border-slate-700 shadow-sm"
          >
            <View className="flex-1 pr-2">
              <Text className="text-sky-950 dark:text-sky-100 font-bold text-base">
                {counsellor?.name || "Select a Counsellor"}
              </Text>
              {!!counsellor?.specialization && (
                <Text className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                  {counsellor.specialization}
                </Text>
              )}
            </View>
            <Text className="text-slate-400 dark:text-slate-500 font-bold text-sm">
              ▼
            </Text>
          </TouchableOpacity>
        )}

        <Text className="text-sky-950 dark:text-sky-100 font-semibold text-sm mb-2 mt-3">
          Date
        </Text>

        <View className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden shadow-sm p-2 mb-2 border border-sky-900/10 dark:border-slate-700">
          <Calendar
            markingType={"custom"}
            current={selectedDateISO || undefined}
            markedDates={calendarMarkings}
            onDayPress={(day) => {
              if (isDayDisabled(day.dateString)) {
                Alert.alert(
                  "Unavailable Date",
                  "This counsellor does not have availability set for this day."
                );
                return;
              }
              setSelectedDateISO(day.dateString);
              setSelectedTime(null);
            }}
            theme={{
              backgroundColor: "transparent",
              calendarBackground: "transparent",
              textSectionTitleColor: isDark ? "#94a3b8" : "#64748b",
              selectedDayBackgroundColor: "#38bdf8",
              selectedDayTextColor: "#ffffff",
              todayTextColor: "#38bdf8",
              dayTextColor: isDark ? "#f8fafc" : "#0f172a",
              textDisabledColor: isDark ? "#334155" : "#cbd5e1",
              arrowColor: "#38bdf8",
              monthTextColor: isDark ? "#f8fafc" : "#0f172a",
              textDayFontWeight: "600",
              textMonthFontWeight: "700",
              textDayHeaderFontWeight: "600",
              textDayFontSize: 14,
              textMonthFontSize: 16,
              textDayHeaderFontSize: 13,
            }}
            style={{ borderRadius: 16 }}
          />
        </View>

        {counsellor && (
          <Text className="text-slate-500 dark:text-slate-400 text-xs text-center mt-1">
            {counsellor.name} is available on:{" "}
            {counsellor.availability_slots &&
            counsellor.availability_slots.length > 0
              ? [
                  ...new Set(
                    counsellor.availability_slots.map((s) => s.weekday_display)
                  ),
                ].join(", ")
              : "No availability set."}
          </Text>
        )}

        <Text className="text-sky-950 dark:text-sky-100 font-semibold text-sm mb-2 mt-4">
          Time
        </Text>
        {!selectedDateISO ? (
          <Text className="text-slate-500 dark:text-slate-400 text-xs mb-4 mt-1">
            Please select a date on the calendar above to view open times.
          </Text>
        ) : timesForSelectedDate.length === 0 ? (
          <Text className="text-slate-500 dark:text-slate-400 text-xs mb-4 mt-1">
            No available slots on this date.
          </Text>
        ) : (
          <View className="mb-4 mt-1">
            <View className="flex-row flex-wrap gap-2.5 mb-2">
              {timesForSelectedDate.map((slot) => {
                const isSelected = selectedTime === slot.slot_time;
                return (
                  <TouchableOpacity
                    key={slot.id || slot.slot_time}
                    onPress={() => setSelectedTime(slot.slot_time)}
                    activeOpacity={0.8}
                    className={`rounded-xl px-4 py-2.5 shadow-sm border ${
                      isSelected
                        ? "bg-sky-400 dark:bg-sky-500 border-sky-400 dark:border-sky-500"
                        : "bg-white dark:bg-slate-800 border-sky-900/10 dark:border-slate-700"
                    }`}
                  >
                    <Text
                      className={`font-semibold text-xs ${
                        isSelected
                          ? "text-white"
                          : "text-sky-950 dark:text-sky-100"
                      }`}
                    >
                      {formatSlotTime(slot.slot_time)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* LOCATION DISPLAY */}
            {selectedSlot && (
              <View className="flex-row items-center bg-emerald-50 dark:bg-emerald-950/40 p-3 rounded-xl border border-emerald-200 dark:border-emerald-800/50 mt-1.5">
                <MapPin size={16} color="#10b981" />
                <Text className="text-xs text-emerald-800 dark:text-emerald-300 font-medium ml-2 flex-1">
                  Location: {selectedSlot.location || "Office Location (Consultation Office)"}
                </Text>
              </View>
            )}
          </View>
        )}

        <Text className="text-sky-950 dark:text-sky-100 font-semibold text-sm mb-2 mt-3">
          Notes
        </Text>
        <TextInput
          placeholder="Additional notes (optional)"
          placeholderTextColor="#94a3b8"
          value={notes}
          onChangeText={setNotes}
          className="bg-white dark:bg-slate-800 rounded-2xl px-5 py-4 mb-5 text-sky-950 dark:text-slate-100 text-sm min-h-[100px] border border-sky-900/10 dark:border-slate-700 shadow-sm"
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        <TouchableOpacity
          onPress={handleConfirm}
          activeOpacity={0.85}
          disabled={submitting}
          className={`bg-sky-400 dark:bg-sky-500 rounded-2xl py-4 items-center mb-3 ${
            submitting
              ? "opacity-60"
              : "active:bg-sky-500 dark:active:bg-sky-600"
          }`}
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text className="text-white font-semibold text-base">
              {reschedulingId ? "Save changes" : "Confirm booking"}
            </Text>
          )}
        </TouchableOpacity>

        {reschedulingId && (
          <TouchableOpacity
            onPress={resetForm}
            activeOpacity={0.7}
            className="items-center py-2.5 mb-2"
          >
            <Text className="text-slate-500 dark:text-slate-400 font-medium text-xs">
              Cancel editing
            </Text>
          </TouchableOpacity>
        )}
        <Text className="text-slate-600 dark:text-slate-400 text-xs text-center">
          Your appointment request will remain confidential.
        </Text>
      </ScrollView>

      {/* COUNSELLOR SELECTION MODAL */}
      <Modal
        visible={isPickerVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsPickerVisible(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setIsPickerVisible(false)}
          className="flex-1 bg-black/50 justify-center px-6"
        >
          <View
            onStartShouldSetResponder={() => true}
            className="bg-white dark:bg-slate-800 rounded-3xl max-h-[60%] overflow-hidden border border-sky-900/10 dark:border-slate-700 shadow-xl p-4"
          >
            <Text className="text-sky-950 dark:text-sky-100 font-bold text-lg mb-3 px-2">
              Select a Counsellor
            </Text>
            <FlatList
              data={counsellors}
              keyExtractor={(item) => String(item.id)}
              showsVerticalScrollIndicator={true}
              renderItem={({ item }) => {
                const isSelected = String(item.id) === String(selectedCounsellorId);
                return (
                  <TouchableOpacity
                    onPress={() => {
                      if (String(selectedCounsellorId) !== String(item.id)) {
                        setSelectedCounsellorId(item.id);
                        setSelectedDateISO(null);
                        setSelectedTime(null);
                      }
                      setIsPickerVisible(false);
                    }}
                    activeOpacity={0.7}
                    className={`py-3 px-4 rounded-xl mb-1.5 flex-row items-center justify-between ${
                      isSelected
                        ? "bg-sky-50 dark:bg-sky-950/40"
                        : "active:bg-slate-100 dark:active:bg-slate-700/50"
                    }`}
                  >
                    <View className="flex-1 pr-2">
                      <Text
                        className={`font-semibold text-base ${
                          isSelected
                            ? "text-sky-500 dark:text-sky-400"
                            : "text-sky-950 dark:text-sky-100"
                        }`}
                      >
                        {item.name}
                      </Text>
                      {!!item.specialization && (
                        <Text className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                          {item.specialization}
                        </Text>
                      )}
                    </View>
                    {isSelected && (
                      <Text className="text-sky-500 font-bold text-sm">✓</Text>
                    )}
                  </TouchableOpacity>
                );
              }}
            />
            <TouchableOpacity
              onPress={() => setIsPickerVisible(false)}
              activeOpacity={0.7}
              className="mt-3 py-3 items-center rounded-xl bg-slate-100 dark:bg-slate-700"
            >
              <Text className="text-slate-700 dark:text-slate-200 font-semibold text-sm">
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}