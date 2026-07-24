import React from "react";
import { View, Text, TouchableOpacity, Modal, Pressable, Switch, StyleSheet } from "react-native";
import { Page, UserProfile } from "./types";
import { useTheme } from "./context/ThemeContext";

interface SideMenuProps {
  visible: boolean;
  user: UserProfile;
  onClose: () => void;
  onNavigate: (page: Page) => void;
  onLogout: () => void;
}

const MENU_ITEMS: { label: string; emoji: string; page: Page }[] = [
  { label: "Profile", emoji: "🧑‍🦰", page: "profile" },
  { label: "Settings", emoji: "⚙️", page: "settings" },
  { label: "Privacy", emoji: "🔒", page: "privacy" },
  { label: "Help & Support", emoji: "❓", page: "help" },
];

export default function SideMenu({ visible, user, onClose, onNavigate, onLogout }: SideMenuProps) {
  const { colorScheme, toggleTheme } = useTheme();
  const isDark = colorScheme === "dark";

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlayRow}>
        <View style={[styles.drawer, isDark && styles.darkDrawer]}>
          
          {/* Header / Profile Section */}
          <View style={[styles.profileHeader, isDark && styles.darkProfileHeader]}>
            <View style={styles.profileRow}>
              <View style={[styles.avatar, isDark && styles.darkAvatar]}>
                <Text style={styles.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View>
                <Text style={[styles.userName, isDark && styles.darkUserName]}>{user.name}</Text>
                <Text style={[styles.userRole, isDark && styles.darkUserRole]}>
                  {user.role || (user.isAnonymous ? "Guest" : "Student")}
                </Text>
              </View>
            </View>
          </View>

          {/* Navigation Items */}
          <View style={styles.menuList}>
            {MENU_ITEMS.map((item) => (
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
                <Text style={[styles.menuLabel, isDark && styles.darkText]}>{item.label}</Text>
              </TouchableOpacity>
            ))}

            {/* --- DARK MODE TOGGLE ROW --- */}
            <View style={styles.menuRow}>
              <Text style={styles.menuEmoji}>{isDark ? "🌙" : "☀️"}</Text>
              <Text style={[styles.menuLabel, isDark && styles.darkText, { flex: 1 }]}>
                {isDark ? "Dark Mode" : "Light Mode"}
              </Text>
              <Switch
                value={isDark}
                onValueChange={toggleTheme}
                trackColor={{ false: "#d1d5db", true: "#10b981" }}
                thumbColor={isDark ? "#34d399" : "#ffffff"}
              />
            </View>
          </View>

          <View style={{ flex: 1 }} />

          {/* Logout Section */}
          <View style={[styles.logoutWrap, isDark && styles.darkLogoutWrap]}>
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

        {/* Backdrop overlay to dismiss menu when clicked outside */}
        <Pressable style={styles.backdrop} onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayRow: { flex: 1, flexDirection: "row" },
  drawer: { width: "82%", maxWidth: 320, backgroundColor: "#ffffff", height: "100%" },
  darkDrawer: { backgroundColor: "#0f172a" }, // Slate-900

  profileHeader: { backgroundColor: "#e8f4fd", paddingHorizontal: 24, paddingTop: 56, paddingBottom: 24 },
  darkProfileHeader: { backgroundColor: "#1e293b" }, // Slate-800

  profileRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#5dade2", alignItems: "center", justifyContent: "center" },
  darkAvatar: { backgroundColor: "#0d9488" },

  avatarText: { color: "#ffffff", fontWeight: "600", fontSize: 20 },
  userName: { color: "#1b4965", fontWeight: "600", fontSize: 18 },
  darkUserName: { color: "#f8fafc" },

  userRole: { color: "#4a5a6a", fontSize: 14 },
  darkUserRole: { color: "#94a3b8" },

  menuList: { paddingHorizontal: 20, paddingTop: 16 },
  menuRow: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 14 },
  menuEmoji: { fontSize: 20, width: 24, textAlign: "center" },
  menuLabel: { color: "#1b4965", fontWeight: "500", fontSize: 16 },
  darkText: { color: "#f1f5f9" },

  logoutWrap: { paddingHorizontal: 20, paddingBottom: 40, borderTopWidth: 1, borderTopColor: "#f3f4f6", paddingTop: 16 },
  darkLogoutWrap: { borderTopColor: "#334155" },

  logoutLabel: { color: "#ef4444", fontWeight: "600", fontSize: 16 },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
});