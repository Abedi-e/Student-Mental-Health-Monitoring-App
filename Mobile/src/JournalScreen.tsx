import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "./AppHeader";
import { fetchJournalEntries, createJournalEntry, JournalEntry } from "./api";
import { Page, UserProfile } from "./types";
import CryptoJS from "crypto-js";

interface JournalScreenProps {
  user: UserProfile;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
}

export default function JournalScreen({
  user,
  onOpenMenu,
  onNavigate,
  onBack,
}: JournalScreenProps) {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const USER_SECRET_KEY = "user-private-passphrase-or-device-id";

  useEffect(() => {
    loadEntries();
  }, []);

  const loadEntries = async () => {
    try {
      setLoading(true);
      const data = await fetchJournalEntries();

      // Decrypt content for each entry received from backend
      const decryptedEntries = data.map((entry: JournalEntry) => {
        try {
          const bytes = CryptoJS.AES.decrypt(entry.content, USER_SECRET_KEY);
          const originalContent = bytes.toString(CryptoJS.enc.Utf8);
          return { ...entry, content: originalContent || entry.content };
        } catch {
          return entry; // Fallback if entry wasn't encrypted
        }
      });

      setEntries(decryptedEntries);
    } catch (err: any) {
      console.error("Failed to load journal entries:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEntry = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert("Missing Fields", "Please enter both a title and content.");
      return;
    }

    try {
      setSubmitting(true);

      // Encrypt content on device before sending to API
      const encryptedContent = CryptoJS.AES.encrypt(content, USER_SECRET_KEY).toString();

      const newEntry = await createJournalEntry({ 
        title, 
        content: encryptedContent,
      });

      // Keep unencrypted version in local state so it displays immediately
      setEntries((prev) => [{ ...newEntry, content }, ...prev]);
      
      setTitle("");
      setContent("");
      setModalVisible(false);
    } catch (err: any) {
      console.log("Journal creation error:", err.message);
      Alert.alert("Save Failed", err.message || "Failed to save journal entry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView
      className="flex-1 bg-slate-100 dark:bg-slate-900"
      edges={["top", "bottom"]}
    >
      {/* Reusable Header */}
      <AppHeader
        userName={user.name}
        onMenuPress={onOpenMenu}
        onAvatarPress={() => onNavigate("profile")}
      />

      {/* Screen Title Bar */}
      <View className="px-6 my-2 flex-row items-center justify-between">
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          className="self-start"
        >
          <Text className="text-slate-600 dark:text-sky-300 font-medium text-sm">
            ← Back
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          activeOpacity={0.7}
          className="bg-sky-600 dark:bg-sky-500 px-3 py-1.5 rounded-xl flex-row items-center"
        >
          <Text className="text-white font-semibold text-xs">+ New Entry</Text>
        </TouchableOpacity>
      </View>

      <Text className="text-sky-950 dark:text-sky-100 font-bold text-2xl text-center">
        My Journal
      </Text>
      <Text className="text-slate-600 dark:text-slate-400 text-sm text-center mt-1 mb-4 px-6">
        Reflect on your thoughts and track your emotional wellbeing.
      </Text>

      {/* Main Content Body */}
      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" className="text-sky-600 dark:text-sky-400" />
        </View>
      ) : entries.length === 0 ? (
        <View className="flex-1 justify-center items-center px-6">
          <Text className="text-5xl mb-4">📖</Text>
          <Text className="text-sky-950 dark:text-sky-100 font-bold text-xl text-center">
            No Entries Yet
          </Text>
          <Text className="text-slate-500 dark:text-slate-400 text-sm text-center mt-2">
            Tap "+ New Entry" or the floating button below to record your thoughts.
          </Text>
        </View>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 80 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View className="bg-white dark:bg-slate-800 rounded-2xl p-5 mb-3 border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
              <Text className="text-sky-950 dark:text-slate-100 font-semibold text-base mb-1">
                {item.title}
              </Text>
              <Text className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                {item.content}
              </Text>
              {item.created_at && (
                <Text className="text-slate-400 dark:text-slate-500 text-xs mt-3 pt-2 border-t border-slate-100 dark:border-slate-700/50">
                  {new Date(item.created_at).toLocaleDateString()}
                </Text>
              )}
            </View>
          )}
        />
      )}

      {/* Floating Action Button */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setModalVisible(true)}
        className="absolute bottom-8 right-6 bg-sky-600 dark:bg-sky-500 w-14 h-14 rounded-full justify-center items-center shadow-lg active:bg-sky-700"
      >
        <Text className="text-white text-3xl font-light mb-1">+</Text>
      </TouchableOpacity>

      {/* Create Entry Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1 bg-black/50 justify-center px-6"
        >
          <View className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200/60 dark:border-slate-700/60 shadow-xl">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-sky-950 dark:text-slate-100 font-bold text-lg">
                New Journal Entry
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Text className="text-slate-400 dark:text-slate-500 text-lg font-bold">
                  ✕
                </Text>
              </TouchableOpacity>
            </View>

            <TextInput
              placeholder="Title"
              placeholderTextColor="#94a3b8"
              value={title}
              onChangeText={setTitle}
              className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sky-950 dark:text-slate-100 text-sm mb-3"
            />

            <TextInput
              placeholder="Write your thoughts..."
              placeholderTextColor="#94a3b8"
              multiline
              numberOfLines={6}
              textAlignVertical="top"
              value={content}
              onChangeText={setContent}
              className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sky-950 dark:text-slate-100 text-sm mb-4 h-32"
            />

            <View className="flex-row justify-end gap-3">
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                className="px-4 py-2.5 rounded-xl"
              >
                <Text className="text-slate-500 dark:text-slate-400 font-medium text-sm">
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleCreateEntry}
                disabled={submitting}
                className="bg-sky-600 dark:bg-sky-500 px-5 py-2.5 rounded-xl items-center active:bg-sky-700"
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text className="text-white font-semibold text-sm">
                    Save Entry
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}