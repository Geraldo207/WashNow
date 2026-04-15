import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

// ── Types ────────────────────────────────────────────
interface Conversation {
  id: string;
  type: "washer" | "support" | "promo" | "admin";
  name: string;
  lastMessage: string;
  timestamp: string;
  unreadCount: number;
  isActive: boolean;
  bookingRef?: string;
  washerRating?: number;
  washerPhone?: string;
}

// ── Mock Conversations Data ──────────────────────────
const MOCK_CONVERSATIONS: Conversation[] = [
  {
    id: "1",
    type: "washer",
    name: "Kwame A.",
    lastMessage: "I'm 5 minutes away!",
    timestamp: "2m ago",
    unreadCount: 1,
    isActive: true,
    bookingRef: "WN-MOB-48291",
    washerRating: 4.8,
    washerPhone: "+233244123456",
  },
  {
    id: "2",
    type: "washer",
    name: "Ama K.",
    lastMessage: "Thank you! See you next week",
    timestamp: "Yesterday",
    unreadCount: 0,
    isActive: false,
    bookingRef: "WN-MOB-48142",
    washerRating: 4.9,
    washerPhone: "+233244567890",
  },
  {
    id: "3",
    type: "promo",
    name: "WashNow Team",
    lastMessage: "🎉 Get 20% off your next wash!",
    timestamp: "2 days ago",
    unreadCount: 1,
    isActive: false,
  },
  {
    id: "4",
    type: "support",
    name: "Support • Complaint #1023",
    lastMessage: "We've resolved your issue",
    timestamp: "1 week ago",
    unreadCount: 0,
    isActive: false,
  },
  {
    id: "5",
    type: "admin",
    name: "WashNow Announcements",
    lastMessage: "New bay location opened in Osu!",
    timestamp: "2 weeks ago",
    unreadCount: 0,
    isActive: false,
  },
];

