import React from 'react';
import { View, Text, Pressable, StyleSheet } from "react-native";

export interface LandingScreenProps {
  onStart: () => void;
}

export const LandingScreen: React.FC<LandingScreenProps> = ({ onStart }) => {
  return (
    <View style={styles.container}>
      <View style={styles.logoCircle}>
        <Text style={styles.heart}>💙</Text>
      </View>

      <Text style={styles.title}>Serene</Text>

      <Text style={styles.heading}>
        Your Student Wellness{"\n"}
        Companion
      </Text>

      <Text style={styles.subtitle}>
        A safe space for your mental well-being
      </Text>

      <Pressable style={styles.button} onPress={onStart}>
        <Text style={styles.buttonText}>Get Started</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: "#ECECEC", 
    justifyContent: "center", 
    alignItems: "center", 
    paddingHorizontal: 30 
  },
  logoCircle: { 
    width: 120, 
    height: 120, 
    borderRadius: 60, 
    backgroundColor: "#67B5EB", 
    justifyContent: "center", 
    alignItems: "center", 
    marginBottom: 25 
  },
  heart: { fontSize: 50 },
  title: { fontSize: 24, fontWeight: "bold", color: "#17496E" },
  heading: { marginTop: 10, fontSize: 20, fontWeight: "bold", color: "#17496E", textAlign: "center" },
  subtitle: { marginTop: 45, fontSize: 18, color: "#5B6B7A", textAlign: "center" },
  button: { marginTop: 55, width: "100%", backgroundColor: "#67B5EB", paddingVertical: 18, borderRadius: 15 },
  buttonText: { color: "white", textAlign: "center", fontSize: 18, fontWeight: "600" },
});

export default LandingScreen;