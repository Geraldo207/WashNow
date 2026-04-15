import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
    KeyboardAvoidingView,
    Linking,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

// ── Types ────────────────────────────────────────────
interface Message {
  id: string;
  text: string;
  sender: "user" | "washer";
  timestamp: string;
  status?: "sending" | "sent" | "delivered" | "read";
}

// ── Mock Messages Data ───────────────────────────────
const MOCK_MESSAGES: Message[] = [
  {
    id: "1",
    text: "Hi! I've been assigned to your booking. I'm on my way now.",
    sender: "washer",
    timestamp: "3:20 PM",
    status: "read",
  },
  {
    id: "2",
    text: "Great! How long will you take?",
    sender: "user",
    timestamp: "3:21 PM",
    status: "read",
  },
  {
    id: "3",
    text: "I'm about 10 minutes away. Traffic is light today 🚗",
    sender: "washer",
    timestamp: "3:22 PM",
    status: "read",
  },
  {
    id: "4",
    text: "Perfect! I'll be waiting outside",
    sender: "user",
    timestamp: "3:23 PM",
    status: "read",
  },
  {
    id: "5",
    text: "I'm 5 minutes away!",
    sender: "washer",
    timestamp: "3:24 PM",
    status: "delivered",
  },
];

// ── Message Bubble Component ─────────────────────────
function MessageBubble({ message }: { message: Message }) {
  const isUser = message.sender === "user";

  return (
    <Animated.View
      entering={FadeIn.duration(300)}
      style={[
        styles.messageBubbleWrapper,
        isUser && styles.messageBubbleWrapperUser,
      ]}
    >
      {/* Bubble */}
      <View
        style={[
          styles.messageBubble,
          isUser ? styles.messageBubbleUser : styles.messageBubbleWasher,
        ]}
      >
        <Text
          style={[
            styles.messageText,
            isUser ? styles.messageTextUser : styles.messageTextWasher,
          ]}
        >
          {message.text}
        </Text>
      </View>

      {/* Timestamp & Status */}
      <View style={styles.messageFooter}>
        <Text style={styles.timestampText}>{message.timestamp}</Text>
        {isUser && message.status && (
          <Text
            style={[
              styles.statusText,
              message.status === "read" && styles.statusTextRead,
            ]}
          >
            {message.status === "sending" && "○"}
            {message.status === "sent" && "✓"}
            {message.status === "delivered" && "✓✓"}
            {message.status === "read" && "✓✓"}
          </Text>
        )}
      </View>
    </Animated.View>
  );
}

