import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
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
    <View 
      className="flex-row items-center gap-3 px-5 pb-1 bg-transparent z-50"
      style={{ paddingTop: Math.min(insets.top, 6) }}
    >
      <TouchableOpacity 
        onPress={onMenuPress} 
        activeOpacity={0.7} 
        className="p-2"
      >
        <Menu size={24} className="text-cyan-900 dark:text-cyan-100" />
      </TouchableOpacity>
      
      <View className="flex-1 bg-white/70 dark:bg-slate-800/80 rounded-xl px-4 py-2 border border-sky-300/20 dark:border-slate-700/50">
        <Text className="text-cyan-900 dark:text-cyan-100 font-medium text-base">
          Hi, {userName}
        </Text>
      </View>
      
      <TouchableOpacity 
        onPress={onAvatarPress} 
        activeOpacity={0.8} 
        className="w-10 h-10 rounded-full bg-sky-400 dark:bg-sky-600 items-center justify-center shadow-sm"
      >
        <Text className="text-white font-semibold text-base">
          {userName ? userName.charAt(0).toUpperCase() : "U"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}