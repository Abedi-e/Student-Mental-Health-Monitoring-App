import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";

interface WellnessResourcesScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

interface ArticleData {
  id: string;
  title: string;
  readTime: string;
  body: string;
  paragraphs: string[];
}

// Complete educational data store
const ALL_RESOURCES: ArticleData[] = [
  {
    id: "academic-stress",
    title: "Understanding Academic Stress",
    readTime: "8 minute read",
    body: "Learn how stress affects academic performance and discover healthy coping strategies.",
    paragraphs: [
      "Academic stress is a common response to intense educational demands, heavy workloads, and the pressure to succeed. While a small amount of stress can be motivating, chronic pressure often triggers a state of constant mental fatigue.",
      "When stress levels spike, your brain shifts focus from critical thinking and memory retention to basic survival mechanisms. This can lead to decreased concentration, procrastination, and difficulty processing new information during classes.",
      "To counter this, try breaking large assignments down into bite-sized milestones. Practicing mindfulness, maintaining a predictable daily routine, and setting realistic milestones can significantly reduce your daily mental load.",
      "Remember: taking a step back to breathe isn't pausing your progress—it is actively protecting the mental clarity you need to perform at your best.",
    ],
  },
  {
    id: "exam-anxiety",
    title: "Managing Exam Anxiety",
    readTime: "5 minute read",
    body: "Practical tips to calm your mind and stay focused during high-pressure assessments.",
    paragraphs: [
      "Exam anxiety goes beyond normal pre-test jitters; it is an intense emotional reaction that can completely block your ability to recall information you actually know well.",
      "Physical symptoms often include a racing heart, shallow breathing, or tension headaches. Psychologically, it manifests as negative self-talk and catastrophic thinking about worst-case scenarios.",
      "You can combat this by using the '4-7-8' breathing technique: inhale deeply for 4 seconds, hold your breath for 7 seconds, and exhale slowly for 8 seconds to reset your nervous system.",
      "Pair this with structured revision schedules that avoid last-minute cramming, and arrive at your testing venue early enough to settle into your environment without rushing.",
    ],
  },
  {
    id: "burnout",
    title: "Recognizing Burnout",
    readTime: "7 minute read",
    body: "Identify the signs of emotional exhaustion before you hit a wall.",
    paragraphs: [
      "Burnout is a state of emotional, physical, and mental exhaustion caused by excessive and prolonged stress. It occurs when you feel overwhelmed, emotionally drained, and unable to meet constant demands.",
      "Key indicators include chronic fatigue, a sudden drop in academic motivation, feelings of cynicism or detachment toward your studies, and a sense of ineffectiveness.",
      "Unlike standard tiredness which yields to a good night's sleep, burnout requires a deliberate re-evaluation of your boundaries, commitments, and daily habits.",
      "Preventing it requires establishing clear boundaries between study hours and personal time, engaging in hobbies completely disconnected from schoolwork, and knowing when to ask a counselor for support.",
    ],
  },
  {
    id: "sleep-quality",
    title: "Improving Sleep Quality",
    readTime: "6 minute read",
    body: "Establish a restorative night routine to boost your cognitive focus and energy.",
    paragraphs: [
      "Sleep is the primary mechanism your brain uses to consolidate memory, process complex learning, and flush out metabolic waste built up throughout the day.",
      "Consistently cutting sleep short to study actually yields diminishing returns, as sleep deprivation severely impairs critical thinking, emotional regulation, and working memory.",
      "Build a better routine by eliminating screen exposure at least 30 minutes before bed, keeping your room cool and dark, and avoiding heavy meals or stimulants late in the evening.",
      "Aim for a consistent 7 to 8 hours of sleep each night to ensure your brain transitions smoothly through all vital sleep cycles, leaving you fully sharp for morning tasks.",
    ],
  },
];

