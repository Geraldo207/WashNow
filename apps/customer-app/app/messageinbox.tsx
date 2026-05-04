import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import CustomerBottomNav from "../components/CustomerBottomNav";
import {
  getUserMessageThreads,
  MessageThread,
  ThreadType,
} from "../services/firestore/messages";
import { getCurrentUserData } from "../services/firestore/users";

type Category = "all" | "bookings" | "offers" | "support" | "system";

type InboxThread = MessageThread & {
  timeLabel: string;
};

const categories: Array<{ id: Category; label: string }> = [
  { id: "all", label: "All" },
  { id: "bookings", label: "Bookings" },
  { id: "offers", label: "Offers" },
  { id: "support", label: "Support" },
  { id: "system", label: "System" },
];

const fallbackThreads: InboxThread[] = [
  {
    id: "booking_SW-1024",
    type: "booking",
    bookingId: "SW-1024",
    title: "Premium Car Wash",
    subject: "Booking Confirmed",
    preview: "Your mobile wash booking for tomorrow at 9:30 AM is confirmed.",
    unreadByCustomer: 1,
    timeLabel: "9:30 AM",
  },
  {
    id: "support_active",
    type: "support",
    title: "Support Team",
    subject: "How can we help?",
    preview: "Hi, let us know if you need any help with your booking.",
    unreadByCustomer: 2,
    timeLabel: "Yesterday",
  },
  {
    id: "offer_weekend",
    type: "offer",
    title: "Special Offers",
    subject: "20% OFF this weekend!",
    preview: "Get 20% off on all mobile washes this weekend.",
    unreadByCustomer: 0,
    timeLabel: "Yesterday",
  },
  {
    id: "system_updates",
    type: "system",
    title: "System Updates",
    subject: "New features are here",
    preview: "We have updated the app to make your wash experience smoother.",
    unreadByCustomer: 0,
    timeLabel: "2d ago",
  },
  {
    id: "booking_SW-1025",
    type: "washer",
    bookingId: "SW-1025",
    washerName: "Alex",
    title: "Your Washer - Alex",
    subject: "See you in 10 mins",
    preview: "Hi, I am on my way to your location.",
    unreadByCustomer: 1,
    timeLabel: "2d ago",
  },
  {
    id: "rewards_points",
    type: "offer",
    title: "Rewards",
    subject: "You earned 100 points!",
    preview: "Great job. You earned 100 points for your last wash.",
    unreadByCustomer: 0,
    timeLabel: "3d ago",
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

const formatTimeLabel = (thread: MessageThread) => {
  const date = toDate(thread.lastMessageAt || thread.updatedAt || thread.createdAt);
  if (!date) return "";

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayDiff = Math.floor(
    (startOfToday.getTime() - startOfDate.getTime()) / 86400000,
  );

  if (dayDiff <= 0) {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }
  if (dayDiff === 1) return "Yesterday";
  return `${dayDiff}d ago`;
};

const getCategory = (type: ThreadType): Category => {
  if (type === "washer" || type === "booking") return "bookings";
  if (type === "offer") return "offers";
  if (type === "support") return "support";
  return "system";
};

const getThreadIcon = (type: ThreadType): keyof typeof Ionicons.glyphMap => {
  if (type === "washer" || type === "booking") return "car-sport-outline";
  if (type === "offer") return "pricetag-outline";
  if (type === "support") return "headset-outline";
  return "notifications-outline";
};

function ThreadRow({
  thread,
  onPress,
}: {
  thread: InboxThread;
  onPress: () => void;
}) {
  const unreadCount = thread.unreadByCustomer || 0;
  const isWasher = thread.type === "washer";

  return (
    <TouchableOpacity
      style={styles.threadRow}
      onPress={onPress}
      activeOpacity={0.76}
    >
      <View style={styles.avatarWrap}>
        <View style={[styles.avatar, isWasher && styles.washerAvatar]}>
          <Ionicons name={getThreadIcon(thread.type)} size={19} color="#FFFFFF" />
        </View>
        {isWasher && <View style={styles.onlineDot} />}
      </View>

      <View style={styles.threadBody}>
        <View style={styles.threadTopRow}>
          <Text style={styles.threadTitle} numberOfLines={1}>
            {thread.title}
          </Text>
          <Text style={styles.threadTime}>{thread.timeLabel}</Text>
        </View>
        <View style={styles.previewRow}>
          <Text style={styles.threadPreview} numberOfLines={1} ellipsizeMode="tail">
            {thread.subject} · {thread.preview}
          </Text>
          {unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>{unreadCount}</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function MessagesScreen() {
  const [threads, setThreads] = useState<InboxThread[]>(fallbackThreads);
  const [activeCategory, setActiveCategory] = useState<Category>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadThreads = async () => {
    try {
      const user = await getCurrentUserData();
      if (!user?.id) {
        setThreads(fallbackThreads);
        return;
      }

      const firestoreThreads = await getUserMessageThreads(user.id);
      if (firestoreThreads.length === 0) {
        setThreads(fallbackThreads);
        return;
      }

      setThreads(
        firestoreThreads.map((thread) => ({
          ...thread,
          timeLabel: formatTimeLabel(thread),
        })),
      );
    } catch (error) {
      console.error("Error loading message inbox:", error);
      setThreads(fallbackThreads);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadThreads();
  }, []);

  const filteredThreads = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();

    return threads.filter((thread) => {
      const matchesCategory =
        activeCategory === "all" || getCategory(thread.type) === activeCategory;
      const matchesSearch =
        !normalizedSearch ||
        thread.title.toLowerCase().includes(normalizedSearch) ||
        thread.subject.toLowerCase().includes(normalizedSearch) ||
        thread.preview.toLowerCase().includes(normalizedSearch);

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery, threads]);

  const unreadTotal = useMemo(
    () =>
      threads.reduce(
        (total, thread) => total + (thread.unreadByCustomer || 0),
        0,
      ),
    [threads],
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadThreads();
  };

  const handleOpenThread = (thread: InboxThread) => {
    router.push({
      pathname: "/chat",
      params: {
        chatId: thread.id,
        type: thread.type,
      },
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#050505" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <Animated.View entering={FadeInDown.duration(420)} style={styles.header}>
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>Messages</Text>
            <TouchableOpacity style={styles.filterButton} activeOpacity={0.75}>
              <Ionicons name="options" size={22} color="#050505" />
            </TouchableOpacity>
          </View>

          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={25} color="#6B7280" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search messages"
              placeholderTextColor="#6B7280"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryRow}
          >
            {categories.map((category) => {
              const active = activeCategory === category.id;
              return (
                <TouchableOpacity
                  key={category.id}
                  style={[styles.categoryPill, active && styles.categoryPillActive]}
                  onPress={() => setActiveCategory(category.id)}
                  activeOpacity={0.76}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      active && styles.categoryTextActive,
                    ]}
                  >
                    {category.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </Animated.View>

        <View style={styles.threadList}>
          {filteredThreads.map((thread) => (
            <ThreadRow
              key={thread.id}
              thread={thread}
              onPress={() => handleOpenThread(thread)}
            />
          ))}

          {filteredThreads.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="chatbubble-ellipses-outline" size={42} color="#9CA3AF" />
              <Text style={styles.emptyTitle}>No messages found</Text>
              <Text style={styles.emptyText}>Try another search or category.</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <CustomerBottomNav activeTab="messages" unreadMessages={unreadTotal} />
    </View>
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
  scrollView: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 46,
    paddingBottom: 128,
  },
  header: {
    marginBottom: 2,
  },
  headerRow: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  headerTitle: {
    color: "#050505",
    fontSize: 30,
    fontWeight: "800",
    lineHeight: 36,
  },
  filterButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  searchBox: {
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: "#F3F4F6",
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 13,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    color: "#050505",
    fontSize: 15,
    fontWeight: "500",
    paddingVertical: 8,
  },
  categoryRow: {
    gap: 8,
    paddingBottom: 10,
  },
  categoryPill: {
    minHeight: 32,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  categoryPillActive: {
    backgroundColor: "#050505",
  },
  categoryText: {
    color: "#333333",
    fontSize: 13,
    fontWeight: "600",
  },
  categoryTextActive: {
    color: "#FFFFFF",
  },
  threadList: {
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  threadRow: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    paddingVertical: 8,
    paddingHorizontal: 0,
  },
  avatarWrap: {
    width: 40,
    height: 40,
    marginRight: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#050505",
    alignItems: "center",
    justifyContent: "center",
  },
  washerAvatar: {
    backgroundColor: "#111111",
  },
  onlineDot: {
    position: "absolute",
    right: -1,
    bottom: 1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#4ADE2A",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  threadBody: {
    flex: 1,
    minWidth: 0,
  },
  threadTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 3,
  },
  threadTitle: {
    flex: 1,
    color: "#050505",
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 19,
  },
  threadTime: {
    color: "#7A7A7A",
    fontSize: 12,
    fontWeight: "500",
  },
  previewRow: {
    minHeight: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  threadPreview: {
    flex: 1,
    color: "#4B5563",
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 17,
  },
  unreadBadge: {
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: "#050505",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
  },
  unreadText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 56,
  },
  emptyTitle: {
    color: "#050505",
    fontSize: 18,
    fontWeight: "800",
    marginTop: 14,
  },
  emptyText: {
    color: "#6B7280",
    fontSize: 14,
    fontWeight: "500",
    marginTop: 6,
  },
  navShell: {
    position: "absolute",
    left: 18,
    right: 18,
    bottom: 18,
  },
  navBar: {
    minHeight: 84,
    borderRadius: 28,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 12,
  },
  navSide: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-around",
  },
  navGap: {
    width: 78,
  },
  navItem: {
    width: 68,
    height: 62,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  navLabel: {
    color: "#050505",
    fontSize: 12,
    fontWeight: "600",
  },
  navLabelActive: {
    fontWeight: "800",
  },
  navBadge: {
    position: "absolute",
    top: -10,
    right: -13,
    minWidth: 23,
    height: 23,
    borderRadius: 12,
    backgroundColor: "#050505",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  navBadgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  floatingBookButton: {
    position: "absolute",
    left: "50%",
    top: -18,
    width: 72,
    height: 72,
    marginLeft: -36,
    borderRadius: 36,
    borderWidth: 6,
    borderColor: "#FFFFFF",
    backgroundColor: "#050505",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 14,
    elevation: 12,
  },
});
