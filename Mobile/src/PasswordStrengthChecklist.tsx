import React from "react";
import { View, Text, StyleSheet } from "react-native";

export interface PasswordRequirement {
  label: string;
  test: (password: string) => boolean;
}

export const PASSWORD_REQUIREMENTS: PasswordRequirement[] = [
  { label: "At least 8 characters", test: (p) => p.length >= 8 },
  { label: "One uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { label: "One lowercase letter", test: (p) => /[a-z]/.test(p) },
  { label: "One number", test: (p) => /[0-9]/.test(p) },
  { label: "One special character (!@#$...)", test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export function isPasswordStrong(password: string): boolean {
  return PASSWORD_REQUIREMENTS.every((r) => r.test(password));
}

interface PasswordStrengthChecklistProps {
  password: string;
}

export default function PasswordStrengthChecklist({ password }: PasswordStrengthChecklistProps) {
  return (
    <View style={styles.container}>
      {PASSWORD_REQUIREMENTS.map((req) => {
        const met = req.test(password);
        return (
          <View key={req.label} style={styles.row}>
            <Text style={[styles.checkmark, met && styles.checkmarkMet]}>{met ? "✓" : "○"}</Text>
            <Text style={[styles.label, met && styles.labelMet]}>{req.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 10, marginBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  checkmark: { width: 18, fontSize: 13, color: "#b0b8bf", fontWeight: "700" },
  checkmarkMet: { color: "#22c55e" },
  label: { fontSize: 12, color: "#8a96a3" },
  labelMet: { color: "#22c55e", fontWeight: "600" },
});