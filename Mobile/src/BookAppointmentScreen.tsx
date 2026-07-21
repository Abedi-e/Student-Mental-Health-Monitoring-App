import React, { useEffect, useState, useCallback, useMemo } from "react";
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, TextInput, Alert, StyleSheet, ActivityIndicator } from "react-native";
import AppHeader from "./AppHeader";
import { Calendar } from 'react-native-calendars';
import { Page, UserProfile } from "./types";
import {
  ApiAppointment,
  ApiCounsellor,
  createAppointment,
  fetchAppointments,
  fetchCounsellors,
  updateAppointment,
} from "./api";

interface BookAppointmentScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

function toBackendWeekday(jsWeekday: number): number {
  return (jsWeekday + 6) % 7;
}

function weekdayOfISODate(dateISO: string): number {
  const [y, m, d] = dateISO.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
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
  const date = new Date(y, m - 1, d);
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][date.getDay()];
  const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][date.getMonth()];
  return `${weekday}, ${date.getDate()} ${month}`;
}

export default function BookAppointmentScreen({ user, onOpenMenu, onNavigate, onBack }: BookAppointmentScreenProps) {
  const [counsellors, setCounsellors] = useState<ApiCounsellor[]>([]);
  const [appointments, setAppointments] = useState<ApiAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [reschedulingId, setReschedulingId] = useState<string | null>(null);
  const [selectedCounsellorId, setSelectedCounsellorId] = useState<string | null>(null);
  const [selectedDateISO, setSelectedDateISO] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null); 
  const [notes, setNotes] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [counsellorList, appointmentList] = await Promise.all([fetchCounsellors(), fetchAppointments()]);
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

  useEffect(() => {
    loadData();
  }, [loadData]);

  const counsellor = counsellors.find((c) => c.id === selectedCounsellorId) || null;
  
  // 1. Helper to determine if a date string is outside the counsellor's work schedule
  const isDayDisabled = useCallback((dateString: string) => {
    if (!counsellor || !counsellor.availability_slots) return true;
    
    const targetWeekday = toBackendWeekday(weekdayOfISODate(dateString));
    const worksThisDay = counsellor.availability_slots.some(slot => slot.weekday === targetWeekday);
    
    // Disable past dates
    const todayStr = new Date().toISOString().slice(0, 10);
    return !worksThisDay || dateString < todayStr;
  }, [counsellor]);

  // 2. Computed list of matching time slots based on the chosen calendar date string
  const timesForSelectedDate = useMemo(() => {
    if (!selectedDateISO || !counsellor || !counsellor.availability_slots) return [];
    
    const targetWeekday = toBackendWeekday(weekdayOfISODate(selectedDateISO));
    return counsellor.availability_slots
      .filter((slot) => slot.weekday === targetWeekday)
      .map((slot) => slot.slot_time)
      .sort();
  }, [selectedDateISO, counsellor]);

  // 3. Dynamic markings logic highlighting working days with subtle dots
  const calendarMarkings = useMemo(() => {
    const config: Record<string, any> = {};
    if (!counsellor || !counsellor.availability_slots) return config;

    const availableWeekdays = [
      ...new Set(counsellor.availability_slots.map((s) => s.weekday)),
    ];

    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();

    // Loop through days of the current month view
    for (let d = 1; d <= 31; d++) {
      const dateObj = new Date(currentYear, currentMonth, d);
      if (dateObj.getMonth() !== currentMonth) break;

      const compareDate = new Date(currentYear, currentMonth, d);
      compareDate.setHours(0, 0, 0, 0);
      const zeroToday = new Date();
      zeroToday.setHours(0, 0, 0, 0);

      if (compareDate >= zeroToday) {
        const backendWeekday = toBackendWeekday(dateObj.getDay());
        
        if (availableWeekdays.includes(backendWeekday)) {
          const dateString = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          config[dateString] = {
            marked: true,
            dotColor: '#5dade2',
          };
        }
      }
    }

    // Always overlay a clean selected circle background on top of active states
    if (selectedDateISO) {
      config[selectedDateISO] = {
        ...config[selectedDateISO],
        selected: true,
        selectedColor: "#5dade2",
        selectedTextColor: "#ffffff",
      };
    }

    return config;
  }, [selectedDateISO, counsellor]);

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
            const updated = await updateAppointment(appt.id, { status: "cancelled" });
            setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
          } catch (e: any) {
            Alert.alert("Couldn't cancel", e?.message || "Please try again.");
          }
        },
      },
    ]);
  };

  const handleConfirm = async () => {
    if (!selectedCounsellorId || !selectedDateISO || !selectedTime) {
      Alert.alert("Missing info", "Please select a counsellor, date, and time before confirming.");
      return;
    }

    // Direct local ISO assembly prevents the Javascript date engine from twisting timezones
    const appointmentDateISO = `${selectedDateISO}T${selectedTime}`;

    setSubmitting(true);
    try {
      if (reschedulingId) {
        const updated = await updateAppointment(reschedulingId, {
          counsellor: selectedCounsellorId,
          appointment_date: appointmentDateISO,
          notes,
        });
        setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        Alert.alert("Appointment updated", `Rescheduled to ${formatDateLabel(selectedDateISO)} at ${formatSlotTime(selectedTime)}.`, [
          { text: "OK", onPress: resetForm },
        ]);
      } else {
        const created = await createAppointment({
          counsellor: selectedCounsellorId,
          appointment_date: appointmentDateISO,
          notes,
        });
        setAppointments((prev) => [...prev, created]);
        Alert.alert(
          "Booking confirmed",
          `Your appointment with ${counsellor?.name} is set for ${formatDateLabel(selectedDateISO)} at ${formatSlotTime(selectedTime)}.`,
          [{ text: "OK", onPress: resetForm }]
        );
      }
    } catch (e: any) {
      console.error("Booking Error Details:", e?.response?.data || e);
      const backendError = e?.response?.data ? JSON.stringify(e.response.data) : e?.message;
      Alert.alert(
        reschedulingId ? "Couldn't reschedule" : "Couldn't book appointment",
        backendError || "Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const upcoming = appointments.filter((a) => a.status === "upcoming");

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => onNavigate("profile")} />
        <View style={styles.centerFill}>
          <ActivityIndicator color="#5dade2" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => onNavigate("profile")} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Book Appointment</Text>
        <Text style={styles.subtitle}>Choose a suitable time to speak with a counsellor privately.</Text>

        {loadError && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{loadError}</Text>
            <TouchableOpacity onPress={loadData} activeOpacity={0.7}>
              <Text style={styles.retryText}>Tap to retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {upcoming.length > 0 && (
          <View style={styles.existingSection}>
            <Text style={styles.sectionLabel}>Your Upcoming Appointments</Text>
            {upcoming.map((a) => (
              <View key={a.id} style={styles.apptCard}>
                <Text style={styles.apptCounsellor}>{a.counsellor_name}</Text>
                <Text style={styles.apptDateTime}>
                  {formatDateLabel(a.appointment_date.slice(0, 10))} · {formatSlotTime(a.appointment_date.slice(11, 19))}
                </Text>
                {!!a.notes && <Text style={styles.apptNotes}>{a.notes}</Text>}
                <View style={styles.apptButtonRow}>
                  <TouchableOpacity onPress={() => handleStartReschedule(a)} activeOpacity={0.7} style={styles.rescheduleButton}>
                    <Text style={styles.rescheduleText}>Reschedule</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleCancelAppointment(a)} activeOpacity={0.7} style={styles.cancelButton}>
                    <Text style={styles.cancelText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        <Text style={styles.sectionLabel}>{reschedulingId ? "Reschedule Appointment" : "Book New Appointment"}</Text>

        <Text style={styles.fieldLabel}>Counsellor</Text>
        {counsellors.length === 0 ? (
          <Text style={styles.emptyText}>No counsellors are available to book right now.</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.counsellorScroller} contentContainerStyle={{ gap: 10 }}>
            {counsellors.map((c) => (
              <TouchableOpacity
                key={c.id}
                onPress={() => {
                  if (selectedCounsellorId !== c.id) {
                    setSelectedCounsellorId(c.id);
                    setSelectedDateISO(null);
                    setSelectedTime(null);
                  }
                }}
                activeOpacity={0.8}
                style={[styles.counsellorChip, selectedCounsellorId === c.id && styles.counsellorChipSelected]}
              >
                <Text style={[styles.counsellorChipText, selectedCounsellorId === c.id && styles.counsellorChipTextSelected]}>{c.name}</Text>
                {!!c.specialization && (
                  <Text style={[styles.counsellorChipSubtext, selectedCounsellorId === c.id && styles.counsellorChipTextSelected]}>
                    {c.specialization}
                  </Text>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        <Text style={styles.fieldLabel}>Date</Text>
        
        <View style={styles.calendarContainer}>
          <Calendar
            current={selectedDateISO || undefined}
            markedDates={calendarMarkings}
            onDayPress={(day) => {
              if (isDayDisabled(day.dateString)) {
                Alert.alert("Unavailable Date", "This counsellor does not have availability set for this day.");
                return;
              }
              setSelectedDateISO(day.dateString);
              setSelectedTime(null);
            }}
            theme={{
              backgroundColor: "#ffffff",
              calendarBackground: "#ffffff",
              textSectionTitleColor: "#4a5a6a",
              selectedDayBackgroundColor: "#5dade2",
              selectedDayTextColor: "#ffffff",
              todayTextColor: "#5dade2",
              dayTextColor: "#1b4965",
              textDisabledColor: "#cbd5e1",
              arrowColor: "#1b4965",
              monthTextColor: "#1b4965",
              textDayFontWeight: "600",
              textMonthFontWeight: "700",
              textDayHeaderFontWeight: "600",
              textDayFontSize: 14,
              textMonthFontSize: 16,
              textDayHeaderFontSize: 13
            }}
            style={{ borderRadius: 16 }}
          />
        </View>

        {counsellor && (
          <Text style={styles.calendarHint}>
            {counsellor.name} is available on:{" "}
            {counsellor.availability_slots && counsellor.availability_slots.length > 0
              ? [...new Set(counsellor.availability_slots.map((s) => s.weekday_display))].join(", ")
              : "No days set or missing fields in API response."}
          </Text>
        )}

        <Text style={[styles.fieldLabel, { marginTop: 16 }]}>Time</Text>
        {!selectedDateISO ? (
          <Text style={styles.emptyText}>Please select a date on the calendar above to view open times.</Text>
        ) : timesForSelectedDate.length === 0 ? (
          <Text style={styles.emptyText}>No available slots on this date.</Text>
        ) : (
          <View style={styles.timeGrid}>
            {timesForSelectedDate.map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setSelectedTime(t)}
                activeOpacity={0.8}
                style={[styles.timeChip, selectedTime === t && styles.timeChipSelected]}
              >
                <Text style={[styles.timeChipText, selectedTime === t && styles.timeChipTextSelected]}>{formatSlotTime(t)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <Text style={styles.fieldLabel}>Notes</Text>
        <TextInput
          placeholder="Additional notes (optional)"
          placeholderTextColor="#8a96a3"
          value={notes}
          onChangeText={setNotes}
          style={styles.notesInput}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        <TouchableOpacity onPress={handleConfirm} activeOpacity={0.85} disabled={submitting} style={[styles.confirmButton, submitting && styles.confirmButtonDisabled]}>
          {submitting ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.confirmText}>{reschedulingId ? "Save changes" : "Confirm booking"}</Text>}
        </TouchableOpacity>
        
        {reschedulingId && (
          <TouchableOpacity onPress={resetForm} activeOpacity={0.7} style={styles.cancelEditButton}>
            <Text style={styles.cancelEditText}>Cancel editing</Text>
          </TouchableOpacity>
        )}
        <Text style={styles.confidentialNote}>Your appointment request will remain confidential.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f4f6f8" },
  centerFill: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 },
  scrollView: { paddingHorizontal: 24 },
  scrollContent: { paddingBottom: 48 },
  backButton: { marginBottom: 8, marginTop: 8, alignSelf: "flex-start" },
  backText: { color: "#4a5a6a", fontWeight: "500", fontSize: 14 },
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginTop: 8 },
  subtitle: { color: "#4a5a6a", fontSize: 14, textAlign: "center", marginTop: 8, marginBottom: 20, lineHeight: 20 },
  errorBanner: { backgroundColor: "#fdecec", borderRadius: 12, padding: 14, marginBottom: 16 },
  errorText: { color: "#ef4444", fontSize: 13 },
  retryText: { color: "#ef4444", fontWeight: "600", fontSize: 13, marginTop: 6 },
  emptyText: { color: "#8a96a3", fontSize: 13, marginBottom: 16, marginTop: 4 },
  existingSection: { marginBottom: 24 },
  sectionLabel: { color: "#1b4965", fontWeight: "700", fontSize: 16, marginBottom: 12 },
  apptCard: { backgroundColor: "#ffffff", borderRadius: 16, paddingHorizontal: 18, paddingVertical: 16, marginBottom: 12, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  apptCounsellor: { color: "#1b4965", fontWeight: "700", fontSize: 15 },
  apptDateTime: { color: "#4a5a6a", fontSize: 14, marginTop: 4 },
  apptNotes: { color: "#8a96a3", fontSize: 12, marginTop: 4 },
  apptButtonRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  rescheduleButton: { flex: 1, paddingVertical: 10, borderRadius: 12, backgroundColor: "#eef5fb", alignItems: "center" },
  rescheduleText: { color: "#5dade2", fontWeight: "600", fontSize: 13 },
  cancelButton: { flex: 1, paddingVertical: 10, borderRadius: 12, backgroundColor: "#fdecec", alignItems: "center" },
  cancelText: { color: "#ef4444", fontWeight: "600", fontSize: 13 },
  fieldLabel: { color: "#1b4965", fontWeight: "600", fontSize: 14, marginBottom: 8, marginTop: 12 },
  counsellorScroller: { marginBottom: 4 },
  counsellorChip: { backgroundColor: "#ffffff", borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, minWidth: 130, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  counsellorChipSelected: { backgroundColor: "#5dade2" },
  counsellorChipText: { color: "#1b4965", fontWeight: "700", fontSize: 14 },
  counsellorChipSubtext: { color: "#4a5a6a", fontSize: 12, marginTop: 2 },
  counsellorChipTextSelected: { color: "#ffffff" },
  calendarContainer: { backgroundColor: "#ffffff", borderRadius: 16, overflow: "hidden", shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, padding: 8, marginBottom: 8 },
  calendarHint: { color: "#8a96a3", fontSize: 12, textAlign: "center", marginTop: 4 },
  timeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 16, marginTop: 4 },
  timeChip: { backgroundColor: "#ffffff", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  timeChipSelected: { backgroundColor: "#5dade2" },
  timeChipText: { color: "#1b4965", fontWeight: "600", fontSize: 13 },
  timeChipTextSelected: { color: "#ffffff" },
  notesInput: { backgroundColor: "#ffffff", borderRadius: 16, paddingHorizontal: 20, paddingVertical: 16, marginBottom: 20, color: "#1b4965", fontSize: 14, minHeight: 100, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  confirmButton: { backgroundColor: "#5dade2", borderRadius: 16, paddingVertical: 16, alignItems: "center", marginBottom: 12 },
  confirmButtonDisabled: { opacity: 0.6 },
  confirmText: { color: "#ffffff", fontWeight: "600", fontSize: 16 },
  cancelEditButton: { alignItems: "center", paddingVertical: 10, marginBottom: 8 },
  cancelEditText: { color: "#8a96a3", fontWeight: "500", fontSize: 13 },
  confidentialNote: { color: "#4a5a6a", fontSize: 12, textAlign: "center" },
});