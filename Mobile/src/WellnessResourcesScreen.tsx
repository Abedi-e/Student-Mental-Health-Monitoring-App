import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, TextInput, StyleSheet } from "react-native";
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

// Complete, hard-coded educational data store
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
      "Remember: taking a step back to breathe isn't pausing your progress—it is actively protecting the mental clarity you need to perform at your best."
    ]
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
      "Pair this with structured revision schedules that avoid last-minute cramming, and arrive at your testing venue early enough to settle into your environment without rushing."
    ]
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
      "Preventing it requires establishing clear boundaries between study hours and personal time, engaging in hobbies completely disconnected from schoolwork, and knowing when to ask a counselor for support."
    ]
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
      "Aim for a consistent 7 to 8 hours of sleep each night to ensure your brain transitions smoothly through all vital sleep cycles, leaving you fully sharp for morning tasks."
    ]
  }
];

export default function WellnessResourcesScreen({ user, onOpenMenu, onNavigate, onBack }: WellnessResourcesScreenProps) {
  const [search, setSearch] = useState("");
  // Local state container tracking which article is actively open
  const [activeArticle, setActiveArticle] = useState<ArticleData | null>(null);

  // Separating Featured article from normal listing stack
  const featuredArticle = ALL_RESOURCES[0];
  const listArticles = ALL_RESOURCES.slice(1);

  // Filter items dynamically based on character matching inside search bar input
  const filteredArticles = listArticles.filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase())
  );

  // --- SUB-SCREEN LAYER: Dynamic Reading Workspace ---
  if (activeArticle) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => onNavigate("profile")} />
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
          <TouchableOpacity onPress={() => setActiveArticle(null)} activeOpacity={0.7} style={styles.backButton}>
            <Text style={styles.backText}>← Back to Resources</Text>
          </TouchableOpacity>

          <Text style={styles.articleViewTitle}>{activeArticle.title}</Text>
          <Text style={styles.articleViewTime}>{activeArticle.readTime}</Text>
          
          <View style={styles.articleDivider} />

          {activeArticle.paragraphs.map((para, idx) => (
            <Text key={idx} style={styles.paragraphText}>
              {para}
            </Text>
          ))}
        </ScrollView> {/* Fixed: Changed from </View> to </ScrollView> */}
      </SafeAreaView>
    );
  }

  // --- MAIN SCREEN LAYER: Feeds & Browsing Index ---
  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => onNavigate("profile")} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Wellness Resources</Text>
        <Text style={styles.subtitle}>Helpful self-care tips and emotional support resources.</Text>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            placeholder="Search resources..."
            placeholderTextColor="#8a96a3"
            value={search}
            onChangeText={setSearch}
            style={styles.searchInput}
          />
        </View>

        {/* Display Featured Item only when search bar context is clear */}
        {search.trim() === "" && (
          <View style={styles.featuredCard}>
            <Text style={styles.featuredTitle}>{featuredArticle.title}</Text>
            <Text style={styles.featuredBody}>{featuredArticle.body}</Text>
            <TouchableOpacity activeOpacity={0.7} onPress={() => setActiveArticle(featuredArticle)}>
              <Text style={styles.readMore}>[ Read More ]</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Mapped Feed Stack */}
        {filteredArticles.map((a) => (
          <TouchableOpacity 
            key={a.id} 
            activeOpacity={0.7} 
            style={styles.articleCard}
            onPress={() => setActiveArticle(a)}
          >
            <Text style={styles.articleTitle}>{a.title}</Text>
            <Text style={styles.articleTime}>{a.readTime}</Text>
          </TouchableOpacity>
        ))}

        {filteredArticles.length === 0 && search.trim() !== "" && (
          <Text style={styles.emptyText}>No reading resources match your search criteria.</Text>
        )}

        <View style={styles.tipCard}>
          <Text style={styles.tipTitle}>💡 Tip of the Day</Text>
          <Text style={styles.tipBody}>Take short breaks between study sessions to improve concentration.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#dcdcdc" },
  scrollView: { paddingHorizontal: 24 },
  scrollContent: { paddingBottom: 48 },
  backButton: { marginBottom: 8, marginTop: 8, alignSelf: "flex-start" },
  backText: { color: "#4a5a6a", fontWeight: "500", fontSize: 14 },
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginTop: 8 },
  subtitle: { color: "#4a5a6a", fontSize: 14, textAlign: "center", marginTop: 8, marginBottom: 20 },
  searchBox: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,255,255,0.8)", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 20 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, color: "#1b4965", fontSize: 14 },
  featuredCard: { backgroundColor: "#ffffff", borderRadius: 16, paddingHorizontal: 20, paddingVertical: 20, marginBottom: 16, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  featuredTitle: { color: "#1b4965", fontWeight: "600", fontSize: 16, marginBottom: 8 },
  featuredBody: { color: "#4a5a6a", fontSize: 14, lineHeight: 20, marginBottom: 12 },
  readMore: { color: "#5dade2", fontWeight: "600", fontSize: 14 },
  articleCard: { backgroundColor: "#ffffff", borderRadius: 16, paddingHorizontal: 20, paddingVertical: 16, marginBottom: 12, alignItems: "center", shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  articleTitle: { color: "#1b4965", fontWeight: "600", fontSize: 14, textAlign: "center" },
  articleTime: { color: "#4a5a6a", fontSize: 12, marginTop: 4 },
  tipCard: { backgroundColor: "#ffffff", borderRadius: 16, paddingHorizontal: 20, paddingVertical: 20, marginTop: 8, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  tipTitle: { color: "#1b4965", fontWeight: "600", fontSize: 14, marginBottom: 8 },
  tipBody: { color: "#1b4965", fontSize: 14, lineHeight: 20 },
  emptyText: { textAlign: "center", color: "#7F8C8D", marginVertical: 20, fontSize: 14 },
  
  // Custom Styles for detailed article presentation viewport
  articleViewTitle: { color: "#1b4965", fontWeight: "700", fontSize: 22, marginTop: 16, marginBottom: 6 },
  articleViewTime: { color: "#7F8C8D", fontSize: 13, fontWeight: "500" },
  articleDivider: { height: 1, backgroundColor: "#E3E9ED", marginVertical: 16 },
  paragraphText: { color: "#2C3E50", fontSize: 15, lineHeight: 24, marginBottom: 16 },
});