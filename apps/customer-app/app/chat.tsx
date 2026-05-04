import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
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

import {
  ChatMessage,
  getMessages,
  getThreadById,
  MessageThread,
  sendMessage,
  ThreadType,
} from "../services/firestore/messages";
import { getCurrentUserData } from "../services/firestore/users";

const fallbackMessages: ChatMessage[] = [
  {
    id: "1",
    text: "Hi, I am on my way to your location.",
    senderId: "washer",
    senderType: "washer",
    status: "read",
  },
  {
    id: "2",
    text: "Perfect, I will be outside.",
    senderId: "customer",
    senderType: "customer",
    status: "read",
  },
  {
    id: "3",
    text: "See you in 10 mins.",
    senderId: "washer",
    senderType: "washer",
    status: "delivered",
  },
];

const toDate = (value: unknown): Date | null => {
  if (!value) return null;
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate();
  }
  const date = new Date(value as string | number | Date);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatMessageTime = (message: ChatMessage) => {
  const date = toDate(message.createdAt);
  if (!date) return "";
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

const normalizeType = (type?: string | string[]): ThreadType => {
  const value = Array.isArray(type) ? type[0] : type;
  if (
    value === "washer" ||
    value === "booking" ||
    value === "offer" ||
    value === "support" ||
    value === "system"
  ) {
    return value;
  }
  return "washer";
};

const fallbackThread = ({
  chatId,
  type,
  title,
  bookingRef,
}: {
  chatId: string;
  type: ThreadType;
  title?: string | string[];
  bookingRef?: string | string[];
}): MessageThread => {
  const routeTitle = Array.isArray(title) ? title[0] : title;
  const ref = Array.isArray(bookingRef) ? bookingRef[0] : bookingRef;

  return {
    id: chatId,
    type,
    title:
      routeTitle ||
      (type === "support"
        ? "Support Team"
        : type === "offer"
          ? "Special Offers"
          : type === "system"
            ? "System Updates"
            : "Your Washer"),
    subject: ref ? `Booking ${ref}` : "Conversation",
    preview: "",
  };
};

function MessageBubble({
  message,
  currentUserId,
}: {
  message: ChatMessage;
  currentUserId?: string;
}) {
  const isCustomer =
    message.senderType === "customer" || message.senderId === currentUserId;

  return (
    <Animated.View
      entering={FadeIn.duration(220)}
      style={[styles.bubbleWrap, isCustomer && styles.bubbleWrapCustomer]}
    >
      <View style={[styles.bubble, isCustomer ? styles.customerBubble : styles.otherBubble]}>
        <Text style={[styles.messageText, isCustomer && styles.customerMessageText]}>
          {message.text}
        </Text>
      </View>
      <View style={styles.messageMeta}>
        <Text style={styles.messageTime}>{formatMessageTime(message)}</Text>
        {isCustomer && message.status && (
          <Text style={styles.messageStatus}>{message.status}</Text>
        )}
      </View>
    </Animated.View>
  );
}

export default function ChatScreen() {
  const params = useLocalSearchParams<{
    chatId?: string;
    type?: string;
    title?: string;
    bookingRef?: string;
  }>();

  const routeChatId = Array.isArray(params.chatId) ? params.chatId[0] : params.chatId;
  const [thread, setThread] = useState<MessageThread | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | undefined>();
  const scrollViewRef = useRef<ScrollView>(null);

  const chatId = routeChatId || "support_active";

  const threadType = useMemo(
    () => normalizeType(params.type),
    [params.type],
  );

  const loadChat = async () => {
    try {
      const user = await getCurrentUserData();
      setCurrentUserId(user?.id);

      const firestoreThread = await getThreadById(chatId);
      const resolvedThread =
        firestoreThread ||
        fallbackThread({
          chatId,
          type: threadType,
          title: params.title,
          bookingRef: params.bookingRef,
        });

      const firestoreMessages = await getMessages(chatId);

      setThread(resolvedThread);
      setMessages(firestoreMessages.length > 0 ? firestoreMessages : fallbackMessages);
    } catch (error) {
      console.error("Error loading chat:", error);
      setThread(
        fallbackThread({
          chatId,
          type: threadType,
          title: params.title,
          bookingRef: params.bookingRef,
        }),
      );
      setMessages(fallbackMessages);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChat();
  }, [chatId]);

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const handleCall = () => {
    if (thread?.washerPhone) {
      Linking.openURL(`tel:${thread.washerPhone}`);
    }
  };

  const handleSend = async () => {
    const text = inputText.trim();
    if (!text || sending) return;

    const optimisticMessage: ChatMessage = {
      id: `local_${Date.now()}`,
      text,
      senderId: currentUserId || "customer",
      senderType: "customer",
      status: "sending",
    };

    setSending(true);
    setMessages((current) => [...current, optimisticMessage]);
    setInputText("");

    try {
      await sendMessage({
        chatId,
        text,
        senderId: currentUserId || "customer",
        senderType: "customer",
      });
      setMessages((current) =>
        current.map((message) =>
          message.id === optimisticMessage.id
            ? { ...message, status: "sent" }
            : message,
        ),
      );
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages((current) =>
        current.map((message) =>
          message.id === optimisticMessage.id
            ? { ...message, status: "delivered" }
            : message,
        ),
      );
    } finally {
      setSending(false);
    }
  };

  if (loading || !thread) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#050505" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      <Animated.View entering={FadeInDown.duration(360)} style={styles.header}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => router.back()}
          activeOpacity={0.72}
        >
          <Ionicons name="arrow-back" size={22} color="#050505" />
        </TouchableOpacity>

        <View style={styles.avatar}>
          <Ionicons
            name={thread.type === "support" ? "headset-outline" : "car-sport-outline"}
            size={24}
            color="#FFFFFF"
          />
        </View>

        <View style={styles.headerText}>
          <Text style={styles.threadTitle} numberOfLines={1}>
            {thread.title}
          </Text>
          <Text style={styles.threadSubtitle} numberOfLines={1}>
            {thread.subject}
          </Text>
        </View>

        {thread.washerPhone ? (
          <TouchableOpacity
            style={styles.callButton}
            onPress={handleCall}
            activeOpacity={0.76}
          >
            <Ionicons name="call" size={19} color="#FFFFFF" />
          </TouchableOpacity>
        ) : (
          <View style={styles.headerButton} />
        )}
      </Animated.View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.datePill}>
          <Text style={styles.dateText}>Today</Text>
        </View>

        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            currentUserId={currentUserId}
          />
        ))}
      </ScrollView>

      <Animated.View entering={FadeIn.duration(260)} style={styles.inputBar}>
        <TouchableOpacity style={styles.attachButton} activeOpacity={0.72}>
          <Ionicons name="add" size={24} color="#6B7280" />
        </TouchableOpacity>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Type a message..."
          placeholderTextColor="#6B7280"
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[styles.sendButton, inputText.trim() && styles.sendButtonActive]}
          onPress={handleSend}
          disabled={!inputText.trim() || sending}
          activeOpacity={0.78}
        >
          <Ionicons
            name="send"
            size={18}
            color={inputText.trim() ? "#FFFFFF" : "#9CA3AF"}
          />
        </TouchableOpacity>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  header: {
    minHeight: 94,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 40,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#050505",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  threadTitle: {
    color: "#050505",
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 22,
  },
  threadSubtitle: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 17,
    marginTop: 2,
  },
  callButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#050505",
    alignItems: "center",
    justifyContent: "center",
  },
  messages: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 24,
  },
  datePill: {
    alignSelf: "center",
    minHeight: 28,
    borderRadius: 14,
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  dateText: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
  },
  bubbleWrap: {
    alignSelf: "flex-start",
    maxWidth: "78%",
    marginBottom: 14,
  },
  bubbleWrapCustomer: {
    alignSelf: "flex-end",
  },
  bubble: {
    borderRadius: 18,
    paddingHorizontal: 15,
    paddingVertical: 11,
  },
  otherBubble: {
    backgroundColor: "#F3F4F6",
    borderTopLeftRadius: 6,
  },
  customerBubble: {
    backgroundColor: "#050505",
    borderTopRightRadius: 6,
  },
  messageText: {
    color: "#111827",
    fontSize: 15,
    fontWeight: "500",
    lineHeight: 21,
  },
  customerMessageText: {
    color: "#FFFFFF",
  },
  messageMeta: {
    minHeight: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
    paddingHorizontal: 4,
  },
  messageTime: {
    color: "#9CA3AF",
    fontSize: 11,
    fontWeight: "600",
  },
  messageStatus: {
    color: "#9CA3AF",
    fontSize: 11,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  inputBar: {
    minHeight: 78,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
  },
  attachButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 112,
    borderRadius: 21,
    backgroundColor: "#F3F4F6",
    color: "#050505",
    fontSize: 15,
    fontWeight: "500",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonActive: {
    backgroundColor: "#050505",
  },
});
