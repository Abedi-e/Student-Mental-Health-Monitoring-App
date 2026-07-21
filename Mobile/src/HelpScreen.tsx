import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, TextInput, StyleSheet } from "react-native";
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
  { q: "Is my information kept private?", a: "Yes. Your data is encrypted and only used to personalize your wellness experience." },
  { q: "How do I book a counselling appointment?", a: "Go to Quick Actions on your dashboard and tap 'Book appointment' to choose a date and time." },
  { q: "How can I contact student support services?", a: "Use the 'Contact Student Support' option below or reach out through the counsellor chat." },
];

export default function HelpScreen({ user, onOpenMenu, onNavigate, onBack }: HelpScreenProps) {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<number | null>(0);

  const filtered = FAQS.filter((f) => f.q.toLowerCase().includes(search.toLowerCase()));

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => onNavigate("profile")} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Help & FAQ</Text>
        <Text style={styles.subtitle}>Find answers to questions about the app.</Text>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            placeholder="Search questions..."
            placeholderTextColor="#8a96a3"
            value={search}
            onChangeText={setSearch}
            style={styles.searchInput}
          />
        </View>

        {filtered.map((item, i) => {
          const isOpen = expanded === i;
          return (
            <TouchableOpacity key={item.q} onPress={() => setExpanded(isOpen ? null : i)} activeOpacity={0.8} style={styles.faqCard}>
              <Text style={styles.faqQuestion}>{item.q}</Text>
              {isOpen && <Text style={styles.faqAnswer}>{item.a}</Text>}
            </TouchableOpacity>
          );
        })}

        <Text style={styles.moreHelpTitle}>Need more help?</Text>

        <View style={styles.supportCard}>
          <Text style={styles.faqQuestion}>📧 Contact Student Support</Text>
          <Text style={styles.supportDesc}>Reach out if you need additional assistance.</Text>
        </View>

        <TouchableOpacity activeOpacity={0.85} style={styles.feedbackButton}>
          <Text style={styles.feedbackText}>Send Feedback</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#dcdcdc" },
  scrollView: { paddingHorizontal: 24 },
  scrollContent: { paddingBottom: 48 },
  backButton: { marginBottom: 8, marginTop: 8 },
  backText: { color: "#4a5a6a", fontWeight: "500", fontSize: 14 },
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginTop: 8 },
  subtitle: { color: "#4a5a6a", fontSize: 14, textAlign: "center", marginTop: 8, marginBottom: 20 },
  searchBox: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,255,255,0.8)", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 20 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, color: "#1b4965", fontSize: 14 },
  faqCard: { backgroundColor: "#ffffff", borderRadius: 16, paddingHorizontal: 20, paddingVertical: 16, marginBottom: 12, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  faqQuestion: { color: "#1b4965", fontWeight: "600", fontSize: 14 },
  faqAnswer: { color: "#4a5a6a", fontSize: 14, marginTop: 8, lineHeight: 20 },
  moreHelpTitle: { color: "#1b4965", fontWeight: "700", fontSize: 20, textAlign: "center", marginTop: 24, marginBottom: 16 },
  supportCard: { backgroundColor: "#ffffff", borderRadius: 16, paddingHorizontal: 20, paddingVertical: 16, marginBottom: 16, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  supportDesc: { color: "#4a5a6a", fontSize: 14, marginTop: 4 },
  feedbackButton: { backgroundColor: "#5dade2", borderRadius: 16, paddingVertical: 16, alignItems: "center" },
  feedbackText: { color: "#ffffff", fontWeight: "600", fontSize: 16 },
});