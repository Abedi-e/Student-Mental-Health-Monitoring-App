import React from "react";
import { View, Text, StyleSheet } from "react-native";

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
}

export default function StatCard({ label, value, sublabel }: StatCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
      {!!sublabel && <Text style={styles.sublabel}>{sublabel}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: "center",
    flex: 1,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  value: { color: "#1b4965", fontWeight: "700", fontSize: 24 },
  label: { color: "#4a5a6a", fontSize: 12, marginTop: 4, textAlign: "center" },
  sublabel: { color: "#8a96a3", fontSize: 10, marginTop: 2 },
});