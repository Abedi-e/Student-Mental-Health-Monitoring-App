import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, Switch } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useColorScheme } from "nativewind";
import { Page } from "./types";

interface SettingsScreenProps {
  onNavigate: (page: Page) => void;
  onBack: () => void;
  /** Optional current dark mode state from parent/theme context */
  darkMode?: boolean;
  /** Optional callback triggered when dark mode is toggled */
  onToggleDarkMode?: (value: boolean) => void;
  /** Optional flag to show or hide the dark mode row completely (defaults to true) */
  showDarkModeOption?: boolean;
}

export default function SettingsScreen({
  onNavigate,
  onBack,
  darkMode: controlledDarkMode,
  onToggleDarkMode,
  showDarkModeOption = true,
}: SettingsScreenProps) {
  // Access NativeWind's global color scheme controller
  const { colorScheme, setColorScheme } = useColorScheme();

  // Local fallback state
  const [internalDarkMode, setInternalDarkMode] = useState(colorScheme === "dark");

  // Determine current active dark mode state
  const isDark =
    controlledDarkMode !== undefined
      ? controlledDarkMode
      : colorScheme !== undefined
      ? colorScheme === "dark"
      : internalDarkMode;

  const handleDarkModeToggle = (newValue: boolean) => {
    // 1. Update NativeWind global scheme
    setColorScheme(newValue ? "dark" : "light");

    // 2. Update local fallback state
    setInternalDarkMode(newValue);

    // 3. Trigger parent callback if provided
    if (onToggleDarkMode) {
      onToggleDarkMode(newValue);
    }
  };

  const ALL_ROWS: {
    label: string;
    emoji: string;
    action: () => void;
    isToggle?: boolean;
    hidden?: boolean;
  }[] = [
    { label: "Privacy & Security", emoji: "🔒", action: () => onNavigate("privacy") },
    { label: "Notifications", emoji: "🔔", action: () => onNavigate("notifications") },
    { label: "Appearance", emoji: "🎨", action: () => {} },
    {
      label: "Dark mode",
      emoji: "🌙",
      action: () => handleDarkModeToggle(!isDark),
      isToggle: true,
      hidden: !showDarkModeOption,
    },
    { label: "Help & Support", emoji: "❓", action: () => onNavigate("help") },
    { label: "About app", emoji: "ℹ️", action: () => onNavigate("aboutApp") },
  ];

  const rows = ALL_ROWS.filter((row) => !row.hidden);

  return (
    <SafeAreaView
      className="flex-1 bg-slate-100 dark:bg-slate-900"
      edges={["top", "bottom"]}
    >
      <ScrollView
        className="px-6"
        contentContainerStyle={{ paddingTop: 24, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Back Button */}
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          className="mb-2 self-start py-1"
        >
          <Text className="text-slate-600 dark:text-sky-300 font-medium text-sm">
            ← Back
          </Text>
        </TouchableOpacity>

        {/* Title */}
        <Text className="text-sky-950 dark:text-sky-100 font-bold text-2xl text-center mb-6">
          Settings
        </Text>

        {/* Settings Items */}
        <View className="bg-white dark:bg-slate-800 rounded-2xl p-2 mb-6 border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
          {rows.map((row, index) => (
            <TouchableOpacity
              key={row.label}
              onPress={row.isToggle ? () => handleDarkModeToggle(!isDark) : row.action}
              activeOpacity={row.isToggle ? 0.9 : 0.7}
              className={`flex-row items-center px-4 py-3.5 ${
                index !== rows.length - 1
                  ? "border-b border-slate-100 dark:border-slate-700/50"
                  : ""
              }`}
            >
              <Text className="text-lg mr-3">{row.emoji}</Text>
              <Text className="text-sky-950 dark:text-sky-100 font-medium text-base flex-1">
                {row.label}
              </Text>
              {row.isToggle ? (
                <Switch
                  value={isDark}
                  onValueChange={handleDarkModeToggle}
                  trackColor={{ false: "#cbd5e1", true: "#0284c7" }}
                  thumbColor="#ffffff"
                />
              ) : (
                <Text className="text-slate-400 dark:text-slate-500 text-lg">›</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* App Version Footer */}
        <Text className="text-slate-400 dark:text-slate-500 text-xs text-center">
          Version 1.0
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}