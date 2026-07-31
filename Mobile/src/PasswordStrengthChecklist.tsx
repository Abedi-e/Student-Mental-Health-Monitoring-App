import React from "react";
import { View, Text } from "react-native";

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

export default function PasswordStrengthChecklist({
  password,
}: PasswordStrengthChecklistProps) {
  const metCount = PASSWORD_REQUIREMENTS.filter((r) => r.test(password)).length;
  const progressPercent = (metCount / PASSWORD_REQUIREMENTS.length) * 100;

  // Dynamic strength label & bar color
  const getStrengthMeta = () => {
    if (metCount === 0) return { color: "bg-slate-300 dark:bg-slate-700", text: "" };
    if (metCount <= 2) return { color: "bg-red-500", text: "Weak" };
    if (metCount <= 4) return { color: "bg-amber-500", text: "Moderate" };
    return { color: "bg-emerald-500", text: "Strong" };
  };

  const { color: barColorClass, text: strengthText } = getStrengthMeta();

  return (
    <View className="mt-2.5 mb-1 w-full">
      {/* Strength Progress Indicator */}
      {password.length > 0 && (
        <View className="mb-3">
          <View className="flex-row items-center justify-between mb-1">
            <Text className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Password Strength
            </Text>
            <Text className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {strengthText}
            </Text>
          </View>
          <View className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <View
              className={`h-full ${barColorClass} transition-all duration-300 rounded-full`}
              style={{ width: `${progressPercent}%` }}
            />
          </View>
        </View>
      )}

      {/* Requirement Items Checklist */}
      <View className="gap-1.5">
        {PASSWORD_REQUIREMENTS.map((req) => {
          const met = req.test(password);
          return (
            <View key={req.label} className="flex-row items-center">
              <Text
                className={`w-5 text-xs font-bold ${
                  met ? "text-emerald-500" : "text-slate-400 dark:text-slate-600"
                }`}
              >
                {met ? "✓" : "○"}
              </Text>
              <Text
                className={`text-xs ${
                  met
                    ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                    : "text-slate-500 dark:text-slate-400 font-normal"
                }`}
              >
                {req.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}