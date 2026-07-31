import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { ApiQuestion } from "./api";

interface ResponseOption {
  label: string;
  score: number;
}

interface QuizProps {
  selectedTitle: "PSS-10" | "DASS-21";
  step: number;
  totalQuestions: number;
  currentQuestion: ApiQuestion | undefined;
  progress: number;
  responseOptions: ResponseOption[];
  onSelectAnswer: (scoreValue: number) => void;
  onCancel: () => void;
}

export default function AssessmentActiveQuizView({
  selectedTitle,
  step,
  totalQuestions,
  currentQuestion,
  progress,
  responseOptions,
  onSelectAnswer,
  onCancel,
}: QuizProps) {
  // Enforce bounding limits [0, 100] to safeguard unexpected styling flex overflows
  const clampedProgress = Math.min(Math.max(progress, 0), 100);

  return (
    <View className="w-full">
      <TouchableOpacity 
        onPress={onCancel} 
        activeOpacity={0.7} 
        className="my-3 self-start"
        accessibilityRole="button"
        accessibilityLabel="Go back to scale selection"
      >
        <Text className="text-gray-600 dark:text-slate-400 font-semibold text-sm">
          ← Choose Another Scale
        </Text>
      </TouchableOpacity>
      
      <Text className="text-cyan-900 dark:text-cyan-200 font-bold text-2xl text-center mt-2">
        {selectedTitle} Check-in
      </Text>
      <Text className="text-gray-600 dark:text-slate-400 text-sm text-center mt-2 mb-6">
        Question {step + 1} of {totalQuestions}
      </Text>

      {/* Progress Track */}
      <View className="w-full h-2 bg-white dark:bg-slate-800 rounded-full mb-8 overflow-hidden">
        <View 
          className="h-full bg-sky-400 dark:bg-sky-500 rounded-full" 
          style={{ width: `${clampedProgress}%` }} 
        />
      </View>

      {currentQuestion && (
        <View className="bg-white dark:bg-slate-800 rounded-3xl px-6 py-7 shadow-sm">
          <Text className="text-cyan-900 dark:text-cyan-100 font-semibold text-lg text-center mb-6 leading-7">
            {currentQuestion.text}
          </Text>
          
          {responseOptions.map((opt, index) => (
            <TouchableOpacity 
              key={`${opt.score}-${index}`} 
              onPress={() => onSelectAnswer(opt.score)} 
              activeOpacity={0.8} 
              className="border border-sky-300/30 dark:border-slate-700 bg-sky-50/30 dark:bg-slate-800/60 rounded-2xl py-4 px-4 mb-3 items-center active:bg-sky-100 dark:active:bg-slate-700"
              accessibilityRole="button"
              accessibilityLabel={`Select option: ${opt.label}`}
            >
              <Text className="text-cyan-900 dark:text-cyan-100 font-medium text-base text-center">
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <Text className="text-gray-400 dark:text-slate-500 text-xs text-center mt-6">
        Your answers remain private and confidential.
      </Text>
    </View>
  );
}