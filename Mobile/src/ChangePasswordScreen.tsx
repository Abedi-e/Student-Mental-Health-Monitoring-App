import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, SafeAreaView, Alert, StyleSheet } from "react-native";

interface ChangePasswordScreenProps {
  onBack: () => void;
}

export default function ChangePasswordScreen({ onBack }: ChangePasswordScreenProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleSubmit = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert("Missing info", "Please fill in all three fields.");
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert("Password too short", "Your new password should be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Passwords don't match", "Make sure both new password fields match.");
      return;
    }

    // NOTE: there's no real auth backend wired up yet, so this just confirms
    // the change locally. Once you add real authentication, this is where
    // you'd call your password-update API.
    Alert.alert("Password updated", "Your password has been changed.", [{ text: "OK", onPress: onBack }]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Change Password</Text>
        <Text style={styles.subtitle}>Choose a new password to keep your account secure.</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Current Password</Text>
          <TextInput
            value={currentPassword}
            onChangeText={setCurrentPassword}
            placeholder="••••••••"
            placeholderTextColor="rgba(91, 107, 122, 0.4)"
            secureTextEntry
            autoCapitalize="none"
            style={styles.input}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>New Password</Text>
          <TextInput
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="Create a new password"
            placeholderTextColor="rgba(91, 107, 122, 0.4)"
            secureTextEntry
            autoCapitalize="none"
            style={styles.input}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Confirm New Password</Text>
          <TextInput
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Re-enter new password"
            placeholderTextColor="rgba(91, 107, 122, 0.4)"
            secureTextEntry
            autoCapitalize="none"
            style={styles.input}
          />
        </View>

        <TouchableOpacity onPress={handleSubmit} activeOpacity={0.85} style={styles.submitButton}>
          <Text style={styles.submitText}>Update Password</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#dcdcdc" },
  scrollView: { paddingHorizontal: 24 },
  scrollContent: { paddingTop: 24, paddingBottom: 48 },
  backButton: { marginBottom: 8 },
  backText: { color: "#4a5a6a", fontWeight: "500", fontSize: 14 },
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginBottom: 8 },
  subtitle: { color: "#4a5a6a", fontSize: 14, textAlign: "center", marginBottom: 28, lineHeight: 20 },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: "600", color: "#1b4965", marginBottom: 8 },
  input: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: "#1b4965",
    borderWidth: 1,
    borderColor: "rgba(23, 73, 110, 0.1)",
  },
  submitButton: { backgroundColor: "#5dade2", borderRadius: 16, paddingVertical: 16, alignItems: "center", marginTop: 12 },
  submitText: { color: "#ffffff", fontWeight: "600", fontSize: 16 },
});