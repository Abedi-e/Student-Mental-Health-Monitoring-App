import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { UserX, LogIn } from "lucide-react-native"; 

interface WelcomeScreenProps {
  onNavigate: (page: "anonymous" | "login" | "register") => void;
}

export default function WelcomeScreen({ onNavigate }: WelcomeScreenProps): React.JSX.Element {
  return (
    <View style={styles.container}>
      {/* Centered Circular Logo Frame matching Landing Screen */}
      <View style={styles.logoCircle}>
        <Text style={styles.heart}>💙</Text>
      </View>

      <Text style={styles.title}>Welcome to Serene</Text>
      <Text style={styles.subtitle}>Choose how you would like to continue your mindfulness journey</Text>

      <View style={styles.buttonGroup}>
        <TouchableOpacity 
          onPress={() => onNavigate("anonymous")} 
          style={styles.button} 
          activeOpacity={0.85}
        >
          <UserX size={20} color="white" style={styles.icon} />
          <Text style={styles.buttonText}>Continue Anonymously</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={() => onNavigate("login")} 
          style={styles.secondaryButton} 
          activeOpacity={0.7}
        >
          <LogIn size={20} color="#17496E" style={styles.icon} />
          <Text style={styles.secondaryButtonText}>Login to Account</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Don't have an account?</Text>
        <TouchableOpacity onPress={() => onNavigate("register")} activeOpacity={0.7}>
          <Text style={styles.linkText}>Register Here</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },
  logoCircle: { 
    width: 120, 
    height: 120, 
    borderRadius: 60, 
    backgroundColor: "#67B5EB", 
    justifyContent: "center", 
    alignItems: "center", 
    marginBottom: 25,
    marginTop: 10
  },
  heart: { fontSize: 50 },
  title: { 
    fontSize: 24, 
    fontWeight: "bold", 
    color: "#17496E",
    textAlign: "center"
  },
  subtitle: { 
    marginTop: 15, 
    fontSize: 18, 
    color: "#5B6B7A", 
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 35
  },
  buttonGroup: {
    width: "100%",
  },
  button: {
    width: "100%",
    backgroundColor: "#67B5EB",
    paddingVertical: 18,
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  buttonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
  },
  secondaryButton: {
    width: "100%",
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: "#17496E",
    paddingVertical: 16,
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  secondaryButtonText: {
    color: "#17496E",
    fontSize: 18,
    fontWeight: "600",
  },
  icon: {
    marginRight: 10,
  },
  footer: {
    alignItems: "center",
    marginTop: 20,
  },
  footerText: {
    fontSize: 16,
    color: "#5B6B7A",
  },
  linkText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#17496E",
    marginTop: 6,
  },
});