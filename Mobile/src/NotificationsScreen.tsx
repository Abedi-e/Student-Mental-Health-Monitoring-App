import React, { useState, useEffect } from "react";
import { View, Text, Switch, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";
import { scheduleDailyReminder, cancelAllReminders, requestNotificationPermissions } from "./notificationService";

interface NotificationsScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

const STORAGE_KEY_DAILY_REMINDER = "@daily_reminder_enabled";

export default function NotificationsScreen({
  user,
  onOpenMenu,
  onNavigate,
  onBack,
}: NotificationsScreenProps) {
  const [dailyEnabled, setDailyEnabled] = useState(false);
  const [appointmentsEnabled, setAppointmentsEnabled] = useState(true);
  const [loading, setLoading] = useState(true);

  // Load saved notification preferences on mount
  useEffect(() => {
    async function loadPreferences() {
      try {
        const savedDaily = await AsyncStorage.getItem(STORAGE_KEY_DAILY_REMINDER);
        if (savedDaily !== null) {
          setDailyEnabled(JSON.parse(savedDaily));
        }
      } catch (error) {
        console.warn("Failed to load notification settings:", error);
      } finally {
        setLoading(false);
      }
    }
    loadPreferences();
  }, []);

  const handleToggleDailyReminders = async (value: boolean) => {
    try {
      if (value) {
        const hasPermission = await requestNotificationPermissions();
        if (!hasPermission) {
          Alert.alert(
            "Permissions Required",
            "Please enable notifications in your device settings to receive daily check-in reminders."
          );
          return;
        }

        // Schedule daily reminder for 8:00 PM (20:00)
        const success = await scheduleDailyReminder(20, 0);
        if (success) {
          setDailyEnabled(true);
          await AsyncStorage.setItem(STORAGE_KEY_DAILY_REMINDER, JSON.stringify(true));
          Alert.alert("Reminders Enabled", "You will receive a daily wellness check-in prompt at 8:00 PM.");
        } else {
          Alert.alert("Error", "Could not schedule daily reminders. Please try again.");
        }
      } else {
        await cancelAllReminders();
        setDailyEnabled(false);
        await AsyncStorage.setItem(STORAGE_KEY_DAILY_REMINDER, JSON.stringify(false));
      }
    } catch (error) {
      console.warn("Error toggling daily reminders:", error);
      Alert.alert("Error", "An unexpected error occurred while updating settings.");
    }
  };

  const handleToggleAppointments = (value: boolean) => {
    setAppointmentsEnabled(value);
    Alert.alert(
      value ? "Appointment Alerts On" : "Appointment Alerts Off",
      value 
        ? "You will receive push reminders 30 minutes before scheduled counseling sessions." 
        : "Appointment reminder notifications have been disabled."
    );
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-slate-100 dark:bg-slate-900 justify-center items-center">
        <ActivityIndicator size="large" color="#0284c7" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      className="flex-1 bg-slate-100 dark:bg-slate-900"
      edges={["top", "bottom"]}
    >
      <AppHeader
        userName={user.name}
        onMenuPress={onOpenMenu}
        onAvatarPress={() => {}}
      />

      <ScrollView
        className="px-6"
        contentContainerStyle={{ paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Back Button */}
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          className="mt-2 mb-1 self-start py-1"
        >
          <Text className="text-slate-600 dark:text-sky-300 font-medium text-sm">
            ← Back
          </Text>
        </TouchableOpacity>

        {/* Screen Title Header */}
        <Text className="text-sky-950 dark:text-sky-100 font-bold text-2xl mt-3 mb-1">
          Notifications & Reminders
        </Text>
        <Text className="text-slate-500 dark:text-slate-400 text-sm mb-6">
          Manage how and when Serene alerts you about daily check-ins and upcoming appointments.
        </Text>

        {/* Notification Preferences Group */}
        <View className="bg-white dark:bg-slate-800 rounded-2xl p-4 mb-4 border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
          {/* Daily Check-in Reminder */}
          <View className="flex-row items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700/50 pb-4">
            <View className="flex-1 mr-3">
              <View className="flex-row items-center">
                <Text className="text-lg mr-2">🌿</Text>
                <Text className="text-sky-950 dark:text-sky-100 font-semibold text-base">
                  Daily Check-in Reminder
                </Text>
              </View>
              <Text className="text-slate-500 dark:text-slate-400 text-xs mt-1 leading-relaxed">
                Receive a gentle prompt every evening at 8:00 PM to log your mood and reflect.
              </Text>
            </View>
            <Switch
              value={dailyEnabled}
              onValueChange={handleToggleDailyReminders}
              trackColor={{ false: "#cbd5e1", true: "#0284c7" }}
              thumbColor="#ffffff"
            />
          </View>

          {/* Appointment Reminders */}
          <View className="flex-row items-center justify-between pt-4 pb-2">
            <View className="flex-1 mr-3">
              <View className="flex-row items-center">
                <Text className="text-lg mr-2">🗓️</Text>
                <Text className="text-sky-950 dark:text-sky-100 font-semibold text-base">
                  Counseling Appointments
                </Text>
              </View>
              <Text className="text-slate-500 dark:text-slate-400 text-xs mt-1 leading-relaxed">
                Get notified 30 minutes before your scheduled sessions with campus counselors.
              </Text>
            </View>
            <Switch
              value={appointmentsEnabled}
              onValueChange={handleToggleAppointments}
              trackColor={{ false: "#cbd5e1", true: "#0284c7" }}
              thumbColor="#ffffff"
            />
          </View>
        </View>

        {/* Info Card */}
        <View className="bg-sky-50 dark:bg-sky-950/30 border border-sky-200/60 dark:border-sky-900/40 rounded-2xl p-4">
          <Text className="text-sky-900 dark:text-sky-200 font-medium text-xs leading-relaxed">
            💡 <Text className="font-bold">Note:</Text> Push notifications appear directly on your lock screen and notification shade. Make sure notifications are allowed for Serene in your device system settings if reminders fail to trigger.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}