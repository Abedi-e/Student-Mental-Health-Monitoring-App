import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, StyleSheet } from "react-native";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";

// Import your new modules
import CounsellorChatScreen from "./CounsellorChatScreen";
import CounsellorAvailabilityView from "./CounsellorAvailabilityView";

interface CounsellorDashboardScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
}

const QUICK_LINKS: { label: string; desc: string; page: Page }[] = [
  { label: "My Students", desc: "View students you have an appointment or chat history with", page: "counsellorStudentList" },
  { label: "Campus Insights", desc: "Aggregate, anonymized trends across the whole student body", page: "counsellorCampusInsights" },
  { label: "My Appointments", desc: "Everything booked with you, upcoming and past", page: "counsellorAppointments" },
];

export default function CounsellorDashboardScreen({ user, onOpenMenu, onNavigate }: CounsellorDashboardScreenProps) {
  const status = user.counsellorApprovalStatus;
  
  // Tab state to switch between Overview, Chat, and Availability
  const [activeTab, setActiveTab] = useState<"overview" | "chats" | "availability">("overview");

  if (status !== "approved") {
    return (
      <SafeAreaView style={styles.safeArea}>
        <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => {}} />
        <View style={styles.centerFill}>
          <Text style={styles.gateEmoji}>{status === "rejected" ? "🚫" : "⏳"}</Text>
          <Text style={styles.gateTitle}>{status === "rejected" ? "Application not approved" : "Pending admin approval"}</Text>
          <Text style={styles.gateBody}>
            {status === "rejected"
              ? "An admin has reviewed your counsellor application and it wasn't approved. Contact your administrator for details."
              : "Your counsellor account is created, but an admin needs to approve it before students can book or chat with you. Check back soon."}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader userName={user.name} onMenuPress={onOpenMenu} onAvatarPress={() => {}} />
      
      {/* Dynamic Sub-navigation Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity 
          style={[styles.tabItem, activeTab === "overview" && styles.activeTabItem]} 
          onPress={() => setActiveTab("overview")}
        >
          <Text style={[styles.tabText, activeTab === "overview" && styles.activeTabText]}>Overview</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tabItem, activeTab === "chats" && styles.activeTabItem]} 
          onPress={() => setActiveTab("chats")}
        >
          <Text style={[styles.tabText, activeTab === "chats" && styles.activeTabText]}>Messages</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tabItem, activeTab === "availability" && styles.activeTabItem]} 
          onPress={() => setActiveTab("availability")}
        >
          <Text style={[styles.tabText, activeTab === "availability" && styles.activeTabText]}>Availability</Text>
        </TouchableOpacity>
      </View>

      {/* Conditional Screen Rendering */}
      <View style={styles.containerBody}>
        {activeTab === "overview" && (
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={styles.scrollView}>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>Here's where you can check in on your students and the wider campus.</Text>

            {QUICK_LINKS.map((link) => (
              <TouchableOpacity key={link.page} onPress={() => onNavigate(link.page)} activeOpacity={0.8} style={styles.card}>
                <Text style={styles.cardTitle}>{link.label}</Text>
                <Text style={styles.cardDesc}>{link.desc}</Text>
                <Text style={styles.cardArrow}>Open →</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {activeTab === "chats" && (
          <CounsellorChatScreen 
            user={user} 
            onOpenMenu={onOpenMenu}
            onNavigate={onNavigate}
          />
        )}

        {activeTab === "availability" && (
          <CounsellorAvailabilityView />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#dcdcdc" },
  centerFill: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  gateEmoji: { fontSize: 48, marginBottom: 16 },
  gateTitle: { color: "#1b4965", fontWeight: "700", fontSize: 20, marginBottom: 12, textAlign: "center" },
  gateBody: { color: "#4a5a6a", fontSize: 14, textAlign: "center", lineHeight: 20 },
  tabBar: { 
    flexDirection: "row", 
    backgroundColor: "#ffffff", 
    borderBottomWidth: 1, 
    borderColor: "#e3e9ed" 
  },
  tabItem: { 
    flex: 1, 
    paddingVertical: 14, 
    alignItems: "center" 
  },
  activeTabItem: { 
    borderBottomWidth: 3, 
    borderColor: "#5dade2" 
  },
  tabText: { 
    fontSize: 14, 
    fontWeight: "500", 
    color: "#4a5a6a" 
  },
  activeTabText: { 
    color: "#1b4965", 
    fontWeight: "700" 
  },
  containerBody: { 
    flex: 1 
  },
  scrollView: { paddingHorizontal: 24 },
  scrollContent: { paddingBottom: 48 },
  title: { color: "#1b4965", fontWeight: "700", fontSize: 24, textAlign: "center", marginTop: 16 },
  subtitle: { color: "#4a5a6a", fontSize: 14, textAlign: "center", marginTop: 8, marginBottom: 24, lineHeight: 20 },
  card: { backgroundColor: "#ffffff", borderRadius: 18, paddingHorizontal: 20, paddingVertical: 20, marginBottom: 16, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  cardTitle: { color: "#1b4965", fontWeight: "700", fontSize: 17 },
  cardDesc: { color: "#4a5a6a", fontSize: 13, marginTop: 6, lineHeight: 18 },
  cardArrow: { color: "#5dade2", fontWeight: "600", fontSize: 13, marginTop: 10 },
});