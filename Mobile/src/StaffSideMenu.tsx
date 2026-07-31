import React from "react";
import { View, Text, TouchableOpacity, Modal, Pressable, Switch } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useColorScheme } from "nativewind";
import { Page, UserProfile } from "./types";

interface StaffSideMenuProps {
  visible: boolean;
  user: UserProfile;
  onClose: () => void;
  onNavigate: (page: Page) => void;
  onLogout: () => void;
  isDarkMode?: boolean;
  onToggleTheme?: (value: boolean) => void;
}

interface MenuItem {
  label: string;
  emoji: string;
  page: Page;
}

const COUNSELLOR_ITEMS: MenuItem[] = [
  { label: "Dashboard", emoji: "🏠", page: "counsellorDashboard" },
  { label: "My Students", emoji: "🧑‍🎓", page: "counsellorStudentList" },
  { label: "Campus Insights", emoji: "📊", page: "counsellorCampusInsights" },
  { label: "My Appointments", emoji: "📅", page: "counsellorAppointments" },
  { label: "Settings", emoji: "⚙️", page: "settings" },
];

const ADMIN_ITEMS: MenuItem[] = [
  { label: "Dashboard", emoji: "🏠", page: "adminDashboard" },
  { label: "Pending Counsellors", emoji: "✅", page: "adminPendingCounsellors" },
  { label: "Settings", emoji: "⚙️", page: "settings" },
];

export default function StaffSideMenu({
  visible,
  user,
  onClose,
  onNavigate,
  onLogout,
  isDarkMode,
  onToggleTheme,
}: StaffSideMenuProps) {
  const { colorScheme, setColorScheme } = useColorScheme();

  const isDark = isDarkMode ?? colorScheme === "dark";

  const handleThemeToggle = (value: boolean) => {
    const nextScheme = value ? "dark" : "light";
    setColorScheme(nextScheme);
    onToggleTheme?.(value);
  };

  // Safely fallback to empty array if user or user.role is temporarily undefined
  const userRole = user?.role;
  const items: MenuItem[] = userRole === "admin" ? ADMIN_ITEMS : COUNSELLOR_ITEMS;
  const roleLabel = userRole === "admin" ? "Administrator" : "Counsellor";
  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : "U";

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View className="flex-1 flex-row">
        {/* Drawer Container */}
        <SafeAreaView
          edges={["top", "bottom"]}
          className="w-[82%] max-w-xs h-full bg-white dark:bg-slate-900 justify-between"
        >
          <View>
            {/* Header / Profile Section */}
            <View className="bg-sky-50 dark:bg-slate-800 px-6 pt-6 pb-6 border-b border-slate-100 dark:border-slate-700/50">
              <View className="flex-row items-center gap-4">
                <View className="w-14 h-14 rounded-full bg-sky-900 dark:bg-sky-600 items-center justify-center shadow-sm">
                  <Text className="text-white font-semibold text-xl">
                    {userInitial}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text
                    numberOfLines={1}
                    className="text-sky-950 dark:text-slate-50 font-semibold text-lg"
                  >
                    {user?.name || "User"}
                  </Text>
                  <Text className="text-slate-500 dark:text-slate-400 text-sm mt-0.5 font-medium">
                    {roleLabel}
                  </Text>
                </View>
              </View>
            </View>

            {/* Navigation Items */}
            <View className="px-5 pt-4">
              {items.map((item) => (
                <TouchableOpacity
                  key={item.page}
                  onPress={() => {
                    onClose();
                    onNavigate(item.page);
                  }}
                  activeOpacity={0.7}
                  className="flex-row items-center gap-4 py-3.5 px-2 rounded-xl active:bg-slate-100 dark:active:bg-slate-800"
                >
                  <Text className="text-xl w-6 text-center">{item.emoji}</Text>
                  <Text className="text-sky-950 dark:text-slate-100 font-medium text-base">
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Bottom Actions Section */}
          <View className="px-5 pb-6 pt-4 border-t border-slate-100 dark:border-slate-800 gap-1">
            {/* Dark Mode Switch Row */}
            <View className="flex-row items-center justify-between py-2 px-2">
              <View className="flex-row items-center gap-4">
                <Text className="text-xl w-6 text-center">
                  {isDark ? "🌙" : "☀️"}
                </Text>
                <Text className="text-sky-950 dark:text-slate-100 font-medium text-base">
                  Dark Mode
                </Text>
              </View>
              <Switch
                value={isDark}
                onValueChange={handleThemeToggle}
                trackColor={{ false: "#cbd5e1", true: "#0284c7" }}
                thumbColor={isDark ? "#f8fafc" : "#f1f5f9"}
              />
            </View>

            {/* Logout Button */}
            <TouchableOpacity
              onPress={() => {
                onClose();
                onLogout();
              }}
              activeOpacity={0.7}
              className="flex-row items-center gap-4 py-3.5 px-2 rounded-xl active:bg-red-50 dark:active:bg-red-950/30"
            >
              <Text className="text-xl w-6 text-center">🚪</Text>
              <Text className="text-red-500 dark:text-red-400 font-semibold text-base">
                Logout
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>

        {/* Dismiss Backdrop */}
        <Pressable
          className="flex-1 bg-black/40 dark:bg-black/60"
          onPress={onClose}
        />
      </View>
    </Modal>
  );
}