import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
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

  const scrollRef = useRef<ScrollView>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isUserCounsellor = user.role === "counsellor";

  useEffect(() => {
    if (onChatStateChange) {
      onChatStateChange(!!selectedRoom);
    }
  }, [selectedRoom, onChatStateChange]);

  useEffect(() => {
    if (counsellor) {
      openDirectCounsellorRoom(counsellor.id);
    } else {
      loadChatRooms();
    }
  }, [counsellor?.id]);

  useEffect(() => {
    const activeStudentId =
      typeof selectedStudent === "object" ? selectedStudent?.id : selectedStudent;

    if (activeStudentId && rooms.length > 0) {
      const match = rooms.find(
        (r) => (r as any).student === activeStudentId || r.user === activeStudentId
      );
      if (match) {
        setSelectedRoom(match);
      }
    }
  }, [selectedStudent, rooms]);

  async function loadChatRooms() {
    setLoadingRooms(true);
    setError(null);
    try {
      const activeRooms = await fetchCounsellorChatRooms();
      setRooms(activeRooms);

      const activeStudentId =
        typeof selectedStudent === "object" ? selectedStudent?.id : selectedStudent;
      if (activeStudentId) {
        const match = activeRooms.find(
          (r) => (r as any).student === activeStudentId || r.user === activeStudentId
        );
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
            // Silent polling error handling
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
    if (onBack) {
      onBack();
      return;
    }

    if (selectedStudent) {
      onNavigate("student-insights" as Page);
      return;
    }

    setSelectedRoom(null);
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
    <SafeAreaView
      className="flex-1 bg-slate-100 dark:bg-slate-900"
      edges={["bottom", "left", "right"]}
    >
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
        style={{ flex: 1 }}
      >
        {!selectedRoom ? (
          /* --- INBOX LIST VIEW --- */
          <View className="flex-1 px-5 pt-2">
            <View className="flex-row items-center justify-between mb-1">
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
              <View className="flex-1 items-center justify-center px-6">
                <ActivityIndicator color="#38bdf8" size="large" />
              </View>
            ) : error ? (
              <View className="flex-1 items-center justify-center px-6">
                <Text className="text-slate-600 dark:text-slate-400 text-sm text-center leading-relaxed">
                  {error}
                </Text>
                <TouchableOpacity
                  className="mt-3 px-4 py-2 bg-sky-500 rounded-lg active:bg-sky-600"
                  onPress={loadChatRooms}
                >
                  <Text className="text-white font-semibold text-xs">Retry</Text>
                </TouchableOpacity>
              </View>
            ) : rooms.length === 0 ? (
              <View className="flex-1 items-center justify-center px-6">
                <MessageSquare size={40} color="#94a3b8" />
                <Text className="text-slate-500 dark:text-slate-400 text-sm text-center leading-relaxed mt-3">
                  {isUserCounsellor
                    ? "No active student conversations found."
                    : "No active chat channels found."}
                </Text>
              </View>
            ) : (
              <ScrollView
                contentContainerStyle={{ paddingBottom: 24 }}
                showsVerticalScrollIndicator={false}
              >
                {rooms.map((room) => {
                  const displayName = getRoomDisplayName(room);
                  return (
                    <TouchableOpacity
                      key={room.id}
                      activeOpacity={0.8}
                      className="flex-row items-center bg-white dark:bg-slate-800 rounded-2xl p-3.5 mb-2.5 border border-slate-200/80 dark:border-slate-700/60 shadow-sm"
                      onPress={() => setSelectedRoom(room)}
                    >
                      <View className="relative mr-3">
                        <View className="w-11 h-11 rounded-full bg-sky-500 items-center justify-center">
                          <Text className="text-white font-bold text-xs">
                            {initialsOf(displayName)}
                          </Text>
                        </View>
                        {room.is_online && (
                          <View className="w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-800 absolute bottom-0 right-0" />
                        )}
                      </View>

                      <View className="flex-1">
                        <View className="flex-row items-center justify-between">
                          <Text className="text-sky-950 dark:text-slate-100 font-bold text-sm">
                            {displayName}
                          </Text>
                          {!room.is_online && room.last_seen && (
                            <Text className="text-[10px] text-slate-400 dark:text-slate-500 ml-2">
                              {formatLastSeen(room.last_seen)}
                            </Text>
                          )}
                        </View>
                        <Text
                          className="text-slate-500 dark:text-slate-400 text-xs mt-0.5"
                          numberOfLines={1}
                        >
                          {room.last_message?.message_text || "Opened a new discussion channel."}
                        </Text>
                      </View>
                      <Text className="text-amber-600 dark:text-amber-500 text-lg font-semibold ml-2">
                        →
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
          </View>
        ) : (
          /* --- FULL SCREEN ACTIVE CHAT VIEW --- */
          <View className="flex-1 flex-col justify-between">
            <View className="px-4 py-3 flex-row items-center border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800">
              <TouchableOpacity
                onPress={handleBackPress}
                activeOpacity={0.7}
                className="pr-3 py-1"
              >
                <ArrowLeft size={22} className="text-slate-700 dark:text-slate-200" />
              </TouchableOpacity>

              <View className="relative mr-3">
                <View className="w-9 h-9 rounded-full bg-sky-500 items-center justify-center">
                  <Text className="text-white font-bold text-xs">
                    {initialsOf(recipientName)}
                  </Text>
                </View>
                {isOnline && (
                  <View className="w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-800 absolute bottom-0 right-0" />
                )}
              </View>

              <View className="flex-1">
                <Text className="text-sky-950 dark:text-sky-100 font-bold text-base">
                  {recipientName}
                </Text>
                <Text className="text-xs">
                  {isOnline ? (
                    <Text className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      Online
                    </Text>
                  ) : (
                    <Text className="text-slate-400 dark:text-slate-500">
                      {formatLastSeen(lastSeen)}
                    </Text>
                  )}
                </Text>
              </View>
            </View>

            {loadingMessages ? (
              <View className="flex-1 justify-center items-center">
                <ActivityIndicator color="#38bdf8" />
              </View>
            ) : error ? (
              <View className="flex-1 justify-center items-center px-4">
                <Text className="text-slate-600 dark:text-slate-400 text-sm text-center">
                  {error}
                </Text>
              </View>
            ) : (
              <ScrollView
                ref={scrollRef}
                className="flex-1 px-4 my-2"
                contentContainerStyle={{ paddingVertical: 10, flexGrow: 1 }}
                showsVerticalScrollIndicator={false}
                onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
                keyboardShouldPersistTaps="handled"
              >
                {messages.length === 0 && (
                  <Text className="text-slate-400 dark:text-slate-500 text-xs text-center mt-6">
                    No conversation logs found. Send a message to check in.
                  </Text>
                )}
                {messages.map((m) => {
                  const fromMe = m.sender === user.id || m.sender_name === user.name;
                  return (
                    <View
                      key={m.id}
                      className={`mb-2.5 max-w-[80%] px-4 py-2.5 rounded-2xl ${
                        fromMe
                          ? "self-end bg-sky-600 text-white"
                          : "self-start bg-slate-200 dark:bg-slate-800"
                      }`}
                    >
                      <Text
                        className={`text-sm ${
                          fromMe
                            ? "text-white"
                            : "text-sky-950 dark:text-slate-100"
                        }`}
                      >
                        {m.message_text}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            )}

            <View className="px-4 py-2 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-800">
              <View className="flex-row items-center bg-slate-100 dark:bg-slate-900 rounded-full px-4 py-1">
                <TextInput
                  placeholder="Type a message..."
                  placeholderTextColor="#94a3b8"
                  value={input}
                  onChangeText={setInput}
                  onSubmitEditing={handleSend}
                  className="flex-1 text-sky-950 dark:text-slate-100 text-sm py-2"
                />
                <TouchableOpacity
                  onPress={handleSend}
                  activeOpacity={0.8}
                  disabled={sending}
                  className="w-8 h-8 rounded-full bg-sky-500 items-center justify-center ml-2"
                >
                  {sending ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <Send size={15} color="#ffffff" />
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}