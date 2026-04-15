import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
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

// Firebase imports
import { auth } from "../config/firebase";
import {
  Booking,
  getActiveBookings,
  getBookingHistory,
} from "../services/firestore/bookings";

// Booking Card Component
function BookingCard({
  booking,
  onTrack,
  onBookAgain,
}: {
  booking: Booking;
  onTrack?: () => void;
  onBookAgain?: () => void;
}) {
  const isActive =
    booking.status === "confirmed" || booking.status === "in_progress";
  const isUpcoming = booking.status === "pending";
  const isCompleted = booking.status === "completed";
  const isMobile = booking.type === "mobile";

  const formatDate = (date: any) => {
    if (!date) return "";
    const d = date.toDate ? date.toDate() : new Date(date);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (d.toDateString() === today.toDateString()) return "Today";
    if (d.toDateString() === tomorrow.toDateString()) return "Tomorrow";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const formatTime = (date: any) => {
    if (!date) return "";
    const d = date.toDate ? date.toDate() : new Date(date);
    return d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  return (
    <View
      style={[
        styles.bookingCard,
        isMobile ? styles.mobileCard : styles.bayCard,
      ]}
    >
      <View style={styles.cardContent}>
        {/* Status Badge */}
        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusBadge,
              isActive && styles.activeBadge,
              isUpcoming && styles.upcomingBadge,
              isCompleted && styles.completedBadge,
            ]}
          >
            <Text
              style={[
                styles.statusBadgeText,
                isActive && styles.activeText,
                isUpcoming && styles.upcomingText,
              ]}
            >
              {isActive
                ? "🟢 ACTIVE"
                : isUpcoming
                  ? "📅 UPCOMING"
                  : "✅ COMPLETED"}
            </Text>
          </View>
          <Text style={isMobile ? styles.refTextMobile : styles.refTextBay}>
            {booking.bookingRef}
          </Text>
        </View>

        {/* Vehicle & Package */}
        <View style={styles.infoSection}>
          <Text
            style={
              isMobile ? styles.vehicleTitleMobile : styles.vehicleTitleBay
            }
          >
            {booking.type === "mobile" ? "Mobile Wash" : "Bay Wash"}
          </Text>
          <Text
            style={isMobile ? styles.packageTextMobile : styles.packageTextBay}
          >
            {booking.packageName}
          </Text>
        </View>

        {/* Date & Time */}
        <View style={styles.detailRow}>
          <Ionicons
            name="time"
            size={16}
            color={isMobile ? "#FFD700" : "#0099FF"}
          />
          <Text
            style={isMobile ? styles.detailTextMobile : styles.detailTextBay}
          >
            {formatDate(booking.dateTime)} • {formatTime(booking.dateTime)}
          </Text>
        </View>

        {/* Location / Bay */}
        <View style={styles.detailRow}>
          <Ionicons
            name="location"
            size={16}
            color={isMobile ? "#FFD700" : "#0099FF"}
          />
          <Text
            style={
              isMobile ? styles.locationTextMobile : styles.locationTextBay
            }
          >
            {isMobile
              ? (booking as any).location?.address || "Location set"
              : (booking as any).bayName || "Bay location"}
          </Text>
        </View>

        {/* Price */}
        <View style={styles.detailRow}>
          <Ionicons
            name="cash"
            size={16}
            color={isMobile ? "#FFD700" : "#0099FF"}
          />
          <Text
            style={isMobile ? styles.detailTextMobile : styles.detailTextBay}
          >
            GH₵{booking.total.toFixed(2)}
          </Text>
        </View>

        {/* Actions */}
        <View style={styles.actionsRow}>
          {isActive && (
            <TouchableOpacity
              style={[styles.actionButton, styles.primaryButton]}
              onPress={onTrack}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryButtonText}>
                Track {isMobile ? "Washer" : "Booking"}
              </Text>
            </TouchableOpacity>
          )}

          {isCompleted && (
            <TouchableOpacity
              style={[styles.actionButton, styles.primaryButton]}
              onPress={onBookAgain}
              activeOpacity={0.8}
            >
              <Ionicons name="refresh" size={16} color="#ffffff" />
              <Text style={styles.primaryButtonText}>Book Again</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

// Main Component
export default function BookingsScreen() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "upcoming" | "past">(
    "all",
  );
  const [activeBookings, setActiveBookings] = useState<Booking[]>([]);
  const [pastBookings, setPastBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch bookings from Firebase
  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        setLoading(false);
        return;
      }

      const active = await getActiveBookings(user.uid);
      const past = await getBookingHistory(user.uid);

      setActiveBookings(active);
      setPastBookings(past);
    } catch (error) {
      console.error("Error fetching bookings:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchBookings();
  };

  // Filter bookings based on search and filter
  const getFilteredBookings = () => {
    let bookings: Booking[] = [];

    if (filter === "active") {
      bookings = activeBookings;
    } else if (filter === "upcoming") {
      bookings = activeBookings.filter((b) => b.status === "pending");
    } else if (filter === "past") {
      bookings = pastBookings;
    } else {
      bookings = [...activeBookings, ...pastBookings];
    }

    // Apply search filter
    if (searchQuery) {
      bookings = bookings.filter(
        (b) =>
          b.bookingRef.toLowerCase().includes(searchQuery.toLowerCase()) ||
          b.packageName.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    }

    return bookings;
  };

  const filteredBookings = getFilteredBookings();
  const activeCount = activeBookings.length;
  const upcomingCount = activeBookings.filter(
    (b) => b.status === "pending",
  ).length;
  const pastCount = pastBookings.length;

  const handleTrack = (bookingId: string) => {
    router.push(`/trackwasher?bookingId=${bookingId}`);
  };

  const handleBookAgain = (booking: Booking) => {
    if (booking.type === "mobile") {
      router.push("/mobilebookings");
    } else {
      router.push("/baybookings");
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0099FF" />
        <Text style={styles.loadingText}>Loading your bookings...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#000000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Bookings</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{activeCount}</Text>
          <Text style={styles.statLabel}>Active</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{upcomingCount}</Text>
          <Text style={styles.statLabel}>Upcoming</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{pastCount}</Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Ionicons
          name="search"
          size={20}
          color="#9ca3af"
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search bookings..."
          placeholderTextColor="#9ca3af"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery !== "" && (
          <TouchableOpacity onPress={() => setSearchQuery("")}>
            <Ionicons name="close-circle" size={20} color="#9ca3af" />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterTabs}
      >
        {[
          { id: "all", label: "All", count: activeCount + pastCount },
          { id: "active", label: "Active", count: activeCount },
          { id: "upcoming", label: "Upcoming", count: upcomingCount },
          { id: "past", label: "Past", count: pastCount },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[
              styles.filterTab,
              filter === tab.id && styles.filterTabActive,
            ]}
            onPress={() => setFilter(tab.id as any)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.filterTabText,
                filter === tab.id && styles.filterTabTextActive,
              ]}
            >
              {tab.label} {tab.count > 0 && `(${tab.count})`}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {filteredBookings.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="calendar-outline" size={48} color="#9ca3af" />
            </View>
            <Text style={styles.emptyTitle}>No bookings found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery
                ? "Try adjusting your search"
                : filter === "active"
                  ? "You don't have any active bookings"
                  : filter === "upcoming"
                    ? "You don't have any upcoming bookings"
                    : filter === "past"
                      ? "Your past bookings will appear here"
                      : "Book your first wash to get started"}
            </Text>
            {!searchQuery && (
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => router.push("/homescreen")}
                activeOpacity={0.8}
              >
                <Ionicons name="add" size={20} color="#ffffff" />
                <Text style={styles.emptyButtonText}>Book a New Wash</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          filteredBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onTrack={() => handleTrack(booking.id)}
              onBookAgain={() => handleBookAgain(booking)}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f9fafb",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: "#6b7280",
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: "#000000",
  },
  headerSpacer: {
    width: 40,
  },

  // Stats Row
  statsRow: {
    flexDirection: "row",
    backgroundColor: "#ffffff",
    marginHorizontal: 24,
    marginBottom: 16,
    borderRadius: 16,
    paddingVertical: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "700",
    color: "#000000",
  },
  statLabel: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: "#e5e7eb",
  },

  // Search
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 24,
    marginBottom: 16,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    paddingHorizontal: 16,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: "#000000",
  },

  // Filter Tabs
  filterTabs: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    gap: 8,
  },
  filterTab: {
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    marginRight: 8,
  },
  filterTabActive: {
    backgroundColor: "#0099FF",
    borderColor: "#0099FF",
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6b7280",
  },
  filterTabTextActive: {
    color: "#ffffff",
  },

  // Scroll
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },

  // Booking Card
  bookingCard: {
    borderRadius: 16,
    marginBottom: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  mobileCard: {
    backgroundColor: "#000000",
  },
  bayCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  cardContent: {
    padding: 16,
  },

  // Status
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: "#f3f4f6",
  },
  activeBadge: {
    backgroundColor: "rgba(34, 197, 94, 0.15)",
  },
  upcomingBadge: {
    backgroundColor: "rgba(255, 215, 0, 0.15)",
  },
  completedBadge: {
    backgroundColor: "rgba(107, 114, 128, 0.1)",
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#6b7280",
  },
  activeText: {
    color: "#22c55e",
  },
  upcomingText: {
    color: "#FFD700",
  },
  refTextMobile: {
    fontSize: 10,
    color: "#6b7280",
  },
  refTextBay: {
    fontSize: 10,
    color: "#9ca3af",
  },

  // Info
  infoSection: {
    marginBottom: 12,
  },
  vehicleTitleMobile: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 2,
  },
  vehicleTitleBay: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 2,
  },
  packageTextMobile: {
    fontSize: 13,
    color: "#9ca3af",
  },
  packageTextBay: {
    fontSize: 13,
    color: "#6b7280",
  },

  // Details
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  detailTextMobile: {
    fontSize: 13,
    color: "#ffffff",
  },
  detailTextBay: {
    fontSize: 13,
    color: "#000000",
  },
  locationTextMobile: {
    fontSize: 13,
    color: "#9ca3af",
    flex: 1,
  },
  locationTextBay: {
    fontSize: 13,
    color: "#6b7280",
    flex: 1,
  },

  // Actions
  actionsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  primaryButton: {
    backgroundColor: "#0099FF",
  },
  primaryButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#ffffff",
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
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 24,
    textAlign: "center",
  },
  emptyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#0099FF",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: "#0099FF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  emptyButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ffffff",
  },
});
