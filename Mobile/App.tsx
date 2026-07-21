import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, KeyboardAvoidingView, Platform, StyleSheet, Alert } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaProvider } from "react-native-safe-area-context";

// Relative path imports going into your src folder
import LandingScreen from "./src/LandingScreen";
import WelcomeScreen from "./src/WelcomeScreen";
import AuthScreens from "./src/AuthScreens";
import DashboardScreen from "./src/DashboardScreen";
import SideMenu from "./src/SideMenu";
import AnimatedBackButton from "./src/AnimatedBackButton";
import ProfileScreen from "./src/ProfileScreen";
import SettingsScreen from "./src/SettingsScreen";
import PrivacyScreen from "./src/PrivacyScreen";
import ChangePasswordScreen from "./src/ChangePasswordScreen";
import HelpScreen from "./src/HelpScreen";
import NotificationsScreen from "./src/NotificationsScreen";
import WellnessToolsScreen from "./src/WellnessToolsScreen";
import StartAssessmentScreen from "./src/StartAssessmentScreen";
import CounsellorListScreen from "./src/CounsellorListScreen";
import CounsellorChatScreen from "./src/CounsellorChatScreen";
import BookAppointmentScreen from "./src/BookAppointmentScreen";
import BreathingExerciseScreen from "./src/BreathingExerciseScreen";
import RelaxationSessionScreen from "./src/RelaxationSessionScreen";
import CalmingMusicScreen from "./src/CalmingMusicScreen";
import WellnessResourcesScreen from "./src/WellnessResourcesScreen";
import AboutAppScreen from "./src/AboutAppScreen";
import FloatingActionMenu from "./src/FloatingActionMenu";
import StaffSideMenu from "./src/StaffSideMenu";
import CounsellorDashboardScreen from "./src/CounsellorDashboardScreen";
import CounsellorStudentListScreen from "./src/CounsellorStudentListScreen";
import CounsellorStudentInsightsScreen from "./src/CounsellorStudentInsightsScreen";
import CounsellorCampusInsightsScreen from "./src/CounsellorCampusInsightsScreen";
import CounsellorAppointmentsScreen from "./src/CounsellorAppointmentsScreen";
import AdminDashboardScreen from "./src/AdminDashboardScreen";
import AdminPendingCounsellorsScreen from "./src/AdminPendingCounsellorsScreen";
import { Page, UserProfile, DEFAULT_STATS } from "./src/types";
import { fetchMe, logoutLocal, registerAnonymous, ApiUser, ApiCounsellor, clearTokens } from "./src/api";

// Prevent splash screen from hiding automatically while we check auth session
try {
  SplashScreen.preventAutoHideAsync().catch(() => {});
} catch (e) {
  console.warn("Native splash screen initialization skipped:", e);
}

const PAGES_WITH_HEADER: Page[] = [
  "dashboard",
  "profile",
  "help",
  "notifications",
  "wellnessTools",
  "startAssessment",
  "counsellorList",
  "counsellorChat",
  "bookAppointment",
  "breathingExercise",
  "relaxationSession",
  "calmingMusic",
  "wellnessResources",
];

function homePageForRole(role: string): Page {
  if (role === "counsellor") return "counsellorDashboard";
  if (role === "admin") return "adminDashboard";
  return "dashboard";
}

// Wrapper for your core App logic to ensure SafeAreaProvider is always available at the root level
export default function App() {
  return (
    <SafeAreaProvider>
      <MainAppFlow />
    </SafeAreaProvider>
  );
}

