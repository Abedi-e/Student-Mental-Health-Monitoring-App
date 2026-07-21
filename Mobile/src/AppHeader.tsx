import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Menu as MenuIcon } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const Menu = MenuIcon as any;

interface AppHeaderProps {
  userName: string;
  onMenuPress: () => void;
  onAvatarPress: () => void;
}

export default function AppHeader({ userName, onMenuPress, onAvatarPress }: AppHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    // We dynamically apply the hardware notch padding right here 
    <View style={[styles.row, { paddingTop: Math.max(insets.top, 12) }]}>
      <TouchableOpacity onPress={onMenuPress} activeOpacity={0.7} style={styles.iconButton}>
        <Menu size={24} color="#1b4965" />
      </TouchableOpacity>
      
      <View style={styles.greetingBox}>
        <Text style={styles.greetingText}>Hi, {userName}</Text>
      </View>
      
      <TouchableOpacity onPress={onAvatarPress} activeOpacity={0.8} style={styles.avatar}>
        <Text style={styles.avatarText}>
          {userName ? userName.charAt(0).toUpperCase() : "U"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: "transparent", // Ensures touches register cleanly 
    zIndex: 99,                     // Guarantees it floats over background content
  },
  iconButton: {
    padding: 8, // Increased touch target zone for better UX
  },
  greetingBox: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.7)",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "rgba(93,173,226,0.15)",
  },
  greetingText: {
    color: "#1b4965",
    fontWeight: "500",
    fontSize: 16,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#5dade2",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2, // Added for native Android physical shadow layer
  },
  avatarText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 16,
  },
});