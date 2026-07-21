import React from "react";
import { View, Text, TouchableOpacity, Modal, Pressable, StyleSheet } from "react-native";
import { Page, UserProfile } from "./types";

interface StaffSideMenuProps {
  visible: boolean;
  user: UserProfile;
  onClose: () => void;
  onNavigate: (page: Page) => void;
  onLogout: () => void;
}

const COUNSELLOR_ITEMS: { label: string; emoji: string; page: Page }[] = [
  { label: "Dashboard", emoji: "🏠", page: "counsellorDashboard" },
  { label: "My Students", emoji: "🧑‍🎓", page: "counsellorStudentList" },
  { label: "Campus Insights", emoji: "📊", page: "counsellorCampusInsights" },
  { label: "My Appointments", emoji: "📅", page: "counsellorAppointments" },
];

const ADMIN_ITEMS: { label: string; emoji: string; page: Page }[] = [
  { label: "Dashboard", emoji: "🏠", page: "adminDashboard" },
  { label: "Pending Counsellors", emoji: "✅", page: "adminPendingCounsellors" },
];

export default function StaffSideMenu({ visible, user, onClose, onNavigate, onLogout }: StaffSideMenuProps) {
  const items = user.role === "admin" ? ADMIN_ITEMS : COUNSELLOR_ITEMS;
  const roleLabel = user.role === "admin" ? "Administrator" : "Counsellor";

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlayRow}>
        <View style={styles.drawer}>
          <View style={styles.profileHeader}>
            <View style={styles.profileRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View>
                <Text style={styles.userName}>{user.name}</Text>
                <Text style={styles.userRole}>{roleLabel}</Text>
              </View>
            </View>
          </View>

          <View style={styles.menuList}>
            {items.map((item) => (
              <TouchableOpacity
                key={item.page}
                onPress={() => {
                  onClose();
                  onNavigate(item.page);
                }}
                activeOpacity={0.7}
                style={styles.menuRow}
              >
                <Text style={styles.menuEmoji}>{item.emoji}</Text>
                <Text style={styles.menuLabel}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ flex: 1 }} />

          <View style={styles.logoutWrap}>
            <TouchableOpacity
              onPress={() => {
                onClose();
                onLogout();
              }}
              activeOpacity={0.7}
              style={styles.menuRow}
            >
              <Text style={styles.menuEmoji}>🚪</Text>
              <Text style={styles.logoutLabel}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Pressable style={styles.backdrop} onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayRow: { flex: 1, flexDirection: "row" },
  drawer: { width: "82%", maxWidth: 320, backgroundColor: "#ffffff", height: "100%" },
  profileHeader: { backgroundColor: "#e8f4fd", paddingHorizontal: 24, paddingTop: 56, paddingBottom: 24 },
  profileRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#1b4965", alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#ffffff", fontWeight: "600", fontSize: 20 },
  userName: { color: "#1b4965", fontWeight: "600", fontSize: 18 },
  userRole: { color: "#4a5a6a", fontSize: 14 },
  menuList: { paddingHorizontal: 20, paddingTop: 16 },
  menuRow: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 16 },
  menuEmoji: { fontSize: 20, width: 24, textAlign: "center" },
  menuLabel: { color: "#1b4965", fontWeight: "500", fontSize: 16 },
  logoutWrap: { paddingHorizontal: 20, paddingBottom: 40, borderTopWidth: 1, borderTopColor: "#f3f4f6", paddingTop: 16 },
  logoutLabel: { color: "#ef4444", fontWeight: "600", fontSize: 16 },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
});