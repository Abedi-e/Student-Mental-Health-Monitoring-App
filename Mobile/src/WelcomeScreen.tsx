import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { UserX, LogIn } from "lucide-react-native";
import { useColorScheme } from "nativewind";

interface WelcomeScreenProps {
  onNavigate: (page: "anonymous" | "login" | "register") => void;
}

export default function WelcomeScreen({
  onNavigate,
}: WelcomeScreenProps): React.JSX.Element {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <View className="w-full items-center justify-center px-7">
      {/* Centered Circular Logo Frame matching Landing Screen */}
      <View className="w-28 h-28 rounded-full bg-sky-400 dark:bg-sky-500 items-center justify-center mb-6 mt-2 shadow-sm">
        <Text className="text-5xl">💙</Text>
      </View>

      <Text className="text-2xl font-bold text-sky-950 dark:text-slate-50 text-center">
        Welcome to Serene
      </Text>
      <Text className="mt-3.5 text-lg text-slate-600 dark:text-slate-300 text-center leading-6 mb-8">
        Choose how you would like to continue your mindfulness journey
      </Text>

      <View className="w-full">
        {/* Primary Action */}
        <TouchableOpacity
          onPress={() => onNavigate("anonymous")}
          activeOpacity={0.85}
          className="w-full bg-sky-400 dark:bg-sky-500 py-4 rounded-2xl flex-row items-center justify-center mb-4 active:bg-sky-500 dark:active:bg-sky-600"
        >
          <UserX size={20} color="white" className="mr-2.5" />
          <Text className="text-white text-lg font-semibold">
            Continue Anonymously
          </Text>
        </TouchableOpacity>

        {/* Secondary Outline Action */}
        <TouchableOpacity
          onPress={() => onNavigate("login")}
          activeOpacity={0.7}
          className="w-full bg-transparent border-2 border-sky-900 dark:border-sky-400 py-3.5 rounded-2xl flex-row items-center justify-center mb-4 active:bg-sky-50 dark:active:bg-slate-800"
        >
          <LogIn
            size={20}
            color={isDark ? "#38bdf8" : "#0c4a6e"}
            className="mr-2.5"
          />
          <Text className="text-sky-900 dark:text-sky-400 text-lg font-semibold">
            Login to Account
          </Text>
        </TouchableOpacity>
      </View>

      <View className="items-center mt-5">
        <Text className="text-base text-slate-600 dark:text-slate-400">
          Don't have an account?
        </Text>
        <TouchableOpacity
          onPress={() => onNavigate("register")}
          activeOpacity={0.7}
        >
          <Text className="text-base font-bold text-sky-900 dark:text-sky-400 mt-1.5">
            Register Here
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}