import React from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { Page } from "./types";

interface SubScaleData {
  score: number;
  severity?: string;
  stress_level?: string; // Captures snake_case model tracking variants safely
}

interface ResultsProps {
  selectedTitle: "PSS-10" | "DASS-21";
  finalResult: {
    score: number;
    stress_level: string;
    breakdown?: Record<string, SubScaleData>;
  };
  onNavigate: (page: Page) => void;
}

export default function AssessmentResultsView({ selectedTitle, finalResult, onNavigate }: ResultsProps) {
  
  const getTherapeuticAdvice = (severity: string) => {
    const cleanSev = (severity || "").toLowerCase();
    if (cleanSev.includes("severe") || cleanSev.includes("high") || cleanSev.includes("extremely")) {
      return {
        advice: "You are dealing with an intense emotional load right now. Remember that these scores are temporary reflections of stress, not permanent labels of who you are.",
        steps: [
          "🚨 Consider tapping the side menu to connect with a campus counsellor.",
          "💬 Open the chat module to initiate a supportive peer dialogue session.",
          "🛑 Take an intentional evening break away from digital tools to clear your mind."
        ]
      };
    } else if (cleanSev.includes("moderate")) {
      return {
        advice: "Your tracking logs reflect moderately elevated pressures. This is typically a gentle reminder from your body to deliberately slow down and introduce balance.",
        steps: [
          "📅 Set up a preventative check-in block via the appointments module.",
          "🧘 Try a brief 5-minute deep-breathing routine during transitional gaps today.",
          "📝 Note down any non-essential responsibilities you can comfortably postpone."
        ]
      };
    } else {
      return {
        advice: "Your baseline values are currently resting within balanced, safe parameters. Continue preserving your present lifestyle habits!",
        steps: [
          "✅ Maintain consistency with daily mood check-ins to monitor wellness patterns.",
          "💧 Keep protecting regular hydration, physical motion intervals, and solid sleep.",
          "🤝 Extend a word of encouragement to a fellow classmate today."
        ]
      };
    }
  };

  const adviceContent = getTherapeuticAdvice(finalResult.stress_level);

  return (
    <ScrollView 
      className="mt-2" 
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 32 }}
    >
      <Text className="text-cyan-900 dark:text-cyan-200 font-bold text-2xl text-center mt-2">
        Your Assessment Report
      </Text>
      <Text className="text-gray-600 dark:text-slate-400 text-sm text-center mt-2 mb-6">
        Evaluated on {new Date().toLocaleDateString()}
      </Text>

      <View className="bg-white dark:bg-slate-800 rounded-3xl p-6 items-center mb-6 shadow-sm">
        <Text className="text-xs text-gray-400 dark:text-slate-400 font-semibold">
          Cumulative Score Value
        </Text>
        <Text className="text-5xl font-extrabold text-cyan-900 dark:text-cyan-100 my-1">
          {finalResult.score}
        </Text>
        <View className="bg-sky-100 dark:bg-sky-950/80 px-3.5 py-1.5 rounded-xl">
          <Text className="text-xs font-bold text-sky-600 dark:text-sky-400">
            {(finalResult.stress_level || "UNKNOWN").toUpperCase()}
          </Text>
        </View>
      </View>

      {/* DASS-21 Multi-Metric Sub-scale Analysis */}
      {selectedTitle === "DASS-21" && finalResult.breakdown && (
        <View className="bg-white dark:bg-slate-800 rounded-2xl p-4 mb-2 shadow-sm">
          <Text className="text-base font-bold text-cyan-900 dark:text-cyan-200 mb-2">
            Scale Multi-Metric Summary
          </Text>
          {Object.entries(finalResult.breakdown).map(([category, info], index, array) => {
            const currentSeverity = info.severity || info.stress_level || "Normal";
            const isLast = index === array.length - 1;
            
            return (
              <View 
                key={category} 
                className={`flex-row justify-between py-2 ${
                  !isLast ? "border-b border-gray-100 dark:border-slate-700/60" : ""
                }`}
              >
                <Text className="text-xs font-bold text-gray-500 dark:text-slate-400">
                  {category.toUpperCase()}
                </Text>
                <Text className="text-xs text-cyan-900 dark:text-cyan-100 font-semibold">
                  {info.score} ({currentSeverity})
                </Text>
              </View>
            );
          })}
        </View>
      )}

      <Text className="text-base font-bold text-cyan-900 dark:text-cyan-200 mt-4 mb-2">
        A Message for You
      </Text>
      <Text className="text-sm text-gray-600 dark:text-slate-300 leading-5 bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm">
        {adviceContent.advice}
      </Text>

      <Text className="text-base font-bold text-cyan-900 dark:text-cyan-200 mt-4 mb-2">
        Recommended Action Steps
      </Text>
      {adviceContent.steps.map((stepItem, index) => (
        <View 
          key={index} 
          className="bg-white dark:bg-slate-800 p-3.5 rounded-xl mb-2 border-l-4 border-l-sky-400 dark:border-l-sky-500 shadow-sm"
        >
          <Text className="text-xs text-gray-800 dark:text-slate-200 leading-5">
            {stepItem}
          </Text>
        </View>
      ))}

      <TouchableOpacity 
        className="bg-cyan-900 dark:bg-cyan-700 rounded-2xl py-4 items-center mt-6 mb-3 active:bg-cyan-950 dark:active:bg-cyan-800" 
        onPress={() => onNavigate("dashboard")} 
        activeOpacity={0.8}
      >
        <Text className="text-white text-base font-bold">
          Return to Dashboard
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}