export default function WellnessResourcesScreen({
  user,
  onOpenMenu,
  onNavigate,
  onBack,
}: WellnessResourcesScreenProps) {
  const [search, setSearch] = useState("");
  const [activeArticle, setActiveArticle] = useState<ArticleData | null>(null);

  const featuredArticle = ALL_RESOURCES[0];
  const listArticles = ALL_RESOURCES.slice(1);

  const filteredArticles = listArticles.filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase())
  );

  // --- SUB-SCREEN LAYER: Dynamic Reading Workspace ---
  if (activeArticle) {
    return (
      <SafeAreaView
        edges={["top", "bottom"]}
        className="flex-1 bg-slate-100 dark:bg-slate-900"
      >
        <AppHeader
          userName={user.name}
          onMenuPress={onOpenMenu}
          onAvatarPress={() => onNavigate("profile")}
        />
        <ScrollView
          className="flex-1 px-6"
          contentContainerStyle={{ paddingBottom: 48 }}
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity
            onPress={() => setActiveArticle(null)}
            activeOpacity={0.7}
            className="my-2 self-start py-1"
          >
            <Text className="text-slate-600 dark:text-slate-400 font-medium text-sm">
              ← Back to Resources
            </Text>
          </TouchableOpacity>

          <Text className="text-sky-950 dark:text-slate-50 font-bold text-2xl mt-4 mb-1.5">
            {activeArticle.title}
          </Text>
          <Text className="text-slate-500 dark:text-slate-400 text-xs font-medium">
            {activeArticle.readTime}
          </Text>

          <View className="h-[1px] bg-slate-200 dark:bg-slate-800 my-4" />

          {activeArticle.paragraphs.map((para, idx) => (
            <Text
              key={idx}
              className="text-slate-800 dark:text-slate-200 text-base leading-6 mb-4"
            >
              {para}
            </Text>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // --- MAIN SCREEN LAYER: Feeds & Browsing Index ---
  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      className="flex-1 bg-slate-100 dark:bg-slate-900"
    >
      <AppHeader
        userName={user.name}
        onMenuPress={onOpenMenu}
        onAvatarPress={() => onNavigate("profile")}
      />
      <ScrollView
        className="flex-1 px-6"
        contentContainerStyle={{ paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          className="my-2 self-start py-1"
        >
          <Text className="text-slate-600 dark:text-slate-400 font-medium text-sm">
            ← Back
          </Text>
        </TouchableOpacity>

        <Text className="text-sky-950 dark:text-slate-50 font-bold text-2xl text-center mt-2">
          Wellness Resources
        </Text>
        <Text className="text-slate-600 dark:text-slate-400 text-sm text-center mt-2 mb-5">
          Helpful self-care tips and emotional support resources.
        </Text>

        {/* Search Bar */}
        <View className="flex-row items-center bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 rounded-xl px-4 py-3 mb-5 shadow-sm">
          <Text className="mr-2.5 text-base">🔍</Text>
          <TextInput
            placeholder="Search resources..."
            placeholderTextColor="#94a3b8"
            value={search}
            onChangeText={setSearch}
            className="flex-1 text-sky-950 dark:text-slate-100 text-sm p-0"
          />
        </View>

        {/* Featured Card */}
        {search.trim() === "" && (
          <View className="bg-white dark:bg-slate-800 rounded-2xl p-5 mb-4 border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
            <Text className="text-sky-950 dark:text-slate-50 font-semibold text-base mb-2">
              {featuredArticle.title}
            </Text>
            <Text className="text-slate-600 dark:text-slate-300 text-sm leading-5 mb-3">
              {featuredArticle.body}
            </Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setActiveArticle(featuredArticle)}
            >
              <Text className="text-sky-500 dark:text-sky-400 font-semibold text-sm">
                [ Read More ]
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Article List */}
        {filteredArticles.map((a) => (
          <TouchableOpacity
            key={a.id}
            activeOpacity={0.7}
            className="bg-white dark:bg-slate-800 rounded-2xl px-5 py-4 mb-3 items-center border border-slate-200/60 dark:border-slate-700/60 shadow-sm active:bg-slate-50 dark:active:bg-slate-700/50"
            onPress={() => setActiveArticle(a)}
          >
            <Text className="text-sky-950 dark:text-slate-50 font-semibold text-sm text-center">
              {a.title}
            </Text>
            <Text className="text-slate-500 dark:text-slate-400 text-xs mt-1">
              {a.readTime}
            </Text>
          </TouchableOpacity>
        ))}

        {filteredArticles.length === 0 && search.trim() !== "" && (
          <Text className="text-center text-slate-500 dark:text-slate-400 my-5 text-sm">
            No reading resources match your search criteria.
          </Text>
        )}

        {/* Tip of the Day Card */}
        <View className="bg-white dark:bg-slate-800 rounded-2xl p-5 mt-2 border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
          <Text className="text-sky-950 dark:text-slate-50 font-semibold text-sm mb-2">
            💡 Tip of the Day
          </Text>
          <Text className="text-sky-950 dark:text-slate-200 text-sm leading-5">
            Take short breaks between study sessions to improve concentration.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}