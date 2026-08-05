import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Send, MessageSquare, ArrowLeft } from "lucide-react-native";
import { Page, UserProfile } from "./types";
import {
  ApiCounsellor,
  ApiChatRoom,
  ApiMessage,
  fetchCounsellorChatRooms,
  fetchMessages,
  sendMessage,
  fetchOrCreateChatRoom,
  ApiUser,
} from "./api";

interface CounsellorChatScreenProps {
  user: UserProfile;
  counsellor?: ApiCounsellor | null;
  selectedStudent?: ApiUser | string | null;
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack?: () => void;
  onChatStateChange?: (inActiveChat: boolean) => void;
}

const POLL_INTERVAL_MS = 4000;

function initialsOf(name: string): string {
  if (!name) return "";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function formatLastSeen(lastSeenDate?: string | null): string {
  if (!lastSeenDate) return "Offline";

  const date = new Date(lastSeenDate);
  if (isNaN(date.getTime())) return "Offline";

  const now = new Date();
  const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / 60000);

  if (diffInMinutes < 1) return "Last seen just now";
  if (diffInMinutes < 60) return `Last seen ${diffInMinutes}m ago`;

  const hours = Math.floor(diffInMinutes / 60);
  if (hours < 24) return `Last seen ${hours}h ago`;

  return `Last seen ${date.toLocaleDateString([], { month: "short", day: "numeric" })}`;
}

