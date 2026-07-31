import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";

// Import modules
import CounsellorChatScreen from "./CounsellorChatScreen";
import CounsellorAvailabilityView from "./CounsellorAvailabilityView";

interface CounsellorDashboardScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
}

const QUICK_LINKS: { label: string; desc: string; page: Page }[] = [
  {
    label: "My Students",
    desc: "View students you have an appointment or chat history with",
    page: "counsellorStudentList",
  },
  {
    label: "Campus Insights",
    desc: "Aggregate, anonymized trends across the whole student body",
    page: "counsellorCampusInsights",
  },
  {
    label: "My Appointments",
    desc: "Everything booked with you, upcoming and past",
    page: "counsellorAppointments",
  },
];

export default function CounsellorDashboardScreen({
  user,
  onOpenMenu,
  onNavigate,
}: CounsellorDashboardScreenProps) {
  const status = user.counsellorApprovalStatus;

  // Tab state to switch between Overview, Chat, and Availability
  const [activeTab, setActiveTab] = useState<"overview" | "chats" | "availability">("overview");

  // Track if a specific chat room is open inside CounsellorChatScreen
  const [inActiveChat, setInActiveChat] = useState(false);

  if (status !== "approved") {
    return (
      <SafeAreaView className="flex-1 bg-slate-100 dark:bg-slate-900" edges={["top", "bottom"]}>
        <AppHeader
          userName={user.name}
          onMenuPress={onOpenMenu}
          onAvatarPress={() => onNavigate("profile")}
        />
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-5xl mb-4">{status === "rejected" ? "🚫" : "⏳"}</Text>
          <Text className="text-sky-950 dark:text-sky-100 font-bold text-xl mb-3 text-center">
            {status === "rejected" ? "Application not approved" : "Pending admin approval"}
          </Text>
          <Text className="text-slate-600 dark:text-slate-400 text-sm text-center leading-relaxed">
            {status === "rejected"
              ? "An admin has reviewed your counsellor application and it wasn't approved. Contact your administrator for details."
              : "Your counsellor account is created, but an admin needs to approve it before students can book or chat with you. Check back soon."}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      className="flex-1 bg-slate-100 dark:bg-slate-900"
      edges={inActiveChat && activeTab === "chats" ? [] : ["top", "bottom"]}
    >
      {/* 1. Hide Header & Tab Bar when inside an active chat thread */}
      {!(inActiveChat && activeTab === "chats") && (
        <>
          <AppHeader
            userName={user.name}
            onMenuPress={onOpenMenu}
            onAvatarPress={() => onNavigate("profile")}
          />

          {/* Dynamic Sub-navigation Tabs */}
          <View className="flex-row bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700/80">
            <TouchableOpacity
              style={{ flex: 1 }}
              className={`py-3.5 items-center ${
                activeTab === "overview" ? "border-b-2 border-sky-500 dark:border-sky-400" : ""
              }`}
              onPress={() => setActiveTab("overview")}
            >
              <Text
                className={`text-sm ${
                  activeTab === "overview"
                    ? "text-sky-950 dark:text-sky-100 font-bold"
                    : "text-slate-600 dark:text-slate-400 font-medium"
                }`}
              >
                Overview
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{ flex: 1 }}
              className={`py-3.5 items-center ${
                activeTab === "chats" ? "border-b-2 border-sky-500 dark:border-sky-400" : ""
              }`}
              onPress={() => setActiveTab("chats")}
            >
              <Text
                className={`text-sm ${
                  activeTab === "chats"
                    ? "text-sky-950 dark:text-sky-100 font-bold"
                    : "text-slate-600 dark:text-slate-400 font-medium"
                }`}
              >
                Messages
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{ flex: 1 }}
              className={`py-3.5 items-center ${
                activeTab === "availability" ? "border-b-2 border-sky-500 dark:border-sky-400" : ""
              }`}
              onPress={() => setActiveTab("availability")}
            >
              <Text
                className={`text-sm ${
                  activeTab === "availability"
                    ? "text-sky-950 dark:text-sky-100 font-bold"
                    : "text-slate-600 dark:text-slate-400 font-medium"
                }`}
              >
                Availability
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Conditional Screen Body */}
      <View className="flex-1">
        {activeTab === "overview" && (
          <ScrollView
            className="px-6"
            contentContainerStyle={{ paddingBottom: 48 }}
            showsVerticalScrollIndicator={false}
          >
            <Text className="text-sky-950 dark:text-sky-100 font-bold text-2xl text-center mt-4">
              Welcome back
            </Text>
            <Text className="text-slate-600 dark:text-slate-400 text-sm text-center mt-2 mb-6 leading-relaxed">
              Here's where you can check in on your students and the wider campus.
            </Text>

            {QUICK_LINKS.map((link) => (
              <TouchableOpacity
                key={link.page}
                onPress={() => onNavigate(link.page)}
                activeOpacity={0.8}
                className="bg-white dark:bg-slate-800 rounded-2xl px-5 py-5 mb-4 shadow-sm border border-slate-200/60 dark:border-slate-700/60"
              >
                <Text className="text-sky-950 dark:text-slate-100 font-bold text-base">
                  {link.label}
                </Text>
                <Text className="text-slate-600 dark:text-slate-400 text-xs mt-1.5 leading-relaxed">
                  {link.desc}
                </Text>
                <Text className="text-sky-600 dark:text-sky-400 font-semibold text-xs mt-3">
                  Open →
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {activeTab === "chats" && (
          <CounsellorChatScreen
            user={user}
            onOpenMenu={onOpenMenu}
            onNavigate={onNavigate}
            onChatStateChange={setInActiveChat}
          />
        )}

        {activeTab === "availability" && <CounsellorAvailabilityView />}
      </View>
    </SafeAreaView>
  );
}