import React from "react";
import { View, Text, StyleSheet } from "react-native";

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
    <View style={styles.container}>
      <View style={[styles.barsRow, { height }]}>
        {data.map((d, i) => {
          const barHeight = Math.max(2, (d.value / maxValue) * (height - 28));
          return (
            <View key={i} style={styles.barColumn}>
              <Text style={styles.valueLabel}>{valueFormatter ? valueFormatter(d.value) : d.value}</Text>
              <View style={[styles.bar, { height: barHeight, backgroundColor: d.color || DEFAULT_COLOR }]} />
              <Text style={styles.barLabel} numberOfLines={2}>
                {d.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: 8 },
  barsRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-around", gap: 8 },
  barColumn: { alignItems: "center", flex: 1 },
  valueLabel: { color: "#1b4965", fontSize: 11, fontWeight: "600", marginBottom: 4 },
  bar: { width: "70%", borderRadius: 4, minHeight: 2 },
  barLabel: { color: "#4a5a6a", fontSize: 10, marginTop: 6, textAlign: "center" },
});