function MainAppFlow() {
  const [page, setPage] = useState<Page>("landing");
  const [menuVisible, setMenuVisible] = useState(false);
  const [history, setHistory] = useState<Page[]>([]);
  const [selectedCounsellor, setSelectedCounsellor] = useState<ApiCounsellor | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<ApiUser | null>(null);
  
  // Parameterized tracking for questionnaire state initialization
  const [activeAssessmentTitle, setActiveAssessmentTitle] = useState<"PSS-10" | "DASS-21">("PSS-10");

  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: "Friend",
    isAnonymous: false,
    role: "UEAB Student",
    stats: DEFAULT_STATS,
  });
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    async function prepareApp() {
      try {
        // --- TEMPORARY SESSION WIPE (Option 2) ---
        // Comment out or delete the line below after you log in successfully once!
        // await clearTokens(); 
        
        // 1. Give the native layout rendering cycle 100ms to mount and stabilize
        await new Promise((resolve) => setTimeout(resolve, 100));

        // 2. Fetch session data
        const user = await fetchMe();
        setUserProfile({
          name: user.full_name,
          isAnonymous: user.is_anonymous_mode,
          role: user.role,
          id: user.id,
          counsellorApprovalStatus: user.counsellor_approval_status,
          stats: DEFAULT_STATS,
        });
        setPage(homePageForRole(user.role));
      } catch (error) {
        console.log("No active session found:", error);
      } finally {
        // 3. Complete checking session state
        setCheckingSession(false);
        
        // 4. Safely hide native splash screen without blocking execution
        try {
          await SplashScreen.hideAsync();
        } catch (splashError) {
          console.warn("Failed to hide splash screen natively:", splashError);
        }
      }
    }

    prepareApp();
  }, []);

  const goTo = (target: Page, assessmentTitleParam?: "PSS-10" | "DASS-21") => {
    setMenuVisible(false);
    if (assessmentTitleParam) {
      setActiveAssessmentTitle(assessmentTitleParam);
    }
    setHistory((h) => [...h, page]);
    setPage(target);
  };

  const goBack = () => {
    setMenuVisible(false);
    setHistory((h) => {
      if (h.length === 0) {
        setPage("dashboard");
        return h;
      }
      const previous = h[h.length - 1];
      setPage(previous);
      return h.slice(0, -1);
    });
  };

  const initializeAnonymousSession = async () => {
    try {
      let deviceId = await AsyncStorage.getItem("STABLE_DEVICE_UUID");

      if (!deviceId) {
        deviceId = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0;
          const v = c === "x" ? r : (r & 0x3) | 0x8;
          return v.toString(16);
        });
        await AsyncStorage.setItem("STABLE_DEVICE_UUID", deviceId);
      }

      await registerAnonymous(deviceId);
      const user = await fetchMe();
      
      setUserProfile({
        name: user.full_name,
        isAnonymous: user.is_anonymous_mode,
        role: user.role,
        id: user.id,
        counsellorApprovalStatus: user.counsellor_approval_status,
        stats: DEFAULT_STATS,
      });

      setHistory([]);
      setPage(homePageForRole(user.role));

    } catch (err) {
      console.error("Failed to restore anonymous startup session:", err);
      Alert.alert(
        "Anonymous Sign-In Failed",
        "Could not synchronize an anonymous profile session. Please try again."
      );
    }
  };

  const handleAuthenticatedUser = (user: ApiUser) => {
    setUserProfile({
      name: user.full_name,
      isAnonymous: user.is_anonymous_mode,
      role: user.role,
      id: user.id,
      counsellorApprovalStatus: user.counsellor_approval_status,
      stats: DEFAULT_STATS,
    });
    setHistory([]);
    setPage(homePageForRole(user.role));
  };

  const handleLogout = () => {
    setMenuVisible(false);
    logoutLocal().catch(() => {});
    setUserProfile({ name: "Friend", isAnonymous: false, role: "UEAB Student", stats: DEFAULT_STATS });
    setHistory([]);
    setPage("welcome");
  };

  const incrementStat = (key: keyof typeof DEFAULT_STATS) => {
    setUserProfile((prev) => ({
      ...prev,
      stats: { ...(prev.stats || DEFAULT_STATS), [key]: (prev.stats || DEFAULT_STATS)[key] + 1 },
    }));
  };

  const handleToggleAnonymous = (value: boolean) => {
    setUserProfile((prev) => ({ ...prev, isAnonymous: value }));
  };

  const handleDeleteData = async () => {
    try {
      await Promise.all(["moodHistory", "savedAppointments"].map((key) => AsyncStorage.removeItem(key)));
    } catch (e) {
      console.warn("Failed to clear local data", e);
    }
    setUserProfile((prev) => ({ ...prev, stats: { assessments: 0, breathingSessions: 0, musicSessions: 0 } }));
  };

  if (checkingSession) {
    return null;
  }

  if (page === "landing") {
    const SafeLandingScreen = LandingScreen as any;
    return <SafeLandingScreen onStart={() => setPage("welcome")} />;
  }

  let screenContent: React.ReactNode = null;

  if (page === "dashboard") {
    screenContent = (
      <DashboardScreen userName={userProfile.name} onLogout={handleLogout} onNavigate={goTo} onOpenMenu={() => setMenuVisible(true)} />
    );
  }

  if (page === "profile") {
    screenContent = (
      <ProfileScreen user={userProfile} onOpenMenu={() => setMenuVisible(true)} onNavigate={goTo} onLogout={handleLogout} onBack={goBack} />
    );
  }

  if (page === "settings") {
    const SafeSettingsScreen = SettingsScreen as any;
    screenContent = <SafeSettingsScreen onNavigate={goTo} onBack={goBack} onOpenMenu={() => setMenuVisible(true)} />;
  }

  if (page === "privacy") {
    const SafePrivacyScreen = PrivacyScreen as any;
    screenContent = (
      <SafePrivacyScreen
        isAnonymous={userProfile.isAnonymous}
        onToggleAnonymous={handleToggleAnonymous}
        onNavigate={goTo}
        onBack={goBack}
        onDeleteData={handleDeleteData}
        onOpenMenu={() => setMenuVisible(true)}
      />
    );
  }

  if (page === "changePassword") {
    const SafeChangePasswordScreen = ChangePasswordScreen as any;
    screenContent = <SafeChangePasswordScreen onBack={goBack} onOpenMenu={() => setMenuVisible(true)} />;
  }

  if (page === "help") {
    screenContent = <HelpScreen user={userProfile} onOpenMenu={() => setMenuVisible(true)} onNavigate={goTo} onBack={goBack} />;
  }

  if (page === "notifications") {
    screenContent = <NotificationsScreen user={userProfile} onOpenMenu={() => setMenuVisible(true)} onNavigate={goTo} onBack={goBack} />;
  }

  if (page === "wellnessTools") {
    screenContent = <WellnessToolsScreen user={userProfile} onOpenMenu={() => setMenuVisible(true)} onNavigate={goTo} onBack={goBack} />;
  }

  if (page === "startAssessment") {
    screenContent = (
      <StartAssessmentScreen
        user={userProfile}
        assessmentTitle={activeAssessmentTitle}
        onOpenMenu={() => setMenuVisible(true)}
        onNavigate={goTo}
        onBack={goBack}
        onAssessmentComplete={() => incrementStat("assessments")}
      />
    );
  }

  if (page === "counsellorList") {
    screenContent = (
      <CounsellorListScreen
        user={userProfile}
        onOpenMenu={() => setMenuVisible(true)}
        onNavigate={goTo}
        onBack={goBack}
        onSelectCounsellor={(counsellor: ApiCounsellor) => {
          setSelectedCounsellor(counsellor);
          goTo("counsellorChat");
        }}
      />
    );
  }

  if (page === "counsellorChat") {
    screenContent = (
      <CounsellorChatScreen
        user={userProfile}
        counsellor={selectedCounsellor}
        onOpenMenu={() => setMenuVisible(true)}
        onNavigate={goTo}
        onBack={goBack}
      />
    );
  }

  if (page === "bookAppointment") {
    const SafeBookAppointmentScreen = BookAppointmentScreen as any;
    screenContent = (
      <SafeBookAppointmentScreen 
        user={userProfile} 
        onOpenMenu={() => setMenuVisible(true)} 
        onNavigate={goTo} 
        onBack={goBack} 
      />
    );
  }

  if (page === "breathingExercise") {
    screenContent = (
      <BreathingExerciseScreen
        user={userProfile}
        onOpenMenu={() => setMenuVisible(true)}
        onNavigate={goTo}
        onBack={goBack}
        onSessionComplete={() => incrementStat("breathingSessions")}
      />
    );
  }

  if (page === "relaxationSession") {
    screenContent = (
      <RelaxationSessionScreen
        user={userProfile}
        onOpenMenu={() => setMenuVisible(true)}
        onNavigate={goTo}
        onBack={goBack}
        onSessionComplete={() => incrementStat("breathingSessions")}
      />
    );
  }

  if (page === "calmingMusic") {
    screenContent = (
      <CalmingMusicScreen
        user={userProfile}
        onOpenMenu={() => setMenuVisible(true)}
        onNavigate={goTo}
        onBack={goBack}
        onSessionComplete={() => incrementStat("musicSessions")}
      />
    );
  }

  if (page === "wellnessResources") {
    screenContent = (
      <WellnessResourcesScreen user={userProfile} onOpenMenu={() => setMenuVisible(true)} onNavigate={goTo} onBack={goBack} />
    );
  }

  if (page === "aboutApp") {
    const SafeAboutAppScreen = AboutAppScreen as any;
    screenContent = (
      <SafeAboutAppScreen 
        onNavigate={goTo} 
        onBack={goBack} 
        onOpenMenu={() => setMenuVisible(true)} 
      />
    );
  }

  if (page === "counsellorDashboard") {
    screenContent = <CounsellorDashboardScreen user={userProfile} onOpenMenu={() => setMenuVisible(true)} onNavigate={goTo} />;
  }

  if (page === "counsellorStudentList") {
    screenContent = (
      <CounsellorStudentListScreen
        user={userProfile}
        onOpenMenu={() => setMenuVisible(true)}
        onNavigate={goTo}
        onBack={goBack}
        onSelectStudent={(student) => {
          setSelectedStudent(student);
          goTo("counsellorStudentInsights");
        }}
      />
    );
  }

  if (page === "counsellorStudentInsights") {
    screenContent = (
      <CounsellorStudentInsightsScreen
        user={userProfile}
        studentId={selectedStudent?.id ?? null}
        onOpenMenu={() => setMenuVisible(true)}
        onNavigate={goTo}
        onBack={goBack}
      />
    );
  }

  if (page === "counsellorCampusInsights") {
    screenContent = <CounsellorCampusInsightsScreen user={userProfile} onOpenMenu={() => setMenuVisible(true)} onNavigate={goTo} onBack={goBack} />;
  }

  if (page === "counsellorAppointments") {
    screenContent = <CounsellorAppointmentsScreen user={userProfile} onOpenMenu={() => setMenuVisible(true)} onNavigate={goTo} onBack={goBack} />;
  }

  if (page === "adminDashboard") {
    screenContent = <AdminDashboardScreen user={userProfile} onOpenMenu={() => setMenuVisible(true)} onNavigate={goTo} />;
  }

  if (page === "adminPendingCounsellors") {
    screenContent = <AdminPendingCounsellorsScreen user={userProfile} onOpenMenu={() => setMenuVisible(true)} onNavigate={goTo} onBack={goBack} />;
  }

  if (screenContent) {
    const isStaff = userProfile.role === "counsellor" || userProfile.role === "admin";
    return (
      <>
        {screenContent}
        {isStaff ? (
          <StaffSideMenu visible={menuVisible} user={userProfile} onClose={() => setMenuVisible(false)} onNavigate={goTo} onLogout={handleLogout} />
        ) : (
          <>
            <SideMenu visible={menuVisible} user={userProfile} onClose={() => setMenuVisible(false)} onNavigate={goTo} onLogout={handleLogout} />
            <FloatingActionMenu
              onBack={goBack}
              onMoodCheck={() => goTo("dashboard")}
              onTalkToCounsellor={() => goTo("counsellorList")}
              onWellnessTools={() => goTo("wellnessTools")}
            />
          </>
        )}
      </>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.flexContainer}>
        <View style={styles.headerBar}>
          {page !== "welcome" && <AnimatedBackButton onPress={() => setPage("welcome")} />}
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {page === "welcome" && (
            <WelcomeScreen
              onNavigate={(target) => {
                if (target === "anonymous") {
                  initializeAnonymousSession();
                } else {
                  setPage(target);
                }
              }}
            />
          )}

          {(page === "login" || page === "register") && (
            <AuthScreens
              type={page}
              onAuthSuccess={handleAuthenticatedUser}
              onNavigate={(target) => setPage(target as Page)}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#ECECEC",
  },
  flexContainer: {
    flex: 1,
  },
  headerBar: {
    width: "100%",
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start", // Fixed typo here
    height: 56, 
    zIndex: 10, 
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingBottom: 40,
  },
});