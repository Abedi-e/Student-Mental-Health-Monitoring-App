import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Send as SendIcon, MessageSquare } from "lucide-react-native";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";
import { ApiCounsellor, ApiChatRoom, ApiMessage, fetchCounsellorChatRooms, fetchMessages, sendMessage, fetchOrCreateChatRoom } from "./api";

const Send = SendIcon as any;

interface CounsellorChatScreenProps {
  user: UserProfile;
  counsellor?: ApiCounsellor | null; 
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack?: () => void;         
}

const POLL_INTERVAL_MS = 4000;

function initialsOf(name: string): string {
  if (!name) return "";
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

export default function CounsellorChatScreen({ user, counsellor, onOpenMenu, onNavigate, onBack }: CounsellorChatScreenProps) {
  const [rooms, setRooms] = useState<ApiChatRoom[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<ApiChatRoom | any | null>(null);
  
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [messages, setMessages] = useState<ApiMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  
  const scrollRef = useRef<ScrollView>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (counsellor) {
      openDirectCounsellorRoom(counsellor.id);
    } else {
      loadChatRooms();
    }
  }, [counsellor?.id]);

  async function loadChatRooms() {
    setLoadingRooms(true);
    setError(null);
    try {
      const activeRooms = await fetchCounsellorChatRooms();
      setRooms(activeRooms);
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
      setSelectedRoom({
        id: room.id,
        student_name: counsellor?.name || "Counsellor", 
      });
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
            // Silent failure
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

  return (
    // Changed edges to include top so Android respects the system status bar area
    <SafeAreaView style={styles.safeAreaFill} edges={["top", "bottom"]}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "padding"} 
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 80}
        style={styles.flexContainer}
      >
        {!selectedRoom ? (
          // --- INBOX VIEW ---
          <View style={styles.flexContainerWithPadding}>
            <Text style={styles.sectionTitle}>Active Conversations</Text>
            
            {loadingRooms ? (
              <View style={styles.centerFill}>
                <ActivityIndicator color="#5dade2" size="large" />
              </View>
            ) : error ? (
              <View style={styles.centerFill}>
                <Text style={styles.guardBody}>{error}</Text>
                <TouchableOpacity style={styles.retryButton} onPress={loadChatRooms}>
                  <Text style={styles.retryText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : rooms.length === 0 ? (
              <View style={styles.centerFill}>
                <MessageSquare size={40} color="#8a96a3" style={{ marginBottom: 12 }} />
                <Text style={styles.guardBody}>No students have initiated a chat channel with you yet.</Text>
              </View>
            ) : (
              <ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
                {rooms.map((room) => (
                  <TouchableOpacity 
                    key={room.id} 
                    activeOpacity={0.8} 
                    style={styles.roomCard}
                    onPress={() => setSelectedRoom(room)}
                  >
                    <View style={styles.studentAvatar}>
                      <Text style={styles.avatarText}>{initialsOf(room.student_name)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.studentName}>{room.student_name}</Text>
                      <Text style={styles.lastMessageSnippet} numberOfLines={1}>
                        {room.last_message?.message_text || "Opened a new discussion channel."}
                      </Text>
                    </View>
                    <Text style={styles.openArrow}>→</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        ) : (
          // --- ACTIVE CHAT LOG VIEW ---
          <View style={styles.innerChatWrapper}>
            <View style={{ paddingHorizontal: 20, width: "100%" }}>
              <TouchableOpacity 
                onPress={() => {
                  if (counsellor && onBack) {
                    onBack();
                  } else {
                    setSelectedRoom(null);
                  }
                }} 
                activeOpacity={0.7} 
                style={styles.backButton}
              >
                <Text style={styles.backText}>{counsellor ? "← Back" : "← Back to Inbox"}</Text>
              </TouchableOpacity>

              <View style={styles.activeChatHeader}>
                <View style={[styles.studentAvatar, { width: 36, height: 36, borderRadius: 18, marginRight: 12 }]}>
                  <Text style={[styles.avatarText, { fontSize: 11 }]}>{initialsOf(selectedRoom?.student_name || "")}</Text>
                </View>
                <Text style={styles.activeHeaderName}>{selectedRoom?.student_name}</Text>
              </View>
            </View>

            {loadingMessages ? (
              <View style={styles.chatWrapper}>
                <View style={styles.centerFill}>
                  <ActivityIndicator color="#5dade2" />
                </View>
              </View>
            ) : error ? (
              <View style={styles.chatWrapper}>
                <View style={styles.centerFill}>
                  <Text style={styles.guardBody}>{error}</Text>
                </View>
              </View>
            ) : (
              <ScrollView 
                ref={scrollRef} 
                style={styles.chatWrapper} 
                contentContainerStyle={styles.chatContent} 
                showsVerticalScrollIndicator={false}
                onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
              >
                {messages.length === 0 && (
                  <Text style={styles.emptyText}>No conversation logs found. Send a message to check in.</Text>
                )}
                {messages.map((m) => {
                  const fromMe = m.sender === user.id;
                  return (
                    <View key={m.id} style={[styles.bubble, fromMe ? styles.bubbleUser : styles.bubbleOther]}>
                      <Text style={fromMe ? styles.bubbleTextUser : styles.bubbleTextOther}>{m.message_text}</Text>
                    </View>
                  );
                })}
              </ScrollView>
            )}

            <View style={styles.inputRowWrapper}>
              <View style={styles.inputRow}>
                <TextInput
                  placeholder="Type responsive message..."
                  placeholderTextColor="#8a96a3"
                  value={input}
                  onChangeText={setInput}
                  onSubmitEditing={handleSend}
                  style={styles.input}
                />
                <TouchableOpacity onPress={handleSend} activeOpacity={0.8} disabled={sending} style={styles.sendButton}>
                  {sending ? <ActivityIndicator color="#ffffff" size="small" /> : <Send size={16} color="#ffffff" />}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeAreaFill: { flex: 1, backgroundColor: "#f8f9fa" }, // Added default background tint
  flexContainer: { flex: 1 },
  flexContainerWithPadding: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  innerChatWrapper: { flexGrow: 1, paddingTop: 16 }, // Adjusted top padding slightly for explicit breathing room
  centerFill: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, marginTop: 40 },
  sectionTitle: { color: "#1b4965", fontWeight: "700", fontSize: 18, marginBottom: 16 },
  backButton: { marginBottom: 12, marginTop: 4 }, // Added tiny top margin to clear notch shapes
  backText: { color: "#4a5a6a", fontWeight: "600", fontSize: 14 },
  guardBody: { color: "#4a5a6a", fontSize: 14, textAlign: "center", lineHeight: 20 },
  emptyText: { color: "#8a96a3", fontSize: 13, textAlign: "center", marginTop: 24 },
  
  // Inbox List Styles
  roomCard: { flexDirection: "row", alignItems: "center", backgroundColor: "#ffffff", borderRadius: 16, padding: 14, marginBottom: 10, shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  studentAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#5dade2", alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#ffffff", fontWeight: "700", fontSize: 13 },
  studentName: { color: "#1b4965", fontWeight: "700", fontSize: 15 },
  lastMessageSnippet: { color: "#7a8a9a", fontSize: 13, marginTop: 2 },
  openArrow: { color: "#bc9b6a", fontSize: 18, fontWeight: "600" },
  retryButton: { marginTop: 12, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: "#5dade2", borderRadius: 8 },
  retryText: { color: "#ffffff", fontWeight: "600", fontSize: 13 },

  // Active Chat Window Layout
  activeChatHeader: { flexDirection: "row", alignItems: "center", paddingBottom: 12, borderBottomWidth: 1, borderColor: "rgba(0,0,0,0.05)", marginBottom: 10 },
  activeHeaderName: { color: "#1b4965", fontWeight: "700", fontSize: 16 },
  
  chatWrapper: { flex: 1, backgroundColor: "rgba(255,255,255,0.9)", borderRadius: 24, marginHorizontal: 20 },
  chatContent: { flexGrow: 1, padding: 16 },
  bubble: { marginBottom: 12, maxWidth: "80%", paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16 },
  bubbleUser: { alignSelf: "flex-end", backgroundColor: "#1b4965" }, 
  bubbleOther: { alignSelf: "flex-start", backgroundColor: "#e8eff4" }, 
  bubbleTextUser: { color: "#ffffff", fontSize: 14 },
  bubbleTextOther: { color: "#1b4965", fontSize: 14 },
  
  inputRowWrapper: { paddingHorizontal: 20, width: "100%" },
  inputRow: { flexDirection: "row", alignItems: "center", backgroundColor: "#ffffff", borderRadius: 24, paddingHorizontal: 16, paddingVertical: 6, marginVertical: 12, borderWidth: 1, borderColor: "rgba(0,0,0,0.03)" },
  input: { flex: 1, color: "#1b4965", fontSize: 14, paddingVertical: 8 },
  sendButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#5dade2", alignItems: "center", justifyContent: "center", marginLeft: 8 },
});