import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, Switch, Alert, Modal } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Page } from "./types";

interface PrivacyScreenProps {
  isAnonymous: boolean;
  onToggleAnonymous: (value: boolean) => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
  onDeleteData: () => void;
}

export default function PrivacyScreen({
  isAnonymous,
  onToggleAnonymous,
  onNavigate,
  onBack,
  onDeleteData,
}: PrivacyScreenProps) {
  const [shareActivity, setShareActivity] = useState(false);
  const [dataCollection, setDataCollection] = useState(true);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  const TOGGLES = [
    {
      label: "Anonymous mode",
      emoji: "🕶️",
      value: isAnonymous,
      onChange: onToggleAnonymous,
      desc: "Hide your identity across the app",
    },
    {
      label: "Share activity with counsellor",
      emoji: "📊",
      value: shareActivity,
      onChange: setShareActivity,
      desc: "Let your counsellor see session history",
    },
    {
      label: "Usage data collection",
      emoji: "📈",
      value: dataCollection,
      onChange: setDataCollection,
      desc: "Help us improve the app anonymously",
    },
  ];

  const handleConfirmDelete = () => {
    setDeleteModalVisible(false);
    onDeleteData();
    Alert.alert("Data deleted", "Your local activity data has been cleared.");
  };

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

        {/* Header */}
        <Text className="text-sky-950 dark:text-sky-100 font-bold text-2xl text-center mb-2">
          Privacy & Security
        </Text>
        <Text className="text-slate-600 dark:text-slate-300 text-sm text-center mb-6 leading-5">
          Control how your information is stored and shared.
        </Text>

        {/* Settings Toggles */}
        {TOGGLES.map((row) => (
          <View
            key={row.label}
            className="bg-white dark:bg-slate-800 rounded-2xl px-5 py-4 mb-3 shadow-sm border border-slate-200/60 dark:border-slate-700/60"
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1 mr-3">
                <Text className="text-lg mr-3">{row.emoji}</Text>
                <Text className="text-sky-950 dark:text-sky-100 font-medium text-base flex-1">
                  {row.label}
                </Text>
              </View>
              <Switch
                value={row.value}
                onValueChange={row.onChange}
                trackColor={{ false: "#cbd5e1", true: "#34d399" }}
                thumbColor="#ffffff"
              />
            </View>
            <Text className="text-slate-500 dark:text-slate-400 text-xs mt-2">
              {row.desc}
            </Text>
          </View>
        ))}

        {/* Navigation Actions */}
        <TouchableOpacity
          onPress={() => onNavigate("changePassword")}
          activeOpacity={0.7}
          className="flex-row items-center bg-white dark:bg-slate-800 rounded-2xl px-5 py-4 mb-3 shadow-sm border border-slate-200/60 dark:border-slate-700/60"
        >
          <Text className="text-lg mr-3">🔑</Text>
          <Text className="text-sky-950 dark:text-sky-100 font-medium text-base flex-1">
            Change password
          </Text>
          <Text className="text-slate-400 dark:text-slate-500 text-lg">›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.7}
          className="flex-row items-center bg-white dark:bg-slate-800 rounded-2xl px-5 py-4 mb-3 shadow-sm border border-slate-200/60 dark:border-slate-700/60"
        >
          <Text className="text-lg mr-3">📄</Text>
          <Text className="text-sky-950 dark:text-sky-100 font-medium text-base flex-1">
            View privacy policy
          </Text>
          <Text className="text-slate-400 dark:text-slate-500 text-lg">›</Text>
        </TouchableOpacity>

        {/* Destructive Action */}
        <TouchableOpacity
          onPress={() => setDeleteModalVisible(true)}
          activeOpacity={0.7}
          className="flex-row items-center bg-white dark:bg-slate-800 rounded-2xl px-5 py-4 shadow-sm border border-red-200/60 dark:border-red-900/40"
        >
          <Text className="text-lg mr-3">🗑️</Text>
          <Text className="text-red-500 dark:text-red-400 font-medium text-base flex-1">
            Delete my data
          </Text>
          <Text className="text-red-400 dark:text-red-500 text-lg">›</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 items-center justify-center px-8">
          <View className="bg-white dark:bg-slate-800 rounded-3xl px-6 py-7 items-center w-full border border-slate-200/60 dark:border-slate-700/60 shadow-xl">
            <Text className="text-4xl mb-3">⚠️</Text>
            <Text className="text-sky-950 dark:text-sky-100 font-bold text-lg mb-2">
              Delete your data?
            </Text>
            <Text className="text-slate-600 dark:text-slate-300 text-sm text-center leading-5 mb-6">
              This will permanently remove your activity history, mood logs, and saved appointments from this device. This action cannot be undone.
            </Text>

            <View className="flex-row gap-3 w-full">
              <TouchableOpacity
                onPress={() => setDeleteModalVisible(false)}
                activeOpacity={0.8}
                className="flex-1 py-3.5 rounded-xl bg-slate-100 dark:bg-slate-700 items-center"
              >
                <Text className="text-slate-800 dark:text-slate-200 font-semibold text-sm">
                  No, keep it
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleConfirmDelete}
                activeOpacity={0.8}
                className="flex-1 py-3.5 rounded-xl bg-red-500 dark:bg-red-600 items-center"
              >
                <Text className="text-white font-semibold text-sm">
                  Yes, delete
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}