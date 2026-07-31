import React from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";

interface WellnessToolsScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

const TOOLS: { title: string; desc: string; page: Page }[] = [
  { 
    title: "Journaling", 
    desc: "Reflect on your thoughts, express your emotions, and track your growth.", 
    page: "journal" 
  },
  { 
    title: "Breathing exercise", 
    desc: "Follow guided breathing patterns to relax and reduce stress.", 
    page: "breathingExercise" 
  },
  { 
    title: "Calming music", 
    desc: "Listen to calming sounds and peaceful music.", 
    page: "calmingMusic" 
  },
  { 
    title: "Relaxation session", 
    desc: "Short guided exercises for emotional relaxation.", 
    page: "relaxationSession" 
  },
  { 
    title: "Wellness Resources", 
    desc: "Helpful self-care tips and emotional support resources.", 
    page: "wellnessResources" 
  },
];

export default function WellnessToolsScreen({ user, onOpenMenu, onNavigate, onBack }: WellnessToolsScreenProps) {
  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      className="flex-1 bg-slate-100 dark:bg-slate-900"
    >
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => onNavigate("profile")} />
      
      <ScrollView
        className="flex-1 px-6"
        contentContainerStyle={{ paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} className="my-2 self-start py-1">
          <Text className="text-slate-600 dark:text-slate-400 font-medium text-sm">← Back</Text>
        </TouchableOpacity>

        <Text className="text-sky-950 dark:text-slate-50 font-bold text-2xl text-center mt-2">
          Take a moment
        </Text>
        <Text className="text-slate-600 dark:text-slate-400 text-sm text-center mt-2 mb-6">
          Breathe, relax and take care of yourself
        </Text>

        {TOOLS.map((tool) => (
          <View
            key={tool.page}
            className="bg-white dark:bg-slate-800 rounded-3xl p-6 items-center mb-4 border border-slate-200/60 dark:border-slate-700/60 shadow-sm"
          >
            <Text className="text-sky-950 dark:text-slate-50 font-semibold text-lg mb-2 text-center">
              {tool.title}
            </Text>
            <Text className="text-slate-600 dark:text-slate-300 text-sm text-center mb-4 leading-5">
              {tool.desc}
            </Text>
            <TouchableOpacity
              onPress={() => onNavigate(tool.page)}
              activeOpacity={0.85}
              className="bg-sky-400 dark:bg-sky-500 rounded-full px-10 py-3 active:bg-sky-500 dark:active:bg-sky-600"
            >
              <Text className="text-white font-semibold text-sm">Start</Text>
            </TouchableOpacity>
          </View>
        ))}

        {/* Tip Card */}
        <View className="bg-sky-100 dark:bg-sky-950/60 rounded-3xl p-6 items-center border border-sky-200/50 dark:border-sky-800/50 mt-2">
          <Text className="text-sky-950 dark:text-sky-200 font-semibold text-base mb-2">
            Wellness tip
          </Text>
          <Text className="text-slate-700 dark:text-sky-300/90 text-sm text-center leading-5">
            Take short breaks during study sessions to reduce fatigue
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}