import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";

interface HelpScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

const FAQS = [
  {
    q: "How does the mental health assessment work?",
    a: "The assessment consists of guided questions designed to help students understand their emotional wellbeing and identify areas where support may be helpful.",
  },
  {
    q: "Is my information kept private?",
    a: "Yes. Your data is encrypted and only used to personalize your wellness experience.",
  },
  {
    q: "How do I book a counselling appointment?",
    a: "Go to Quick Actions on your dashboard and tap 'Book appointment' to choose a date and time.",
  },
  {
    q: "How can I contact student support services?",
    a: "Use the 'Contact Student Support' option below or reach out through the counsellor chat.",
  },
];

export default function HelpScreen({
  user,
  onOpenMenu,
  onNavigate,
  onBack,
}: HelpScreenProps) {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<number | null>(0);

  const filtered = FAQS.filter(
    (f) =>
      f.q.toLowerCase().includes(search.toLowerCase()) ||
      f.a.toLowerCase().includes(search.toLowerCase())
  );

  const handleContactSupport = () => {
    Linking.openURL("mailto:support@serene.edu");
  };

  return (
    <SafeAreaView
      className="flex-1 bg-slate-100 dark:bg-slate-900"
      edges={["top", "bottom"]}
    >
      <AppHeader
        userName={user.name}
        onMenuPress={onOpenMenu}
        onAvatarPress={() => onNavigate("profile")}
      />

      <ScrollView
        className="px-6"
        contentContainerStyle={{ paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Back Button */}
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          className="my-2 self-start"
        >
          <Text className="text-slate-600 dark:text-sky-300 font-medium text-sm">
            ← Back
          </Text>
        </TouchableOpacity>

        {/* Screen Header */}
        <Text className="text-sky-950 dark:text-sky-100 font-bold text-2xl text-center mt-2">
          Help & FAQ
        </Text>
        <Text className="text-slate-600 dark:text-slate-400 text-sm text-center mt-2 mb-6">
          Find answers to common questions about Serene.
        </Text>

        {/* Search Bar */}
        <View className="flex-row items-center bg-white dark:bg-slate-800 rounded-2xl px-4 py-3 mb-5 border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
          <Text className="text-base mr-2.5">🔍</Text>
          <TextInput
            placeholder="Search questions or topics..."
            placeholderTextColor="#94a3b8"
            value={search}
            onChangeText={setSearch}
            className="flex-1 text-sky-950 dark:text-slate-100 text-sm p-0"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")} activeOpacity={0.7}>
              <Text className="text-slate-400 text-xs font-bold">✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* FAQ Accordion List */}
        {filtered.map((item, i) => {
          const isOpen = expanded === i;
          return (
            <TouchableOpacity
              key={item.q}
              onPress={() => setExpanded(isOpen ? null : i)}
              activeOpacity={0.8}
              className="bg-white dark:bg-slate-800 rounded-2xl px-5 py-4 mb-3 border border-slate-200/60 dark:border-slate-700/60 shadow-sm"
            >
              <View className="flex-row items-center justify-between">
                <Text className="flex-1 text-sky-950 dark:text-slate-100 font-semibold text-sm pr-2">
                  {item.q}
                </Text>
                <Text className="text-slate-400 dark:text-slate-500 text-xs font-bold">
                  {isOpen ? "▲" : "▼"}
                </Text>
              </View>

              {isOpen && (
                <Text className="text-slate-600 dark:text-slate-300 text-sm mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/50 leading-relaxed">
                  {item.a}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}

        {/* Empty State when Search Matches Nothing */}
        {filtered.length === 0 && (
          <View className="py-8 items-center">
            <Text className="text-slate-400 dark:text-slate-500 text-center text-sm">
              No matching questions found for "{search}".
            </Text>
          </View>
        )}

        {/* Additional Support Section */}
        <Text className="text-sky-950 dark:text-sky-100 font-bold text-xl text-center mt-8 mb-4">
          Need more help?
        </Text>

        <TouchableOpacity
          onPress={handleContactSupport}
          activeOpacity={0.8}
          className="bg-white dark:bg-slate-800 rounded-2xl p-5 mb-4 border border-slate-200/60 dark:border-slate-700/60 shadow-sm flex-row items-center"
        >
          <View className="w-10 h-10 rounded-full bg-sky-100 dark:bg-sky-900/60 items-center justify-center mr-3.5">
            <Text className="text-lg">📧</Text>
          </View>
          <View className="flex-1">
            <Text className="text-sky-950 dark:text-slate-100 font-semibold text-sm">
              Contact Student Support
            </Text>
            <Text className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
              Reach out via email if you need direct assistance.
            </Text>
          </View>
          <Text className="text-slate-400 dark:text-slate-500 text-lg pl-2">
            ›
          </Text>
        </TouchableOpacity>

        {/* Feedback Action */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => onNavigate("wellnessTools")}
          className="bg-sky-600 dark:bg-sky-500 rounded-2xl py-4 items-center shadow-md active:bg-sky-700"
        >
          <Text className="text-white font-semibold text-base">
            Send App Feedback
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}