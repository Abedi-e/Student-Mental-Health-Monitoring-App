import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PasswordStrengthChecklist, { isPasswordStrong } from "./PasswordStrengthChecklist";

interface ChangePasswordScreenProps {
  onBack: () => void;
  /** Async backend function to perform password update */
  onChangePassword?: (data: { currentPassword: string; newPassword: string }) => Promise<void>;
}

export default function ChangePasswordScreen({ onBack, onChangePassword }: ChangePasswordScreenProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert("Missing info", "Please fill in all three fields.");
      return;
    }

    if (!isPasswordStrong(newPassword)) {
      Alert.alert(
        "Password too weak",
        "Please meet all the password requirements shown below before continuing."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert("Passwords don't match", "Make sure both new password fields match.");
      return;
    }

    setSubmitting(true);
    try {
      if (onChangePassword) {
        await onChangePassword({ currentPassword, newPassword });
      } else {
        // Fallback simulation delay if handler prop is missing
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      Alert.alert("Password updated", "Your password has been changed successfully.", [
        { text: "OK", onPress: onBack },
      ]);
    } catch (err: any) {
      Alert.alert(
        "Update Failed",
        err?.message || "Could not update your password. Please check your current password and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-200 dark:bg-slate-900" edges={["top", "bottom"]}>
      <ScrollView
        className="px-6"
        contentContainerStyle={{ paddingTop: 24, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} className="mb-2 self-start py-1">
          <Text className="text-slate-600 dark:text-sky-300 font-medium text-sm">← Back</Text>
        </TouchableOpacity>

        <Text className="text-2xl font-bold text-sky-950 dark:text-sky-100 text-center mb-2">
          Change Password
        </Text>
        <Text className="text-sm text-slate-600 dark:text-slate-300 text-center mb-7 leading-5">
          Choose a new password to keep your account secure.
        </Text>

        {/* Current Password Field */}
        <View className="mb-5">
          <Text className="text-sm font-semibold text-sky-950 dark:text-sky-200 mb-2">
            Current Password
          </Text>
          <View className="w-full relative justify-center">
            <TextInput
              value={currentPassword}
              onChangeText={setCurrentPassword}
              placeholder="••••••••"
              placeholderTextColor="#94a3b8"
              secureTextEntry={!showCurrent}
              autoCapitalize="none"
              className="bg-white dark:bg-slate-800 text-sky-950 dark:text-slate-100 rounded-2xl pl-4 pr-12 py-3.5 text-base border border-sky-900/10 dark:border-slate-700"
            />
            <TouchableOpacity
              onPress={() => setShowCurrent(!showCurrent)}
              className="absolute right-4 justify-center"
              activeOpacity={0.7}
            >
              <Text className="text-xl">{showCurrent ? "🙈" : "👁️"}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* New Password Field */}
        <View className="mb-5">
          <Text className="text-sm font-semibold text-sky-950 dark:text-sky-200 mb-2">
            New Password
          </Text>
          <View className="w-full relative justify-center">
            <TextInput
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Create a new password"
              placeholderTextColor="#94a3b8"
              secureTextEntry={!showNew}
              autoCapitalize="none"
              className="bg-white dark:bg-slate-800 text-sky-950 dark:text-slate-100 rounded-2xl pl-4 pr-12 py-3.5 text-base border border-sky-900/10 dark:border-slate-700"
            />
            <TouchableOpacity
              onPress={() => setShowNew(!showNew)}
              className="absolute right-4 justify-center"
              activeOpacity={0.7}
            >
              <Text className="text-xl">{showNew ? "🙈" : "👁️"}</Text>
            </TouchableOpacity>
          </View>

          {/* Password strength checklist */}
          <PasswordStrengthChecklist password={newPassword} />
        </View>

        {/* Confirm Password Field */}
        <View className="mb-5">
          <Text className="text-sm font-semibold text-sky-950 dark:text-sky-200 mb-2">
            Confirm New Password
          </Text>
          <View className="w-full relative justify-center">
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter new password"
              placeholderTextColor="#94a3b8"
              secureTextEntry={!showConfirm}
              autoCapitalize="none"
              className="bg-white dark:bg-slate-800 text-sky-950 dark:text-slate-100 rounded-2xl pl-4 pr-12 py-3.5 text-base border border-sky-900/10 dark:border-slate-700"
            />
            <TouchableOpacity
              onPress={() => setShowConfirm(!showConfirm)}
              className="absolute right-4 justify-center"
              activeOpacity={0.7}
            >
              <Text className="text-xl">{showConfirm ? "🙈" : "👁️"}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={submitting}
          activeOpacity={0.85}
          className={`bg-sky-400 dark:bg-sky-500 rounded-2xl py-4 items-center mt-3 shadow-sm ${
            submitting ? "opacity-60" : "active:bg-sky-500 dark:active:bg-sky-600"
          }`}
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text className="text-white font-semibold text-base">Update Password</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}