// ── Main Component ───────────────────────────────────
export default function MessageThreadScreen() {
  const params = useLocalSearchParams<{
    washerName: string;
    bookingRef?: string;
    washerPhone?: string;
  }>();

  const [messages, setMessages] = useState<Message[]>(MOCK_MESSAGES);
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  const { washerName = "Washer", bookingRef, washerPhone } = params;

  // ── Auto-scroll to bottom on new message ─────────
  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  // ── Handlers ──────────────────────────────────────
  const handleBack = () => {
    router.back();
  };

  const handleCall = () => {
    if (washerPhone) {
      Linking.openURL(`tel:${washerPhone}`);
    }
  };

  const handleSendMessage = () => {
    if (!inputText.trim() || isSending) return;

    setIsSending(true);

    const newMessage: Message = {
      id: Date.now().toString(),
      text: inputText.trim(),
      sender: "user",
      timestamp: new Date().toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      }),
      status: "sending",
    };

    setMessages((prev) => [...prev, newMessage]);
    setInputText("");

    // Simulate message sent
    setTimeout(() => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === newMessage.id ? { ...msg, status: "sent" } : msg,
        ),
      );
      setIsSending(false);
    }, 500);

    // Simulate message delivered
    setTimeout(() => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === newMessage.id ? { ...msg, status: "delivered" } : msg,
        ),
      );
    }, 1500);
  };

  // ── Render ────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      {/* ── Header ── */}
      <Animated.View entering={FadeInDown.duration(600)} style={styles.header}>
        <View style={styles.headerContent}>
          {/* Back Button & Avatar */}
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={handleBack}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={20} color="#000000" />
            </TouchableOpacity>

            {/* Avatar */}
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{washerName.charAt(0)}</Text>
            </View>

            {/* Name & Booking Ref */}
            <View style={styles.headerInfo}>
              <Text style={styles.washerName} numberOfLines={1}>
                {washerName}
              </Text>
              {bookingRef && (
                <Text style={styles.bookingRef} numberOfLines={1}>
                  #{bookingRef}
                </Text>
              )}
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.headerActions}>
            {washerPhone && (
              <TouchableOpacity
                style={styles.callButton}
                onPress={handleCall}
                activeOpacity={0.8}
              >
                <Ionicons name="call" size={20} color="#ffffff" />
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.moreButton} activeOpacity={0.8}>
              <Ionicons name="ellipsis-vertical" size={20} color="#000000" />
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>

      {/* ── Messages ── */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Date Separator */}
        <View style={styles.dateSeparator}>
          <View style={styles.dateBadge}>
            <Text style={styles.dateText}>Today</Text>
          </View>
        </View>

        {/* Message List */}
        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}
      </ScrollView>

      {/* ── Input Area ── */}
      <Animated.View
        entering={FadeIn.duration(600)}
        style={styles.inputContainer}
      >
        <View style={styles.inputWrapper}>
          {/* Attachment Button */}
          <TouchableOpacity style={styles.attachButton} activeOpacity={0.7}>
            <Ionicons name="attach" size={24} color="#6b7280" />
          </TouchableOpacity>

          {/* Text Input */}
          <TextInput
            style={styles.textInput}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Type a message..."
            placeholderTextColor="#9ca3af"
            multiline
            maxLength={500}
          />

          {/* Send Button */}
          <TouchableOpacity
            style={[
              styles.sendButton,
              inputText.trim()
                ? styles.sendButtonActive
                : styles.sendButtonInactive,
            ]}
            onPress={handleSendMessage}
            disabled={!inputText.trim() || isSending}
            activeOpacity={0.8}
          >
            <Ionicons
              name="send"
              size={20}
              color={inputText.trim() ? "#ffffff" : "#9ca3af"}
            />
          </TouchableOpacity>
        </View>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

// ── Styles ────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },

  // Header
  header: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderBottomWidth: 2,
    borderBottomColor: "#e5e7eb",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 48,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#0099FF",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
  },
  headerInfo: {
    flex: 1,
    minWidth: 0,
  },
  washerName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000000",
  },
  bookingRef: {
    fontSize: 12,
    color: "#6b7280",
  },
  headerActions: {
    flexDirection: "row",
    gap: 8,
  },
  callButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#10b981",
    alignItems: "center",
    justifyContent: "center",
  },
  moreButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
  },

  // Messages
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  dateSeparator: {
    alignItems: "center",
    marginBottom: 24,
  },
  dateBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: "#e5e7eb",
  },
  dateText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6b7280",
  },

  // Message Bubble
  messageBubbleWrapper: {
    flexDirection: "column",
    alignItems: "flex-start",
    marginBottom: 16,
    maxWidth: "75%",
  },
  messageBubbleWrapperUser: {
    alignSelf: "flex-end",
    alignItems: "flex-end",
  },
  messageBubble: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
  },
  messageBubbleUser: {
    backgroundColor: "#0099FF",
    borderTopRightRadius: 4,
  },
  messageBubbleWasher: {
    backgroundColor: "#ffffff",
    borderWidth: 2,
    borderColor: "#e5e7eb",
    borderTopLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  messageTextUser: {
    color: "#ffffff",
  },
  messageTextWasher: {
    color: "#000000",
  },
  messageFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
    paddingHorizontal: 4,
  },
  timestampText: {
    fontSize: 11,
    color: "#6b7280",
  },
  statusText: {
    fontSize: 11,
    color: "#6b7280",
  },
  statusTextRead: {
    color: "#0099FF",
  },

  // Input Area
  inputContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderTopWidth: 2,
    borderTopColor: "#e5e7eb",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 12,
  },
  attachButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
  },
  textInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#e5e7eb",
    backgroundColor: "#ffffff",
    fontSize: 15,
    color: "#000000",
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonActive: {
    backgroundColor: "#0099FF",
    shadowColor: "#0099FF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  sendButtonInactive: {
    backgroundColor: "#e5e7eb",
  },
});
