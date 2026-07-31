import React from "react";
import { View, Text, TouchableOpacity, Modal, Pressable, Switch } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Page, UserProfile } from "./types";
import { useTheme } from "./context/ThemeContext";

interface SideMenuProps {
  visible: boolean;
  user: UserProfile;
  onClose: () => void;
  onNavigate: (page: Page) => void;
  onLogout: () => void;
}

interface MenuItem {
  label: string;
  emoji: string;
  page: Page;
}

export default function SideMenu({
  visible,
  user,
  onClose,
  onNavigate,
  onLogout,
}: SideMenuProps) {
  const { colorScheme, toggleTheme } = useTheme();
  const isDark = colorScheme === "dark";

  const displayName = user?.name || "User";
  const initial = displayName.charAt(0).toUpperCase();
  
  // Normalize role string safely
  const rawRole = (user?.role || "").toLowerCase().trim();
  const roleLower = rawRole || (user?.isAnonymous ? "guest" : "student");

  // Dynamic Navigation Items based on user role
  const getMenuItems = (): MenuItem[] => {
    if (roleLower.includes("admin")) {
      return [
        { label: "Dashboard", emoji: "🏠", page: "adminDashboard" },
        { label: "Pending Counsellors", emoji: "✅", page: "adminPendingCounsellors" },
        { label: "Profile", emoji: "👤", page: "profile" },
        { label: "Settings", emoji: "⚙️", page: "settings" },
        { label: "Help & Support", emoji: "❓", page: "help" },
      ];
    }

    if (roleLower.includes("counsellor") || roleLower.includes("counselor")) {
      return [
        { label: "Dashboard", emoji: "🩺", page: "counsellorDashboard" },
        { label: "Profile", emoji: "👤", page: "profile" },
        { label: "Settings", emoji: "⚙️", page: "settings" },
        { label: "Help & Support", emoji: "❓", page: "help" },
      ];
    }

    // Default Student/Guest Items
    return [
      { label: "Profile", emoji: "🧑‍🦰", page: "profile" },
      { label: "Settings", emoji: "⚙️", page: "settings" },
      { label: "Privacy", emoji: "🔒", page: "privacy" },
      { label: "Help & Support", emoji: "❓", page: "help" },
    ];
  };

  const menuItems = getMenuItems();

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View className="flex-1 flex-row">
        {/* Drawer Content */}
        <SafeAreaView
          edges={["top", "bottom"]}
          className="w-[82%] max-w-xs h-full bg-white dark:bg-slate-900 justify-between"
        >
          <View>
            {/* Header / Profile Section */}
            <View className="bg-sky-50 dark:bg-slate-800 px-6 pt-6 pb-6 border-b border-slate-100 dark:border-slate-700/50">
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  onClose();
                  onNavigate("profile");
                }}
                className="flex-row items-center gap-4"
              >
                <View className="w-14 h-14 rounded-full bg-sky-500 dark:bg-teal-600 items-center justify-center shadow-sm">
                  <Text className="text-white font-semibold text-xl">
                    {initial}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text
                    numberOfLines={1}
                    className="text-sky-950 dark:text-slate-50 font-semibold text-lg"
                  >
                    {displayName}
                  </Text>
                  <Text className="text-slate-500 dark:text-slate-400 text-sm mt-0.5 capitalize">
                    {roleLower}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* Navigation Items */}
            <View className="px-5 pt-4">
              {menuItems.map((item) => (
                <TouchableOpacity
                  key={item.page}
                  onPress={() => {
                    onClose();
                    onNavigate(item.page);
                  }}
                  activeOpacity={0.7}
                  className="flex-row items-center gap-4 py-3.5 rounded-xl px-2 active:bg-slate-100 dark:active:bg-slate-800"
                >
                  <Text className="text-xl w-6 text-center">{item.emoji}</Text>
                  <Text className="text-sky-950 dark:text-slate-100 font-medium text-base">
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}

              {/* Dark Mode Toggle Row */}
              <View className="flex-row items-center gap-4 py-3.5 px-2 mt-1">
                <Text className="text-xl w-6 text-center">
                  {isDark ? "🌙" : "☀️"}
                </Text>
                <Text className="text-sky-950 dark:text-slate-100 font-medium text-base flex-1">
                  {isDark ? "Dark Mode" : "Light Mode"}
                </Text>
                <Switch
                  value={isDark}
                  onValueChange={toggleTheme}
                  trackColor={{ false: "#cbd5e1", true: "#10b981" }}
                  thumbColor={isDark ? "#34d399" : "#ffffff"}
                />
              </View>
            </View>
          </View>

          {/* Logout Section */}
          <View className="px-5 pb-6 pt-4 border-t border-slate-100 dark:border-slate-800">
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

        {/* Backdrop overlay */}
        <Pressable
          className="flex-1 bg-black/40 dark:bg-black/60"
          onPress={onClose}
        />
      </View>
    </Modal>
  );
}