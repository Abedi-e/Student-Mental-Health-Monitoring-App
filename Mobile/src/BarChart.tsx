import React from "react";
import { View, Text } from "react-native";

interface BarChartProps {
  data: { label: string; value: number; color?: string }[];
  height?: number;
  yMax?: number;
  valueFormatter?: (v: number) => string;
}

const DEFAULT_COLOR = "#5dade2";

export default function BarChart({ data, height = 160, yMax, valueFormatter }: BarChartProps) {
  const maxValue = yMax ?? Math.max(1, ...data.map((d) => d.value));

  return (
    <View className="py-2 w-full">
      <View style={{ height }} className="flex-row items-end justify-around gap-2">
        {data.map((d, i) => {
          const barHeight = Math.max(2, (d.value / maxValue) * (height - 28));
          return (
            <View key={i} className="items-center flex-1">
              <Text className="text-[11px] font-semibold text-sky-950 dark:text-sky-200 mb-1">
                {valueFormatter ? valueFormatter(d.value) : d.value}
              </Text>
              <View
                style={{ height: barHeight, backgroundColor: d.color || DEFAULT_COLOR }}
                className="w-[70%] rounded min-h-[2px]"
              />
              <Text
                className="text-[10px] text-slate-600 dark:text-slate-400 mt-1.5 text-center"
                numberOfLines={2}
              >
                {d.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}