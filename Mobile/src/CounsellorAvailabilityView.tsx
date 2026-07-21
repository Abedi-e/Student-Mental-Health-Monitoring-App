import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Platform, ActivityIndicator } from "react-native";
import { Calendar as CalendarIcon, Clock, Plus, Trash2 } from "lucide-react-native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";

// Import your custom architecture handlers
import { 
  fetchMyAvailabilitySlots, 
  createAvailabilitySlot, 
  deleteAvailabilitySlot, 
  ApiAvailabilitySlot 
} from "./api"; // <-- Make sure this path correctly points to your api.ts file

export default function CounselorAvailabilityView() {
  const [slots, setSlots] = useState<ApiAvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(true);

  // Picker States
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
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

  // Returns 0 for Monday through 6 for Sunday to align with your Django backend models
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

  // POST new slot layout configurations via central architecture
  const handleAddSlot = async () => {
    const weekdayIndex = getWeekdayIndex(date);
    const weekdayName = getWeekdayName(date);
    const backendTimeStr = format24HourTime(time);

    try {
      await createAvailabilitySlot({
        weekday: weekdayIndex,
        slot_time: backendTimeStr,
      });
      
      Alert.alert("Success", `Published availability for ${weekdayName} at ${format12HourDisplay(backendTimeStr)}`);
      
      // Instantly refresh the local UI list directly from database state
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
      
      // Drop smoothly from current React state list
      setSlots((currentSlots) => currentSlots.filter((slot) => slot.id !== id));
    } catch (error: any) {
      console.error("Delete error details:", error);
      Alert.alert("Deletion Failed", error.message || "Could not remove the slot configuration.");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Manage Your Schedule</Text>
      <Text style={styles.subtitle}>Configure the dates and times you are available for student sessions.</Text>

      {/* Picker Selection Panel */}
      <View style={styles.pickerSection}>
        <View style={styles.pickerRow}>
          <TouchableOpacity style={styles.selectorButton} onPress={() => setShowDatePicker(true)}>
            <CalendarIcon size={18} color="#17496E" />
            <Text style={styles.selectorText}>{formatDatePickerLabel(date)} ({getWeekdayName(date)})</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.selectorButton} onPress={() => setShowTimePicker(true)}>
            <Clock size={18} color="#5dade2" />
            <Text style={styles.selectorText}>{format12HourDisplay(format24HourTime(time))}</Text>
          </TouchableOpacity>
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

        <TouchableOpacity style={styles.addButton} onPress={handleAddSlot} activeOpacity={0.8}>
          <Plus size={20} color="#FFFFFF" />
          <Text style={styles.addButtonText}>Publish This Slot</Text>
        </TouchableOpacity>
      </View>

      {/* Active Availability Feed */}
      <Text style={styles.feedTitle}>Your Active Windows</Text>
      
      {loading ? (
        <ActivityIndicator size="large" color="#5dade2" style={{ marginTop: 25 }} />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {slots.length === 0 ? (
            <Text style={styles.emptyText}>No availability slots found in database.</Text>
          ) : (
            slots.map((slot) => (
              <View key={slot.id} style={styles.slotCard}>
                <View style={styles.slotInfo}>
                  <View style={styles.metaRow}>
                    <CalendarIcon size={16} color="#17496E" style={{ marginRight: 8 }} />
                    <Text style={styles.slotText}>{slot.weekday_display || getWeekdayName(date)}</Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Clock size={16} color="#5dade2" style={{ marginRight: 8 }} />
                    <Text style={styles.slotText}>{format12HourDisplay(slot.slot_time)}</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => handleRemoveSlot(slot.id)} style={styles.deleteButton}>
                  <Trash2 size={18} color="#E74C3C" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  sectionTitle: { fontSize: 20, fontWeight: "700", color: "#17496E", marginBottom: 4 },
  subtitle: { fontSize: 13, color: "#7F8C8D", marginBottom: 20 },
  pickerSection: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E3E9ED",
    marginBottom: 24,
  },
  pickerRow: { flexDirection: "row", gap: 12, marginBottom: 16 },
  selectorButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F2F4F7",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E3E9ED",
  },
  selectorText: { fontSize: 12, color: "#2C3E50", fontWeight: "500" },
  addButton: {
    flexDirection: "row",
    backgroundColor: "#5dade2",
    paddingVertical: 12,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  addButtonText: { color: "#FFFFFF", fontWeight: "600", fontSize: 15 },
  feedTitle: { fontSize: 16, fontWeight: "600", color: "#17496E", marginBottom: 12 },
  scrollContent: { paddingBottom: 24 },
  slotCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E3E9ED",
  },
  slotInfo: { gap: 6 },
  metaRow: { flexDirection: "row", alignItems: "center" },
  slotText: { fontSize: 14, color: "#2C3E50", fontWeight: "500" },
  deleteButton: { padding: 8 },
  emptyText: { textAlign: "center", color: "#95A5A6", marginTop: 24, fontSize: 14 },
});