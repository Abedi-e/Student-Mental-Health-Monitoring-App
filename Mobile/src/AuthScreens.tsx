import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { registerUser, loginUser, registerAnonymous, fetchMe, ApiUser } from "./api";
import PasswordStrengthChecklist, { isPasswordStrong } from "./PasswordStrengthChecklist";
import * as Crypto from "expo-crypto";

// A pure JS fallback UUID generator to avoid dependency issues
const generateSimpleUUID = (): string => {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

// Creating a unified type string literal that perfectly matches your App router architecture
type PageTarget = "landing" | "welcome" | "login" | "register" | "dashboard";

type RegisterRole = "student" | "counsellor";

interface AuthScreensProps {
  type: "login" | "register";
  onNavigate: (page: PageTarget) => void;
  // Fires with the authoritative user profile straight from the backend
  // after a successful login or register+login. App.tsx uses this to set
  // the real, server-confirmed name/role -- not just what was typed in.
  onAuthSuccess?: (user: ApiUser) => void;
}

export default function AuthScreens({ type, onNavigate, onAuthSuccess }: AuthScreensProps): React.JSX.Element {
  const isLogin = type === "login";
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [anonLoading, setAnonLoading] = useState(false); // New state variable tracking anonymous authentication steps
  const [role, setRole] = useState<RegisterRole>("student");
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "", specialization: "" });

  const updateForm = (key: keyof typeof form, val: string) =>
    setForm((p) => ({ ...p, [key]: val }));

  const handleAnonymousLogin = async () => {
    setAnonLoading(true);
    try {
      // 1. Look up if an installation tracking device key is already stored locally
      let deviceId = await AsyncStorage.getItem("STABLE_DEVICE_UUID");

      if (!deviceId) {
        // 2. Generate a permanent identity signature for this clean app install
        deviceId = Crypto.randomUUID();
        await AsyncStorage.setItem("STABLE_DEVICE_UUID", deviceId);
      }

      // 3. Request JWT tokens from Django backend using this device ID signature
      await registerAnonymous(deviceId);

      // 4. Resolve the authenticated user context object profile configuration details
      const user = await fetchMe();

      if (onAuthSuccess) {
        onAuthSuccess(user);
      } else {
        onNavigate("dashboard");
      }
    } catch (err: any) {
      Alert.alert(
        "Anonymous Sign-In Failed",
        err?.message || "Could not synchronize an anonymous profile session. Please try again."
      );
    } finally {
      setAnonLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.email.trim() || !form.password) {
      Alert.alert("Missing info", isLogin ? "Please enter your email/username and password." : "Please enter your email and password.");
      return;
    }
    if (!isLogin) {
      if (!form.name.trim()) {
        Alert.alert("Missing info", "Please enter your full name.");
        return;
      }
      if (!isPasswordStrong(form.password)) {
        Alert.alert("Password too weak", "Please meet all the password requirements shown below before continuing.");
        return;
      }
      if (form.password !== form.confirmPassword) {
        Alert.alert("Passwords don't match", "Please re-enter your password to confirm it.");
        return;
      }
    }

    setSubmitting(true);
    try {
      if (!isLogin) {
        await registerUser({
          email: form.email.trim(),
          password: form.password,
          full_name: form.name.trim(),
          role,
          specialization: role === "counsellor" ? form.specialization.trim() : undefined,
        });
      }
      await loginUser(form.email.trim(), form.password);
      const user = await fetchMe();

      if (onAuthSuccess) {
        onAuthSuccess(user);
      } else {
        onNavigate("dashboard");
      }
    } catch (err: any) {
      Alert.alert(
        isLogin ? "Incorrect login" : "Registration failed",
        err?.message || (isLogin ? "Incorrect email/username or password. Please try again." : "Please try again.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Centered Circular Logo Frame matching Landing Screen */}
      <View style={styles.logoCircle}>
        <Text style={styles.logoEmoji}>{isLogin ? "🔐" : "✨"}</Text>
      </View>

      <Text style={styles.title}>{isLogin ? "Welcome Back" : "Create Account"}</Text>
      <Text style={styles.subtitle}>
        {isLogin ? "Sign in to continue your journey" : "Begin your mindfulness journey today"}
      </Text>

      <View style={styles.formContainer}>
        {!isLogin && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>I am a...</Text>
            <View style={styles.roleRow}>
              <TouchableOpacity
                onPress={() => setRole("student")}
                activeOpacity={0.8}
                style={[styles.roleOption, role === "student" && styles.roleOptionSelected]}
              >
                <Text style={[styles.roleOptionText, role === "student" && styles.roleOptionTextSelected]}>🎓 Student</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setRole("counsellor")}
                activeOpacity={0.8}
                style={[styles.roleOption, role === "counsellor" && styles.roleOptionSelected]}
              >
                <Text style={[styles.roleOptionText, role === "counsellor" && styles.roleOptionTextSelected]}>🩺 Counsellor</Text>
              </TouchableOpacity>
            </View>
            {role === "counsellor" && (
              <Text style={styles.roleNote}>
                Counsellor accounts require admin approval before you can see student data. You can still log in
                right away, but your dashboard will show "pending" until then.
              </Text>
            )}
          </View>
        )}

        {!isLogin && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              value={form.name}
              onChangeText={(v) => updateForm("name", v)}
              placeholder="Jane Doe"
              placeholderTextColor="rgba(91, 107, 122, 0.4)"
              style={styles.input}
            />
          </View>
        )}

        {!isLogin && role === "counsellor" && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Specialization (optional)</Text>
            <TextInput
              value={form.specialization}
              onChangeText={(v) => updateForm("specialization", v)}
              placeholder="e.g. Anxiety & Stress"
              placeholderTextColor="rgba(91, 107, 122, 0.4)"
              style={styles.input}
            />
          </View>
        )}

        <View style={styles.inputGroup}>
          <Text style={styles.label}>{isLogin ? "Email or Username" : "Email Address"}</Text>
          <TextInput
            value={form.email}
            onChangeText={(v) => updateForm("email", v)}
            placeholder={isLogin ? "you@example.com or username" : "you@example.com"}
            placeholderTextColor="rgba(91, 107, 122, 0.4)"
            keyboardType={isLogin ? "default" : "email-address"}
            autoCapitalize="none"
            style={styles.input}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Password</Text>
          <View style={styles.passwordWrapper}>
            <TextInput
              value={form.password}
              onChangeText={(v) => updateForm("password", v)}
              placeholder={isLogin ? "••••••••" : "Create a password"}
              placeholderTextColor="rgba(91, 107, 122, 0.4)"
              secureTextEntry={!showPass}
              autoCapitalize="none"
              style={[styles.input, styles.passwordField]}
            />
            <TouchableOpacity onPress={() => setShowPass(!showPass)} style={styles.eyeIcon} activeOpacity={0.7}>
              <Text style={styles.eyeEmoji}>{showPass ? "🙈" : "👁️"}</Text>
            </TouchableOpacity>
          </View>
          {!isLogin && <PasswordStrengthChecklist password={form.password} />}
        </View>

        {!isLogin && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirm Password</Text>
            <View style={styles.passwordWrapper}>
              <TextInput
                value={form.confirmPassword}
                onChangeText={(v) => updateForm("confirmPassword", v)}
                placeholder="Re-enter your password"
                placeholderTextColor="rgba(91, 107, 122, 0.4)"
                secureTextEntry={!showConfirmPass}
                autoCapitalize="none"
                style={[styles.input, styles.passwordField]}
              />
              <TouchableOpacity onPress={() => setShowConfirmPass(!showConfirmPass)} style={styles.eyeIcon} activeOpacity={0.7}>
                <Text style={styles.eyeEmoji}>{showConfirmPass ? "🙈" : "👁️"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      <TouchableOpacity
        style={[styles.button, (submitting || anonLoading) && styles.buttonDisabled]}
        activeOpacity={0.7}
        onPress={handleSubmit}
        disabled={submitting || anonLoading}
      >
        {submitting ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.buttonText}>{isLogin ? "Sign In" : "Create Account"}</Text>
        )}
      </TouchableOpacity>

      {/* Persistent Idempotent Anonymous Quick Login Button Integration */}
      {isLogin && (
        <TouchableOpacity
          style={[styles.anonButton, (submitting || anonLoading) && styles.buttonDisabled]}
          activeOpacity={0.7}
          onPress={handleAnonymousLogin}
          disabled={submitting || anonLoading}
        >
          {anonLoading ? (
            <ActivityIndicator color="#67B5EB" />
          ) : (
            <Text style={styles.anonButtonText}>Continue Anonymously</Text>
          )}
        </TouchableOpacity>
      )}

      <View style={styles.footer}>
        <Text style={styles.footerText}>{isLogin ? "Don't have an account? " : "Already have an account? "}</Text>
        <TouchableOpacity onPress={() => onNavigate(isLogin ? "register" : "login")} activeOpacity={0.7}>
          <Text style={styles.linkText}>{isLogin ? "Register" : "Login"}</Text>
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
    marginTop: 10,
  },
  logoEmoji: { fontSize: 50 },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#17496E",
    textAlign: "center",
  },
  subtitle: {
    marginTop: 10,
    fontSize: 18,
    color: "#5B6B7A",
    textAlign: "center",
    marginBottom: 30,
  },
  formContainer: {
    width: "100%",
    marginBottom: 10,
  },
  inputGroup: {
    width: "100%",
    marginBottom: 20,
  },
  label: {
    fontSize: 15,
    fontWeight: "600",
    color: "#17496E",
    marginBottom: 8,
    textAlign: "left",
    alignSelf: "flex-start",
  },
  roleRow: {
    flexDirection: "row",
    width: "100%",
    gap: 12,
  },
  roleOption: {
    flex: 1,
    backgroundColor: "white",
    borderRadius: 15,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "rgba(23, 73, 110, 0.1)",
  },
  roleOptionSelected: {
    backgroundColor: "#67B5EB",
    borderColor: "#67B5EB",
  },
  roleOptionText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#17496E",
  },
  roleOptionTextSelected: {
    color: "#ffffff",
  },
  roleNote: {
    fontSize: 12,
    color: "#5B6B7A",
    marginTop: 10,
    lineHeight: 17,
  },
  input: {
    width: "100%",
    backgroundColor: "white",
    borderRadius: 15,
    paddingHorizontal: 16,
    paddingVertical: 15,
    fontSize: 16,
    color: "#17496E",
    borderWidth: 1,
    borderColor: "rgba(23, 73, 110, 0.1)",
  },
  passwordWrapper: {
    width: "100%",
    position: "relative",
    justifyContent: "center",
  },
  passwordField: {
    paddingRight: 50,
  },
  eyeIcon: {
    position: "absolute",
    right: 16,
    justifyContent: "center",
  },
  eyeEmoji: {
    fontSize: 20,
  },
  button: {
    width: "100%",
    backgroundColor: "#67B5EB",
    paddingVertical: 18,
    borderRadius: 15,
    marginTop: 10,
    marginBottom: 10,
  },
  anonButton: {
    width: "100%",
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: "#67B5EB",
    paddingVertical: 18,
    borderRadius: 15,
    marginTop: 5,
    marginBottom: 10,
  },
  anonButtonText: {
    color: "#67B5EB",
    textAlign: "center",
    fontSize: 18,
    fontWeight: "600",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "white",
    textAlign: "center",
    fontSize: 18,
    fontWeight: "600",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 20,
  },
  footerText: {
    fontSize: 15,
    color: "#5B6B7A",
  },
  linkText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#17496E",
  },
});