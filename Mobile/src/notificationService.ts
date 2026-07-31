import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// Safely configure notification handler at module load time
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
} catch (e) {
  console.warn(
    "Expo Notifications native module not available in this environment."
  );
}

/**
 * Requests system permissions for lock screen and banner notifications.
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      return false;
    }

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Default Reminders",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#0284c7",
      });
    }

    return true;
  } catch (error) {
    console.warn("Failed to request notification permissions:", error);
    return false;
  }
}

/**
 * Schedules a daily wellness reminder at a specific hour and minute (24h format).
 */
export async function scheduleDailyReminder(
  hour: number = 20,
  minute: number = 0
): Promise<boolean> {
  try {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return false;

    await Notifications.cancelAllScheduledNotificationsAsync();

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "How are you feeling today? 🌿",
        body: "Take a quick moment to log your mood or check in.",
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });

    return true;
  } catch (error) {
    console.warn("Failed to schedule daily reminder:", error);
    return false;
  }
}

/**
 * Schedules a notification for an upcoming appointment with counsellor and location.
 */
export async function scheduleAppointmentReminder(
  id: string,
  counsellorName: string,
  location: string,
  appointmentTime: Date,
  minutesBefore: number = 30
): Promise<string | null> {
  try {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return null;

    const triggerTime = new Date(
      appointmentTime.getTime() - minutesBefore * 60 * 1000
    );

    if (triggerTime.getTime() <= Date.now()) {
      console.warn("Appointment trigger time is in the past.");
      return null;
    }

    const formattedTime = appointmentTime.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Upcoming Session with ${counsellorName} 🗓️`,
        body: `Your session starts in ${minutesBefore} minutes (${formattedTime}) at ${location}.`,
        data: { appointmentId: id, type: "appointment_reminder" },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerTime,
      },
    });

    return notificationId;
  } catch (error) {
    console.warn("Failed to schedule appointment reminder:", error);
    return null;
  }
}

/**
 * Cancels a specific scheduled appointment notification.
 */
export async function cancelAppointmentReminder(notificationId: string | null | undefined) {
  if (!notificationId) return; // Don't attempt if ID is missing

  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (err) {
    // If the notification was already delivered or deleted, 
    // we can safely log a softer message or ignore it.
    console.log(`Note: Could not find or cancel notification ${notificationId} (it may have already fired).`);
  }
}

/**
 * Cancels all scheduled local notifications.
 */
export async function cancelAllReminders() {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (err) {
    console.warn("Failed to cancel all reminders:", err);
  }
}