// ── Conversation Card Component ──────────────────────
function ConversationCard({
  conversation,
  onPress,
}: {
  conversation: Conversation;
  onPress: () => void;
}) {
  // ── Get icon based on type ──
  const getIcon = () => {
    switch (conversation.type) {
      case "washer":
        return "chatbubbles";
      case "support":
        return "help-circle";
      case "promo":
        return "megaphone";
      case "admin":
        return "person";
      default:
        return "chatbubbles";
    }
  };

  // ── Get theme based on type ──
  const isWasher = conversation.type === "washer";
  const hasUnread = conversation.unreadCount > 0;

  return (
    <Animated.View entering={FadeIn.duration(300)}>
      <TouchableOpacity
        style={[
          styles.conversationCard,
          isWasher ? styles.washerCard : styles.regularCard,
          conversation.isActive && styles.activeCard,
          hasUnread && !isWasher && styles.unreadCard,
        ]}
        onPress={onPress}
        activeOpacity={0.7}
      >
        {/* Avatar / Icon */}
        <View
          style={[
            styles.avatar,
            isWasher ? styles.avatarWasher : styles.avatarRegular,
          ]}
        >
          <Ionicons
            name={getIcon() as any}
            size={20}
            color={isWasher ? "#FFD700" : "#0099FF"}
          />
        </View>

        {/* Info */}
        <View style={styles.conversationInfo}>
          {/* Name & Time Row */}
          <View style={styles.nameRow}>
            <View style={styles.nameWrapper}>
              <Text
                style={[
                  styles.conversationName,
                  isWasher ? styles.textWhite : styles.textBlack,
                ]}
                numberOfLines={1}
              >
                {conversation.name}
              </Text>
              {conversation.washerRating && (
                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={12} color="#eab308" />
                  <Text style={styles.ratingText}>
                    {conversation.washerRating}
                  </Text>
                </View>
              )}
            </View>
            <Text
              style={[
                styles.timestamp,
                isWasher ? styles.timestampWasher : styles.timestampRegular,
              ]}
            >
              {conversation.timestamp}
            </Text>
          </View>

          {/* Last Message */}
          <Text
            style={[
              styles.lastMessage,
              isWasher ? styles.lastMessageWasher : styles.lastMessageRegular,
              hasUnread && styles.lastMessageUnread,
            ]}
            numberOfLines={1}
          >
            {conversation.lastMessage}
          </Text>

          {/* Bottom Row: Booking Ref & Unread Badge */}
          <View style={styles.bottomRow}>
            {conversation.bookingRef && (
              <Text
                style={[
                  styles.bookingRef,
                  isWasher ? styles.bookingRefWasher : styles.bookingRefRegular,
                ]}
              >
                {conversation.bookingRef}
              </Text>
            )}
            {hasUnread && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>
                  {conversation.unreadCount}
                </Text>
              </View>
            )}
          </View>

          {/* Active Badge */}
          {conversation.isActive && (
            <View style={styles.activeBadge}>
              <View style={styles.activeDot} />
              <Text style={styles.activeText}>Active Booking</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ── Main Component ───────────────────────────────────
export default function MessagesScreen() {
  const [searchQuery, setSearchQuery] = useState("");

  // ── Filter conversations ─────────────────────────
  const filteredConversations = MOCK_CONVERSATIONS.filter(
    (conversation) =>
      conversation.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conversation.lastMessage
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      conversation.bookingRef
        ?.toLowerCase()
        .includes(searchQuery.toLowerCase()),
  );

  const activeConversations = filteredConversations.filter((c) => c.isActive);
  const otherConversations = filteredConversations.filter((c) => !c.isActive);

  // ── Handlers ──────────────────────────────────────
  const handleOpenConversation = (conversation: Conversation) => {
    router.push({
      pathname: "/messagethread",
      params: {
        washerName: conversation.name,
        bookingRef: conversation.bookingRef || "",
        washerPhone: conversation.washerPhone || "",
      },
    });
  };

  // ── Render ────────────────────────────────────────
  return (
    <View style={styles.container}>
      {/* ── Header ── */}
      <Animated.View entering={FadeInDown.duration(600)} style={styles.header}>
        <Text style={styles.headerTitle}>Messages</Text>

        {/* Search Input */}
        <View style={styles.searchWrapper}>
          <Ionicons
            name="search"
            size={20}
            color="#9ca3af"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search conversations..."
            placeholderTextColor="#9ca3af"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </Animated.View>

      {/* ── Content ── */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Active Bookings Section */}
        {activeConversations.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.activePulse} />
              <Text style={styles.sectionTitle}>
                📋 ACTIVE BOOKINGS ({activeConversations.length})
              </Text>
            </View>
            {activeConversations.map((conversation) => (
              <ConversationCard
                key={conversation.id}
                conversation={conversation}
                onPress={() => handleOpenConversation(conversation)}
              />
            ))}
          </View>
        )}

        {/* All Conversations Section */}
        {otherConversations.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>💬 ALL CONVERSATIONS</Text>
            {otherConversations.map((conversation) => (
              <ConversationCard
                key={conversation.id}
                conversation={conversation}
                onPress={() => handleOpenConversation(conversation)}
              />
            ))}
          </View>
        )}

        {/* Empty State */}
        {filteredConversations.length === 0 && (
          <Animated.View
            entering={FadeIn.duration(600)}
            style={styles.emptyState}
          >
            <View style={styles.emptyIcon}>
              <Ionicons name="chatbubbles" size={40} color="#9ca3af" />
            </View>
            <Text style={styles.emptyTitle}>No messages found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery
                ? "Try adjusting your search"
                : "Your conversations will appear here"}
            </Text>
          </Animated.View>
        )}

        {/* Bottom padding for nav bar */}
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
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
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 24,
    backgroundColor: "#ffffff",
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 16,
  },
  searchWrapper: {
    position: "relative",
  },
  searchIcon: {
    position: "absolute",
    left: 16,
    top: "50%",
    marginTop: -10,
    zIndex: 1,
  },
  searchInput: {
    paddingLeft: 48,
    paddingRight: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#e5e7eb",
    backgroundColor: "#ffffff",
    fontSize: 15,
    color: "#000000",
  },

  // Scroll
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
  },

  // Section
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  activePulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#10b981",
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 12,
  },

  // Conversation Card
  conversationCard: {
    flexDirection: "row",
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 2,
  },
  washerCard: {
    backgroundColor: "#1f2937",
    borderColor: "#374151",
  },
  regularCard: {
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    borderColor: "#e5e7eb",
  },
  activeCard: {
    borderColor: "#10b981",
  },
  unreadCard: {
    borderColor: "#0099FF",
  },

  // Avatar
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  avatarWasher: {
    backgroundColor: "rgba(255, 215, 0, 0.2)",
  },
  avatarRegular: {
    backgroundColor: "rgba(0, 153, 255, 0.2)",
  },

  // Conversation Info
  conversationInfo: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 4,
  },
  nameWrapper: {
    flex: 1,
    minWidth: 0,
  },
  conversationName: {
    fontSize: 15,
    fontWeight: "700",
  },
  textWhite: {
    color: "#ffffff",
  },
  textBlack: {
    color: "#000000",
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  ratingText: {
    fontSize: 12,
    color: "#6b7280",
  },
  timestamp: {
    fontSize: 12,
    marginLeft: 8,
  },
  timestampWasher: {
    color: "#6b7280",
  },
  timestampRegular: {
    color: "#9ca3af",
  },

  // Last Message
  lastMessage: {
    fontSize: 14,
    marginBottom: 4,
  },
  lastMessageWasher: {
    color: "#9ca3af",
  },
  lastMessageRegular: {
    color: "#6b7280",
  },
  lastMessageUnread: {
    fontWeight: "600",
  },

  // Bottom Row
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  bookingRef: {
    fontSize: 12,
  },
  bookingRefWasher: {
    color: "#6b7280",
  },
  bookingRefRegular: {
    color: "#9ca3af",
  },
  unreadBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#0099FF",
    alignItems: "center",
    justifyContent: "center",
  },
  unreadText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#ffffff",
  },

  // Active Badge
  activeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: "rgba(16, 185, 129, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.5)",
    marginTop: 8,
    alignSelf: "flex-start",
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#10b981",
  },
  activeText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#10b981",
  },

  // Empty State
  emptyState: {
    alignItems: "center",
    paddingVertical: 48,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#e5e7eb",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 15,
    color: "#6b7280",
    textAlign: "center",
  },
});
