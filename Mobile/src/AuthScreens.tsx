import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { registerUser, loginUser, registerAnonymous, fetchMe, ApiUser } from "./api";
import PasswordStrengthChecklist, { isPasswordStrong } from "./PasswordStrengthChecklist";
import * as Crypto from "expo-crypto";

// Pure JS fallback UUID generator
const generateSimpleUUID = (): string => {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

type PageTarget = "landing" | "welcome" | "login" | "register" | "dashboard";
type RegisterRole = "student" | "counsellor";

interface AuthScreensProps {
  type: "login" | "register";
  onNavigate: (page: PageTarget) => void;
  onAuthSuccess?: (user: ApiUser) => void;
  /** Optional callback to trigger reset password via your backend API */
  onRequestPasswordReset?: (email: string) => Promise<void>;
}

export default function AuthScreens({
  type,
  onNavigate,
  onAuthSuccess,
  onRequestPasswordReset,
}: AuthScreensProps): React.JSX.Element {
  const isLogin = type === "login";
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [anonLoading, setAnonLoading] = useState(false);
  const [role, setRole] = useState<RegisterRole>("student");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    specialization: "",
  });

  const updateForm = (key: keyof typeof form, val: string) =>
    setForm((p) => ({ ...p, [key]: val }));

  const handleAnonymousLogin = async () => {
    setAnonLoading(true);
    try {
      let deviceId = await AsyncStorage.getItem("STABLE_DEVICE_UUID");

      if (!deviceId) {
        deviceId = Crypto.randomUUID();
        await AsyncStorage.setItem("STABLE_DEVICE_UUID", deviceId);
      }

      await registerAnonymous(deviceId);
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

  const handleResetPassword = async () => {
    if (!form.email.trim()) {
      Alert.alert("Missing Email", "Please enter your email address to receive a reset link.");
      return;
    }

    setSubmitting(true);
    try {
      if (onRequestPasswordReset) {
        await onRequestPasswordReset(form.email.trim());
      } else {
        // Fallback simulated delay if function isn't provided
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      setResetSent(true);
    } catch (err: any) {
      Alert.alert(
        "Request Failed",
        err?.message || "Could not send password reset email. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.email.trim() || !form.password) {
      Alert.alert(
        "Missing info",
        isLogin
          ? "Please enter your email/username and password."
          : "Please enter your email and password."
      );
      return;
    }
    if (!isLogin) {
      if (!form.name.trim()) {
        Alert.alert("Missing info", "Please enter your full name.");
        return;
      }
      if (!isPasswordStrong(form.password)) {
        Alert.alert(
          "Password too weak",
          "Please meet all the password requirements shown below before continuing."
        );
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
        err?.message ||
          (isLogin
            ? "Incorrect email/username or password. Please try again."
            : "Please try again.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  // --- Render Forgot Password Screen View ---
  if (isForgotPassword) {
    return (
      <View className="w-full items-center justify-center px-7">
        <View className="w-30 h-30 rounded-full bg-sky-400 dark:bg-sky-500 items-center justify-center mb-6 mt-2.5">
          <Text className="text-5xl">{resetSent ? "📬" : "🔑"}</Text>
        </View>

        <Text className="text-2xl font-bold text-sky-950 dark:text-sky-100 text-center">
          {resetSent ? "Check Your Email" : "Reset Password"}
        </Text>
        <Text className="mt-2.5 text-lg text-slate-600 dark:text-slate-300 text-center mb-7">
          {resetSent
            ? `We have sent password reset instructions to ${form.email}`
            : "Enter your account email and we'll send you a link to reset your password"}
        </Text>

        {!resetSent ? (
          <>
            <View className="w-full mb-5">
              <Text className="text-base font-semibold text-sky-950 dark:text-sky-100 mb-2 self-start">
                Email Address
              </Text>
              <TextInput
                value={form.email}
                onChangeText={(v) => updateForm("email", v)}
                placeholder="you@example.com"
                placeholderTextColor="#94a3b8"
                keyboardType="email-address"
                autoCapitalize="none"
                className="w-full bg-white dark:bg-slate-800 rounded-2xl px-4 py-3.5 text-base text-sky-950 dark:text-slate-100 border border-sky-900/10 dark:border-slate-700"
              />
            </View>

            <TouchableOpacity
              className={`w-full bg-sky-400 dark:bg-sky-500 py-4 rounded-2xl my-2.5 ${
                submitting ? "opacity-60" : "active:bg-sky-500 dark:active:bg-sky-600"
              }`}
              activeOpacity={0.7}
              onPress={handleResetPassword}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text className="text-white text-center text-lg font-semibold">
                  Send Reset Link
                </Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity
            className="w-full bg-sky-400 dark:bg-sky-500 py-4 rounded-2xl my-2.5 active:bg-sky-500 dark:active:bg-sky-600"
            activeOpacity={0.7}
            onPress={() => {
              setResetSent(false);
              setIsForgotPassword(false);
            }}
          >
            <Text className="text-white text-center text-lg font-semibold">
              Return to Login
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={() => {
            setResetSent(false);
            setIsForgotPassword(false);
          }}
          activeOpacity={0.7}
          className="mt-4 mb-5"
        >
          <Text className="text-base font-bold text-sky-950 dark:text-sky-300">
            ← Back to Login
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // --- Render Standard Login / Register Views ---
  return (
    <View className="w-full items-center justify-center px-7">
      {/* Centered Circular Logo Frame */}
      <View className="w-30 h-30 rounded-full bg-sky-400 dark:bg-sky-500 items-center justify-center mb-6 mt-2.5">
        <Text className="text-5xl">{isLogin ? "🔐" : "✨"}</Text>
      </View>

      <Text className="text-2xl font-bold text-sky-950 dark:text-sky-100 text-center">
        {isLogin ? "Welcome Back" : "Create Account"}
      </Text>
      <Text className="mt-2.5 text-lg text-slate-600 dark:text-slate-300 text-center mb-7">
        {isLogin ? "Sign in to continue your journey" : "Begin your mindfulness journey today"}
      </Text>

      <View className="w-full mb-2.5">
        {!isLogin && (
          <View className="w-full mb-5">
            <Text className="text-base font-semibold text-sky-950 dark:text-sky-100 mb-2 self-start">
              I am a...
            </Text>
            <View className="flex-row w-full gap-3">
              <TouchableOpacity
                onPress={() => setRole("student")}
                activeOpacity={0.8}
                className={`flex-1 rounded-2xl py-3.5 items-center border-[1.5px] ${
                  role === "student"
                    ? "bg-sky-400 dark:bg-sky-500 border-sky-400 dark:border-sky-500"
                    : "bg-white dark:bg-slate-800 border-sky-900/10 dark:border-slate-700"
                }`}
              >
                <Text
                  className={`text-base font-semibold ${
                    role === "student" ? "text-white" : "text-sky-950 dark:text-sky-100"
                  }`}
                >
                  🎓 Student
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setRole("counsellor")}
                activeOpacity={0.8}
                className={`flex-1 rounded-2xl py-3.5 items-center border-[1.5px] ${
                  role === "counsellor"
                    ? "bg-sky-400 dark:bg-sky-500 border-sky-400 dark:border-sky-500"
                    : "bg-white dark:bg-slate-800 border-sky-900/10 dark:border-slate-700"
                }`}
              >
                <Text
                  className={`text-base font-semibold ${
                    role === "counsellor" ? "text-white" : "text-sky-950 dark:text-sky-100"
                  }`}
                >
                  🩺 Counsellor
                </Text>
              </TouchableOpacity>
            </View>
            {role === "counsellor" && (
              <Text className="text-xs text-slate-600 dark:text-slate-400 mt-2.5 leading-4">
                Counsellor accounts require admin approval before you can see student data. You can still log in
                right away, but your dashboard will show "pending" until then.
              </Text>
            )}
          </View>
        )}

        {!isLogin && (
          <View className="w-full mb-5">
            <Text className="text-base font-semibold text-sky-950 dark:text-sky-100 mb-2 self-start">
              Full Name
            </Text>
            <TextInput
              value={form.name}
              onChangeText={(v) => updateForm("name", v)}
              placeholder="Jane Doe"
              placeholderTextColor="#94a3b8"
              className="w-full bg-white dark:bg-slate-800 rounded-2xl px-4 py-3.5 text-base text-sky-950 dark:text-slate-100 border border-sky-900/10 dark:border-slate-700"
            />
          </View>
        )}

        {!isLogin && role === "counsellor" && (
          <View className="w-full mb-5">
            <Text className="text-base font-semibold text-sky-950 dark:text-sky-100 mb-2 self-start">
              Specialization (optional)
            </Text>
            <TextInput
              value={form.specialization}
              onChangeText={(v) => updateForm("specialization", v)}
              placeholder="e.g. Anxiety & Stress"
              placeholderTextColor="#94a3b8"
              className="w-full bg-white dark:bg-slate-800 rounded-2xl px-4 py-3.5 text-base text-sky-950 dark:text-slate-100 border border-sky-900/10 dark:border-slate-700"
            />
          </View>
        )}

        <View className="w-full mb-5">
          <Text className="text-base font-semibold text-sky-950 dark:text-sky-100 mb-2 self-start">
            {isLogin ? "Email or Username" : "Email Address"}
          </Text>
          <TextInput
            value={form.email}
            onChangeText={(v) => updateForm("email", v)}
            placeholder={isLogin ? "you@example.com or username" : "you@example.com"}
            placeholderTextColor="#94a3b8"
            keyboardType={isLogin ? "default" : "email-address"}
            autoCapitalize="none"
            className="w-full bg-white dark:bg-slate-800 rounded-2xl px-4 py-3.5 text-base text-sky-950 dark:text-slate-100 border border-sky-900/10 dark:border-slate-700"
          />
        </View>

        <View className="w-full mb-2">
          <Text className="text-base font-semibold text-sky-950 dark:text-sky-100 mb-2 self-start">
            Password
          </Text>
          <View className="w-full relative justify-center">
            <TextInput
              value={form.password}
              onChangeText={(v) => updateForm("password", v)}
              placeholder={isLogin ? "••••••••" : "Create a password"}
              placeholderTextColor="#94a3b8"
              secureTextEntry={!showPass}
              autoCapitalize="none"
              className="w-full bg-white dark:bg-slate-800 rounded-2xl pl-4 pr-12 py-3.5 text-base text-sky-950 dark:text-slate-100 border border-sky-900/10 dark:border-slate-700"
            />
            <TouchableOpacity 
              onPress={() => setShowPass(!showPass)} 
              className="absolute right-4 justify-center" 
              activeOpacity={0.7}
            >
              <Text className="text-xl">{showPass ? "🙈" : "👁️"}</Text>
            </TouchableOpacity>
          </View>
          {!isLogin && <PasswordStrengthChecklist password={form.password} />}
        </View>

        {/* Forgot Password Link on Login Screen */}
        {isLogin && (
          <TouchableOpacity
            onPress={() => setIsForgotPassword(true)}
            activeOpacity={0.7}
            className="self-end mb-4 pt-1"
          >
            <Text className="text-sm font-semibold text-sky-950 dark:text-sky-300">
              Forgot password?
            </Text>
          </TouchableOpacity>
        )}

        {!isLogin && (
          <View className="w-full mb-5 mt-3">
            <Text className="text-base font-semibold text-sky-950 dark:text-sky-100 mb-2 self-start">
              Confirm Password
            </Text>
            <View className="w-full relative justify-center">
              <TextInput
                value={form.confirmPassword}
                onChangeText={(v) => updateForm("confirmPassword", v)}
                placeholder="Re-enter your password"
                placeholderTextColor="#94a3b8"
                secureTextEntry={!showConfirmPass}
                autoCapitalize="none"
                className="w-full bg-white dark:bg-slate-800 rounded-2xl pl-4 pr-12 py-3.5 text-base text-sky-950 dark:text-slate-100 border border-sky-900/10 dark:border-slate-700"
              />
              <TouchableOpacity 
                onPress={() => setShowConfirmPass(!showConfirmPass)} 
                className="absolute right-4 justify-center" 
                activeOpacity={0.7}
              >
                <Text className="text-xl">{showConfirmPass ? "🙈" : "👁️"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      <TouchableOpacity
        className={`w-full bg-sky-400 dark:bg-sky-500 py-4 rounded-2xl my-2.5 ${
          submitting || anonLoading ? "opacity-60" : "active:bg-sky-500 dark:active:bg-sky-600"
        }`}
        activeOpacity={0.7}
        onPress={handleSubmit}
        disabled={submitting || anonLoading}
      >
        {submitting ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text className="text-white text-center text-lg font-semibold">
            {isLogin ? "Sign In" : "Create Account"}
          </Text>
        )}
      </TouchableOpacity>

      {/* Persistent Idempotent Anonymous Quick Login Button Integration */}
      {isLogin && (
        <TouchableOpacity
          className={`w-full bg-transparent border-[1.5px] border-sky-400 dark:border-sky-500 py-4 rounded-2xl mt-1 mb-2.5 ${
            submitting || anonLoading ? "opacity-60" : "active:bg-sky-500/10"
          }`}
          activeOpacity={0.7}
          onPress={handleAnonymousLogin}
          disabled={submitting || anonLoading}
        >
          {anonLoading ? (
            <ActivityIndicator color="#38bdf8" />
          ) : (
            <Text className="text-sky-400 dark:text-sky-400 text-center text-lg font-semibold">
              Continue Anonymously
            </Text>
          )}
        </TouchableOpacity>
      )}

      <View className="flex-row justify-center items-center mt-2.5 mb-5">
        <Text className="text-base text-slate-600 dark:text-slate-400">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
        </Text>
        <TouchableOpacity onPress={() => onNavigate(isLogin ? "register" : "login")} activeOpacity={0.7}>
          <Text className="text-base font-bold text-sky-950 dark:text-sky-300">
            {isLogin ? "Register" : "Login"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}