export default function CounsellorChatScreen({
  user,
  counsellor,
  onOpenMenu,
  selectedStudent,
  onNavigate,
  onBack,
  onChatStateChange,
}: CounsellorChatScreenProps) {
  const [rooms, setRooms] = useState<ApiChatRoom[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<ApiChatRoom | null>(null);

  const [loadingRooms, setLoadingRooms] = useState(true);
  const [messages, setMessages] = useState<ApiMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const scrollRef = useRef<ScrollView>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const insets = useSafeAreaInsets();

  const isUserCounsellor = user.role === "counsellor";

  const activeStudentId =
    typeof selectedStudent === "object" && selectedStudent !== null
      ? selectedStudent.id
      : selectedStudent;

  useEffect(() => {
    if (onChatStateChange) {
      onChatStateChange(!!selectedRoom);
    }
  }, [selectedRoom, onChatStateChange]);

  useEffect(() => {
    if (counsellor?.id) {
      openDirectCounsellorRoom(counsellor.id);
    } else {
      loadChatRooms();
    }
  }, [counsellor?.id, activeStudentId]);

  async function loadChatRooms() {
    setLoadingRooms(true);
    setError(null);
    try {
      const activeRooms = await fetchCounsellorChatRooms();
      setRooms(activeRooms);

      if (activeStudentId) {
        const match = activeRooms.find((r: any) => {
          const studentIdentifier = r.student || r.student_id || r.user || r.user_id;
          return String(studentIdentifier) === String(activeStudentId);
        });
        if (match) {
          setSelectedRoom(match);
        }
      }
    } catch (e: any) {
      setError(e?.message || "Failed to load chat channels.");
    } finally {
      setLoadingRooms(false);
    }
  }

  async function openDirectCounsellorRoom(counsellorId: string) {
    setLoadingMessages(true);
    setError(null);
    try {
      const room = await fetchOrCreateChatRoom(counsellorId);
      setSelectedRoom(room);
    } catch (e: any) {
      setError(e?.message || "Failed to open chat with counselor.");
    } finally {
      setLoadingMessages(false);
    }
  }

  useEffect(() => {
    if (!selectedRoom) {
      setMessages([]);
      if (pollRef.current) clearInterval(pollRef.current);
      return;
    }

    let cancelled = false;

    (async () => {
      setLoadingMessages(true);
      setError(null);
      try {
        const history = await fetchMessages(selectedRoom.id);
        if (cancelled) return;
        setMessages(history);
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 100);

        pollRef.current = setInterval(async () => {
          try {
            const latest = await fetchMessages(selectedRoom.id);
            if (!cancelled) {
              setMessages((prev) => (latest.length !== prev.length ? latest : prev));
            }
          } catch {
            // Silent polling failure
          }
        }, POLL_INTERVAL_MS);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "Failed to load message log.");
      } finally {
        if (!cancelled) setLoadingMessages(false);
      }
    })();

    return () => {
      cancelled = true;
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [selectedRoom?.id]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || !selectedRoom) return;
    setInput("");
    setSending(true);
    try {
      const sent = await sendMessage(selectedRoom.id, text);
      setMessages((prev) => [...prev, sent]);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    } catch (e: any) {
      setInput(text);
      console.warn("Message failed to sync:", e);
    } finally {
      setSending(false);
    }
  };

  const handleBackPress = () => {
    if (selectedRoom) {
      setSelectedRoom(null);
      return;
    }

    if (onBack) {
      onBack();
      return;
    }

    if (selectedStudent) {
      onNavigate("student-insights" as Page);
    }
  };

  const getRoomDisplayName = (room: ApiChatRoom) => {
    if (isUserCounsellor) {
      return room.student_name || "Anonymous Student";
    }
    return room.counsellor_name || room.student_name || "Counsellor";
  };

  const getStudentName = () => {
    if (typeof selectedStudent === "object" && selectedStudent) {
      return (
        (selectedStudent as any).name ||
        (selectedStudent as any).username ||
        (selectedStudent as any).full_name ||
        "Student"
      );
    }
    return "Student";
  };

  const recipientName = selectedRoom
    ? getRoomDisplayName(selectedRoom)
    : counsellor?.name || getStudentName();

  const isOnline = selectedRoom?.is_online ?? counsellor?.is_online ?? false;
  const lastSeen = selectedRoom?.last_seen ?? counsellor?.last_seen;

  return (
    <SafeAreaView className="flex-1 bg-slate-100 dark:bg-slate-900" edges={["top", "left", "right"]}>
      {!selectedRoom ? (
        /* --- INBOX LIST VIEW --- */
        <View className="flex-1 px-5 pt-2">
          <View className="flex-row items-center justify-between mb-4">
            {(onBack || selectedStudent) && (
              <TouchableOpacity onPress={handleBackPress} className="pr-2 py-1">
                <ArrowLeft size={20} className="text-slate-700 dark:text-slate-200" />
              </TouchableOpacity>
            )}
            <Text className="text-lg font-bold text-sky-950 dark:text-sky-100 flex-1">
              {isUserCounsellor ? "Student Conversations" : "Active Conversations"}
            </Text>
          </View>

          {loadingRooms ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator size="large" color="#0284c7" />
            </View>
          ) : error ? (
            <View className="flex-1 items-center justify-center p-4">
              <Text className="text-red-500 text-center mb-2">{error}</Text>
              <TouchableOpacity
                onPress={loadChatRooms}
                className="bg-sky-600 px-4 py-2 rounded-lg"
              >
                <Text className="text-white font-semibold">Retry</Text>
              </TouchableOpacity>
            </View>
          ) : rooms.length === 0 ? (
            <View className="flex-1 items-center justify-center p-6">
              <MessageSquare size={48} className="text-slate-300 dark:text-slate-600 mb-3" />
              <Text className="text-slate-500 dark:text-slate-400 font-medium text-center">
                No active conversations found.
              </Text>
            </View>
          ) : (
            <ScrollView className="flex-1">
              {rooms.map((room) => (
                <TouchableOpacity
                  key={room.id}
                  onPress={() => setSelectedRoom(room)}
                  className="p-4 bg-white dark:bg-slate-800 rounded-xl mb-3 flex-row items-center border border-slate-200 dark:border-slate-700"
                >
                  <View className="w-10 h-10 rounded-full bg-sky-500 items-center justify-center mr-3">
                    <Text className="text-white font-bold text-sm">
                      {initialsOf(getRoomDisplayName(room))}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="font-bold text-slate-800 dark:text-slate-100 text-base">
                      {getRoomDisplayName(room)}
                    </Text>
                    <Text className="text-xs text-slate-500 dark:text-slate-400 mt-1" numberOfLines={1}>
                      {typeof room.last_message === "object"
                        ? (room.last_message as any)?.message
                        : room.last_message || "Tap to open chat"}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      ) : (
        /* --- ACTIVE CHAT VIEW --- */
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
        >
          <View className="flex-1 flex-col">
            {/* Header */}
            <View className="px-4 py-3 flex-row items-center border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800">
              <TouchableOpacity onPress={handleBackPress} activeOpacity={0.7} className="pr-3 py-1">
                <ArrowLeft size={22} className="text-slate-700 dark:text-slate-200" />
              </TouchableOpacity>

              <View className="relative mr-3">
                <View className="w-9 h-9 rounded-full bg-sky-500 items-center justify-center">
                  <Text className="text-white font-bold text-xs">{initialsOf(recipientName)}</Text>
                </View>
                {isOnline && (
                  <View className="w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-800 absolute bottom-0 right-0" />
                )}
              </View>

              <View className="flex-1">
                <Text className="text-sky-950 dark:text-sky-100 font-bold text-base">{recipientName}</Text>
                <Text className="text-xs">
                  {isOnline ? (
                    <Text className="text-emerald-600 dark:text-emerald-400 font-semibold">Online</Text>
                  ) : (
                    <Text className="text-slate-400 dark:text-slate-500">{formatLastSeen(lastSeen)}</Text>
                  )}
                </Text>
              </View>
            </View>

            {/* Message Area */}
            <View className="flex-1 px-4 pt-2">
              {loadingMessages && messages.length === 0 ? (
                <View className="flex-1 items-center justify-center">
                  <ActivityIndicator size="small" color="#0284c7" />
                </View>
              ) : (
                <ScrollView
                  ref={scrollRef}
                  className="flex-1"
                  contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end" }}
                  onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
                >
                  {messages.map((msg, idx) => {
                    const isMe = String(msg.sender) === String(user.id);
                    return (
                      <View
                        key={msg.id || idx}
                        className={`mb-3 flex-row ${isMe ? "justify-end" : "justify-start"}`}
                      >
                        <View
                          className={`max-w-[80%] px-4 py-2 rounded-2xl ${
                            isMe
                              ? "bg-sky-600 rounded-tr-none"
                              : "bg-white dark:bg-slate-800 rounded-tl-none border border-slate-200 dark:border-slate-700"
                          }`}
                        >
                          <Text
                            className={`text-sm ${
                              isMe ? "text-white" : "text-slate-800 dark:text-slate-100"
                            }`}
                          >
                            {msg.message_text}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </ScrollView>
              )}
            </View>

            {/* Input Bar */}
            <View
              className="p-3 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex-row items-center"
              style={{ paddingBottom: isFocused ? 8 : Math.max(insets.bottom, 12) }}
            >
              <TextInput
                value={input}
                onChangeText={setInput}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                placeholder="Type a message..."
                placeholderTextColor="#94a3b8"
                className="flex-1 bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-100 px-4 py-2.5 rounded-full mr-2"
              />
              <TouchableOpacity
                onPress={handleSend}
                disabled={sending || !input.trim()}
                className={`p-2.5 rounded-full ${
                  input.trim() ? "bg-sky-600" : "bg-slate-300 dark:bg-slate-700"
                }`}
              >
                <Send size={18} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}