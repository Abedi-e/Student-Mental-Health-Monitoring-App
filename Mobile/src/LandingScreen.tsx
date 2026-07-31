import React from "react";
import { View, Text, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export interface LandingScreenProps {
  onStart: () => void;
}

export const LandingScreen: React.FC<LandingScreenProps> = ({ onStart }) => {
  return (
    <SafeAreaView className="flex-1 bg-slate-100 dark:bg-slate-900 justify-center items-center px-8">
      {/* Brand Icon Circle */}
      <View className="w-28 h-28 rounded-full bg-sky-400 dark:bg-sky-500/90 items-center justify-center mb-6 shadow-lg shadow-sky-500/20">
        <Text className="text-5xl">💙</Text>
      </View>

      {/* App Title */}
      <Text className="text-2xl font-bold text-sky-950 dark:text-sky-100 tracking-wide">
        Serene
      </Text>

      {/* Hero Headline */}
      <Text className="mt-2 text-xl font-bold text-sky-950 dark:text-sky-200 text-center leading-snug">
        Your Student Wellness{"\n"}
        Companion
      </Text>

      {/* Subtitle / Tagline */}
      <Text className="mt-10 text-lg text-slate-600 dark:text-slate-300 text-center px-2">
        A safe space for your mental well-being
      </Text>

      {/* Action Button */}
      <Pressable
        onPress={onStart}
        className="mt-12 w-full bg-sky-500 dark:bg-sky-600 py-4 rounded-2xl items-center justify-center shadow-md shadow-sky-500/25 active:bg-sky-600 dark:active:bg-sky-700"
      >
        <Text className="text-white text-center text-lg font-semibold">
          Get Started
        </Text>
      </Pressable>
    </SafeAreaView>
  );
};

export default LandingScreen;