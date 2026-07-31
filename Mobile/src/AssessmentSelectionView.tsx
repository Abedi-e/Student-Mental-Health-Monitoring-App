import React from "react";
import { View, Text, TouchableOpacity } from "react-native";

interface SelectionProps {
  onSelect: (title: "PSS-10" | "DASS-21") => void;
  onBack: () => void;
}

export default function AssessmentSelectionView({ onSelect, onBack }: SelectionProps) {
  return (
    <View className="mt-2">
      <TouchableOpacity onPress={onBack} activeOpacity={0.7} className="my-3 self-start">
        <Text className="text-gray-600 dark:text-slate-400 font-semibold text-sm">
          ← Back to Dashboard
        </Text>
      </TouchableOpacity>
      
      <Text className="text-cyan-900 dark:text-cyan-200 font-bold text-2xl text-center mb-2">
        Select Assessment
      </Text>
      <Text className="text-gray-600 dark:text-slate-400 text-sm text-center mb-7 leading-5">
        Choose a screening tool below to check your current mental wellness metrics.
      </Text>

      {/* PSS-10 Card */}
      <TouchableOpacity 
        className="bg-white dark:bg-slate-800 rounded-2xl p-5 mb-4 shadow-sm active:bg-gray-50 dark:active:bg-slate-700/80" 
        onPress={() => onSelect("PSS-10")} 
        activeOpacity={0.8}
      >
        <View className="flex-row justify-between items-center mb-2">
          <Text className="text-cyan-900 dark:text-cyan-100 font-bold text-lg">
            PSS-10 Check-in
          </Text>
          <View className="bg-sky-100 dark:bg-sky-950 px-2.5 py-1 rounded-lg">
            <Text className="text-sky-700 dark:text-sky-300 text-xs font-bold">
              10 Questions
            </Text>
          </View>
        </View>
        <Text className="text-gray-600 dark:text-slate-300 text-xs leading-5">
          Perceived Stress Scale. Evaluates how unpredictable or overloaded your life circumstances have felt over the past month.
        </Text>
      </TouchableOpacity>

      {/* DASS-21 Card */}
      <TouchableOpacity 
        className="bg-white dark:bg-slate-800 rounded-2xl p-5 mb-4 shadow-sm active:bg-gray-50 dark:active:bg-slate-700/80" 
        onPress={() => onSelect("DASS-21")} 
        activeOpacity={0.8}
      >
        <View className="flex-row justify-between items-center mb-2">
          <Text className="text-cyan-900 dark:text-cyan-100 font-bold text-lg">
            DASS-21 Evaluation
          </Text>
          <View className="bg-orange-100 dark:bg-orange-950/80 px-2.5 py-1 rounded-lg">
            <Text className="text-orange-700 dark:text-orange-300 text-xs font-bold">
              21 Questions
            </Text>
          </View>
        </View>
        <Text className="text-gray-600 dark:text-slate-300 text-xs leading-5">
          Depression, Anxiety, and Stress Scales. Identifies independent emotional factors experienced over the past week.
        </Text>
      </TouchableOpacity>
    </View>
  );
}