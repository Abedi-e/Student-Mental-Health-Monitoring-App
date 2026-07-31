import React from "react";
import { View, Text } from "react-native";

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
}

export default function StatCard({ label, value, sublabel }: StatCardProps) {
  return (
    <View className="flex-1 bg-white dark:bg-slate-800 rounded-2xl py-4 px-3 items-center border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
      <Text className="text-sky-950 dark:text-sky-100 font-bold text-2xl">
        {value}
      </Text>
      <Text className="text-slate-600 dark:text-slate-400 text-xs mt-1 text-center font-medium">
        {label}
      </Text>
      {!!sublabel && (
        <Text className="text-slate-400 dark:text-slate-500 text-[10px] mt-0.5">
          {sublabel}
        </Text>
      )}
    </View>
  );
}