import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { Calendar as CalendarIcon, Clock, Plus, Trash2, MapPin } from "lucide-react-native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";

// Import custom architecture handlers
import {
  fetchMyAvailabilitySlots,
  createAvailabilitySlot,
  deleteAvailabilitySlot,
  ApiAvailabilitySlot,
} from "./api";

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export default function CounselorAvailabilityView() {
  const [slots, setSlots] = useState<ApiAvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(true);

  // Picker & Location States
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [location, setLocation] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // Fetch ground-truth slots from the database on mount
  useEffect(() => {
    loadAvailabilitySlots();
  }, []);

  const loadAvailabilitySlots = async () => {
    try {
      setLoading(true);
      const data = await fetchMyAvailabilitySlots();
      setSlots(data);
    } catch (error: any) {
      console.error("Fetch error details:", error);
      Alert.alert("Error", error.message || "Could not fetch availability configurations from backend.");
    } finally {
      setLoading(false);
    }
  };

  const onDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === "ios");
    if (selectedDate) setDate(selectedDate);
  };

  const onTimeChange = (event: DateTimePickerEvent, selectedTime?: Date) => {
    setShowTimePicker(Platform.OS === "ios");
    if (selectedTime) setTime(selectedTime);
  };

  // Helper formatting matchers
  const getWeekdayName = (d: Date): string => {
    const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return weekdays[d.getDay()];
  };

  // Returns 0 for Monday through 6 for Sunday to align with Django backend models
  const getWeekdayIndex = (d: Date): number => {
    const day = d.getDay();
    return day === 0 ? 6 : day - 1;
  };

  const formatDatePickerLabel = (d: Date): string => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const format24HourTime = (t: Date): string => {
    const hours = String(t.getHours()).padStart(2, "0");
    const minutes = String(t.getMinutes()).padStart(2, "0");
    return `${hours}:${minutes}:00`;
  };

  const format12HourDisplay = (timeStr: string): string => {
    if (!timeStr) return "";
    const [hours, minutes] = timeStr.split(":");
    const h = parseInt(hours, 10);
    const ampm = h >= 12 ? "PM" : "AM";
    const displayHour = h % 12 === 0 ? 12 : h % 12;
    return `${String(displayHour).padStart(2, "0")}:${minutes} ${ampm}`;
  };

  // Safe weekday resolver for slot records
  const resolveSlotWeekday = (slot: ApiAvailabilitySlot): string => {
    if (slot.weekday_display) return slot.weekday_display;
    if (typeof slot.weekday === "number" && slot.weekday >= 0 && slot.weekday < 7) {
      return WEEKDAYS[slot.weekday];
    }
    return "Scheduled Day";
  };

  // POST new slot layout configurations via central architecture
  const handleAddSlot = async () => {
    const weekdayIndex = getWeekdayIndex(date);
    const weekdayName = getWeekdayName(date);
    const backendTimeStr = format24HourTime(time);

    try {
      await createAvailabilitySlot({
        weekday: weekdayIndex,
        slot_time: backendTimeStr,
        ...(location.trim() ? { location: location.trim() } : {}),
      });

      Alert.alert(
        "Success",
        `Published availability for ${weekdayName} at ${format12HourDisplay(backendTimeStr)}${
          location.trim() ? ` (${location.trim()})` : ""
        }`
      );

      setLocation(""); // Reset input field
      loadAvailabilitySlots();
    } catch (error: any) {
      console.error("Submit error details:", error);
      Alert.alert("Submission Failed", error.message || "Could not write slot entry to database.");
    }
  };

  // DELETE availability slot via secure configuration parameters
  const handleRemoveSlot = async (id: string) => {
    try {
      await deleteAvailabilitySlot(id);
      setSlots((currentSlots) => currentSlots.filter((slot) => slot.id !== id));
    } catch (error: any) {
      console.error("Delete error details:", error);
      Alert.alert("Deletion Failed", error.message || "Could not remove the slot configuration.");
    }
  };

  return (
    <View className="flex-1 p-5 bg-slate-100 dark:bg-slate-900">
      <Text className="text-xl font-bold text-sky-950 dark:text-sky-100 mb-1">
        Manage Your Schedule
      </Text>
      <Text className="text-xs text-slate-500 dark:text-slate-400 mb-5">
        Configure the dates, times, and locations you are available for student sessions.
      </Text>

      {/* Picker & Details Selection Panel */}
      <View className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/60 mb-6 shadow-sm">
        <View className="flex-row gap-3 mb-3">
          <TouchableOpacity
            style={{ flex: 1 }}
            className="flex-row items-center gap-2 bg-slate-100 dark:bg-slate-700/50 py-3 px-3.5 rounded-xl border border-slate-200 dark:border-slate-600"
            onPress={() => setShowDatePicker(true)}
            activeOpacity={0.7}
          >
            <CalendarIcon size={18} color="#0284c7" />
            <Text className="text-xs text-slate-700 dark:text-slate-200 font-medium shrink" numberOfLines={1}>
              {formatDatePickerLabel(date)} ({getWeekdayName(date).slice(0, 3)})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{ flex: 1 }}
            className="flex-row items-center gap-2 bg-slate-100 dark:bg-slate-700/50 py-3 px-3.5 rounded-xl border border-slate-200 dark:border-slate-600"
            onPress={() => setShowTimePicker(true)}
            activeOpacity={0.7}
          >
            <Clock size={18} color="#38bdf8" />
            <Text className="text-xs text-slate-700 dark:text-slate-200 font-medium shrink" numberOfLines={1}>
              {format12HourDisplay(format24HourTime(time))}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Location Input Field */}
        <View className="flex-row items-center gap-2 bg-slate-100 dark:bg-slate-700/50 py-2.5 px-3.5 rounded-xl border border-slate-200 dark:border-slate-600 mb-4">
          <MapPin size={18} color="#10b981" />
          <TextInput
            value={location}
            onChangeText={setLocation}
            placeholder="Office Location (e.g. Student Center Room 102)"
            placeholderTextColor="#94a3b8"
            style={{ paddingVertical: 0 }}
            className="flex-1 text-xs text-slate-800 dark:text-slate-100 font-medium"
          />
        </View>

        {showDatePicker && (
          <DateTimePicker
            value={date}
            mode="date"
            display="default"
            minimumDate={new Date()}
            onChange={onDateChange}
          />
        )}

        {showTimePicker && (
          <DateTimePicker
            value={time}
            mode="time"
            display="default"
            is24Hour={false}
            onChange={onTimeChange}
          />
        )}

        <TouchableOpacity
          className="flex-row bg-sky-500 dark:bg-sky-600 py-3 rounded-xl justify-center items-center gap-2 active:bg-sky-600 dark:active:bg-sky-700"
          onPress={handleAddSlot}
          activeOpacity={0.8}
        >
          <Plus size={20} color="#FFFFFF" />
          <Text className="text-white font-semibold text-base">Publish This Slot</Text>
        </TouchableOpacity>
      </View>

      {/* Active Availability Feed */}
      <Text className="text-base font-semibold text-sky-950 dark:text-sky-100 mb-3">
        Your Active Windows
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color="#38bdf8" className="mt-6" />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
        >
          {slots.length === 0 ? (
            <Text className="text-center text-slate-400 dark:text-slate-500 mt-6 text-sm">
              No availability slots found in database.
            </Text>
          ) : (
            slots.map((slot) => (
              <View
                key={slot.id}
                className="bg-white dark:bg-slate-800 rounded-xl p-4 flex-row justify-between items-center mb-3 border border-slate-200 dark:border-slate-700/60 shadow-sm"
              >
                <View className="gap-1.5 flex-1 pr-3">
                  <View className="flex-row items-center">
                    <CalendarIcon size={16} color="#0284c7" />
                    <Text className="text-sm text-slate-800 dark:text-slate-200 font-medium ml-2">
                      {resolveSlotWeekday(slot)}
                    </Text>
                  </View>

                  <View className="flex-row items-center">
                    <Clock size={16} color="#38bdf8" />
                    <Text className="text-sm text-slate-800 dark:text-slate-200 font-medium ml-2">
                      {format12HourDisplay(slot.slot_time)}
                    </Text>
                  </View>

                  {slot?.location ? (
                    <View className="flex-row items-center">
                      <MapPin size={16} color="#10b981" />
                      <Text className="text-xs text-slate-600 dark:text-slate-400 font-medium ml-2" numberOfLines={1}>
                        {slot.location}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <TouchableOpacity
                  onPress={() => handleRemoveSlot(slot.id)}
                  className="p-2 rounded-lg bg-red-50 dark:bg-red-950/40"
                  activeOpacity={0.7}
                >
                  <Trash2 size={18} color="#ef4444" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}