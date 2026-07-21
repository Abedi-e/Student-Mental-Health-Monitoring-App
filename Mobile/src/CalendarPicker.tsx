import React, { useState, useEffect } from "react";
import { StyleSheet, View, Text, TouchableOpacity, Modal } from "react-native";
import { Calendar } from 'react-native-calendars';

interface CalendarPickerProps {
  visible: boolean;
  selectedDateISO: string | null;
  disabledDates: (date: Date) => boolean;
  onClose: () => void;
  onConfirm: (finalDateISO: string) => void;
}

export default function CalendarPicker({ 
  visible, 
  selectedDateISO, 
  disabledDates, 
  onClose, 
  onConfirm 
}: CalendarPickerProps) {
  
  const [tempSelectedDate, setTempSelectedDate] = useState<string | null>(selectedDateISO);
  const [currentMonth, setCurrentMonth] = useState(new Date(2026, 6, 1));

  useEffect(() => {
    if (visible) {
      setTempSelectedDate(selectedDateISO);
      if (selectedDateISO) {
        const [y, m, d] = selectedDateISO.split("-").map(Number);
        setCurrentMonth(new Date(y, m - 1, 1));
      } else {
        const today = new Date();
        setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
      }
    }
  }, [visible, selectedDateISO]);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const daysOfWeek = ["S", "M", "T", "W", "T", "F", "S"];

  const totalDays = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();

  const handlePrevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));

  const formatHeaderDate = (isoString: string | null) => {
    if (!isoString) return "Select Date";
    const [y, m, d] = isoString.split("-").map(Number);
    const targetDate = new Date(y, m - 1, d);
    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    return `${weekdays[targetDate.getDay()]}, ${months[targetDate.getMonth()]} ${targetDate.getDate()}`;
  };

  const currentYear = tempSelectedDate ? tempSelectedDate.split("-")[0] : year;

  const handleOkPress = () => {
    if (tempSelectedDate) {
      onConfirm(tempSelectedDate);
    }
  };

  // FIX: Group days into chunks of 7 to form strict rows
  const renderWeeks = () => {
    const allCells = [];

    // 1. Add empty padding cells for the first week
    for (let i = 0; i < firstDayIndex; i++) {
      allCells.push(<View key={`empty-${i}`} style={styles.dayCellEmpty} />);
    }

    // 2. Build actual calendar day cells
    for (let day = 1; day <= totalDays; day++) {
      const dateInstance = new Date(year, month, day);
      const yStr = year;
      const mStr = String(month + 1).padStart(2, "0");
      const dStr = String(day).padStart(2, "0");
      const isoString = `${yStr}-${mStr}-${dStr}`;

      const isSelected = tempSelectedDate === isoString;
      const isDisabled = disabledDates(dateInstance);

      allCells.push(
        <TouchableOpacity
          key={`day-${day}`}
          disabled={isDisabled}
          onPress={() => setTempSelectedDate(isoString)}
          activeOpacity={0.7}
          style={[
            styles.dayCell,
            isSelected && styles.dayCellSelected,
            isDisabled && styles.dayCellDisabled
          ]}
        >
          <Text style={[
            styles.dayText, 
            isSelected && styles.dayTextSelected,
            isDisabled && styles.dayTextDisabled
          ]}>
            {day}
          </Text>
        </TouchableOpacity>
      );
    }

    // 3. Chunk everything into explicit 7-day rows
    const weeksRows = [];
    const chunkSize = 7;
    for (let i = 0; i < allCells.length; i += chunkSize) {
      const weekChunk = allCells.slice(i, i + chunkSize);
      weeksRows.push(
        <View key={`week-row-${i}`} style={styles.weekRow}>
          {weekChunk}
        </View>
      );
    }

    return weeksRows;
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.dialogCard}>
          
          <View style={styles.headerBlock}>
            <Text style={styles.yearText}>{currentYear}</Text>
            <Text style={[styles.dateText, !tempSelectedDate && { fontSize: 24, marginTop: 10 }]}>
              {formatHeaderDate(tempSelectedDate)}
            </Text>
          </View>

          <View style={styles.calendarContainer}>
            <View style={styles.headerNav}>
              <TouchableOpacity onPress={handlePrevMonth} style={styles.navButton}>
                <Text style={styles.navButtonText}>‹</Text>
              </TouchableOpacity>
              <Text style={styles.headerTitle}>{`${monthNames[month]} ${year}`}</Text>
              <TouchableOpacity onPress={handleNextMonth} style={styles.navButton}>
                <Text style={styles.navButtonText}>›</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.weekdaysRow}>
              {daysOfWeek.map((day, idx) => (
                <Text key={`label-${idx}`} style={styles.weekdayLabel}>{day}</Text>
              ))}
            </View>

            {/* Render rows sequentially instead of wrapping on canvas */}
            <View style={styles.daysGridContainer}>
              {renderWeeks()}
            </View>
          </View>

          <View style={styles.actionsBar}>
            <TouchableOpacity onPress={onClose} activeOpacity={0.7} style={styles.actionButton}>
              <Text style={styles.actionText}>CANCEL</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={handleOkPress} 
              disabled={!tempSelectedDate} 
              activeOpacity={0.7} 
              style={[styles.actionButton, !tempSelectedDate && styles.disabledActionButton]}
            >
              <Text style={styles.actionText}>OK</Text>
            </TouchableOpacity>
          </View>

        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)", 
    justifyContent: "center",
    alignItems: "center",
  },
  dialogCard: {
    width: "86%",
    backgroundColor: "#ffffff",
    borderRadius: 8,
    overflow: "hidden",
    elevation: 24, 
    shadowColor: "#000", 
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  headerBlock: {
    backgroundColor: "#1b4965", // Swapped to match Serene's dark blue theme color
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  yearText: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 14,
    fontWeight: "600",
  },
  dateText: {
    color: "#ffffff",
    fontSize: 28,
    fontWeight: "700",
    marginTop: 2,
  },
  calendarContainer: {
    backgroundColor: "#ffffff",
    padding: 16,
  },
  headerNav: {
    flexDirection: "row",
    justifyContent: "space-between", 
    alignItems: "center",
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  navButton: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  navButtonText: {
    fontSize: 24,
    color: "#555555",
    fontWeight: "300",
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#333333",
  },
  weekdaysRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  weekdayLabel: {
    width: `${100 / 7}%`, // Perfect 7th distribution
    textAlign: "center",
    color: "#888888",
    fontSize: 12,
    fontWeight: "600",
  },
  daysGridContainer: {
    flexDirection: "column",
    gap: 10,
  },
  weekRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  dayCell: {
    width: `${100 / 7}%`, // Match header columns exactly
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
  },
  dayCellEmpty: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
  },
  dayCellSelected: {
    backgroundColor: "#5dade2", // Matches your Serene selection blue light color
  },
  dayCellDisabled: {
    backgroundColor: "transparent",
  },
  dayText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#333333",
  },
  dayTextSelected: {
    color: "#ffffff",
    fontWeight: "700",
  },
  dayTextDisabled: {
    color: "#e0e0e0", 
  },
  actionsBar: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 4,
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  disabledActionButton: {
    opacity: 0.4,
  },
  actionText: {
    color: "#5dade2",
    fontWeight: "700",
    fontSize: 14,
    letterSpacing: 0.5,
  },
});