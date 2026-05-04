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

import CustomerBottomNav from "../components/CustomerBottomNav";
import { auth } from "../config/firebase";
import { Booking, getUserBookings } from "../services/firestore/bookings";

type BookingFilter = "all" | "active" | "upcoming" | "history";

const getBookingDate = (booking: Booking) => {
  const raw = booking.dateTime as any;
  const date = raw?.toDate ? raw.toDate() : new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (booking: Booking) => {
  const date = getBookingDate(booking);
  if (!date) return "Date not set";

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === tomorrow.toDateString()) return "Tomorrow";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatTime = (booking: Booking) => {
  const date = getBookingDate(booking);
  if (!date) return "";
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatMoney = (value: unknown) => {
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isFinite(amount) ? `GH₵${amount.toFixed(2)}` : "Total pending";
};

const getStatusLabel = (booking: Booking) => {
  const date = getBookingDate(booking);
  if (booking.status === "pending" && date && date < new Date()) {
    return "Expired";
  }
  if (booking.status === "in_progress") return "In Progress";
  if (booking.status === "confirmed") return "Confirmed";
  if (booking.status === "pending") return "Upcoming";
  if (booking.status === "completed") return "Completed";
  if (booking.status === "cancelled") return "Cancelled";
  return "Booking";
};

const isHistoryBooking = (booking: Booking) => {
  const date = getBookingDate(booking);
  return (
    booking.status === "completed" ||
    booking.status === "cancelled" ||
    Boolean(date && date < new Date() && booking.status === "pending")
  );
};

function BookingCard({
  booking,
  onTrack,
  onBookAgain,
  onRate,
}: {
  booking: Booking;
  onTrack: () => void;
  onBookAgain: () => void;
  onRate: () => void;
}) {
  const isMobile = booking.type === "mobile";
  const isActive =
    booking.status === "confirmed" || booking.status === "in_progress";
  const isCompleted = booking.status === "completed";
  const isCancelled = booking.status === "cancelled";
  const canRate = isCompleted && !(booking as any).ratedAt;
  const date = getBookingDate(booking);
  const isExpired =
    booking.status === "pending" && Boolean(date && date < new Date());
  const vehicleName = (booking as any).vehicleName || "Vehicle";
  const locationLabel = isMobile
    ? (booking as any).location?.address || "Location set"
    : (booking as any).bayName || "Bay location";

  return (
    <View style={styles.bookingCard}>
      <View style={styles.cardHeader}>
        <View
          style={[
            styles.statusBadge,
            isActive && styles.statusBadgeActive,
            isCompleted && styles.statusBadgeCompleted,
            isCancelled && styles.statusBadgeCancelled,
            isExpired && styles.statusBadgeCancelled,
          ]}
        >
          <Text
            style={[
              styles.statusBadgeText,
              isCancelled && styles.statusBadgeTextCancelled,
              isExpired && styles.statusBadgeTextCancelled,
            ]}
          >
            {getStatusLabel(booking)}
          </Text>
        </View>
        <Text style={styles.bookingRef}>{booking.bookingRef || "No ref"}</Text>
      </View>

      <View style={styles.titleRow}>
        <View style={styles.serviceIcon}>
          <Ionicons
            name={isMobile ? "sparkles" : "car-sport"}
            size={22}
            color={isMobile ? "#FFD700" : "#276EF1"}
          />
        </View>
        <View style={styles.titleCopy}>
          <Text style={styles.serviceTitle}>
            {isMobile ? "Mobile Wash" : "Bay Wash"}
          </Text>
          <Text style={styles.packageText}>
            {booking.packageName || "Wash package"}
          </Text>
        </View>
      </View>

      <View style={styles.detailRow}>
        <Ionicons name="car-outline" size={16} color="#6B7280" />
        <Text style={styles.detailText}>{vehicleName}</Text>
      </View>
      <View style={styles.detailRow}>
        <Ionicons name="time-outline" size={16} color="#6B7280" />
        <Text style={styles.detailText}>
          {formatDate(booking)}{" "}
          {formatTime(booking) ? `• ${formatTime(booking)}` : ""}
        </Text>
      </View>
      <View style={styles.detailRow}>
        <Ionicons name="location-outline" size={16} color="#6B7280" />
        <Text style={styles.detailText}>{locationLabel}</Text>
      </View>
      <View style={styles.detailRow}>
        <Ionicons name="cash-outline" size={16} color="#6B7280" />
        <Text style={styles.detailText}>{formatMoney(booking.total)}</Text>
      </View>

      {(isActive || isCompleted) && (
        <View style={styles.actionsRow}>
          {isActive && (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={onTrack}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryButtonText}>
                {isMobile ? "Track Washer" : "View Booking"}
              </Text>
            </TouchableOpacity>
          )}
          {isCompleted && (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={onBookAgain}
              activeOpacity={0.8}
            >
              <Ionicons name="refresh" size={16} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>Book Again</Text>
            </TouchableOpacity>
          )}
          {canRate && (
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={onRate}
              activeOpacity={0.8}
            >
              <Ionicons name="star-outline" size={16} color="#000000" />
              <Text style={styles.secondaryButtonText}>Rate wash</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

export default function BookingsScreen() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<BookingFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        setBookings([]);
        return;
      }

      const allBookings = await getUserBookings(user.uid);
      setBookings(
        allBookings.sort((a, b) => {
          const aDate = getBookingDate(a)?.getTime() || 0;
          const bDate = getBookingDate(b)?.getTime() || 0;
          return bDate - aDate;
        }),
      );
    } catch (error) {
      console.error("Error fetching bookings:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const activeBookings = bookings.filter(
    (booking) =>
      booking.status === "confirmed" || booking.status === "in_progress",
  );
  const upcomingBookings = bookings.filter((booking) => {
    const date = getBookingDate(booking);
    return booking.status === "pending" && Boolean(!date || date >= new Date());
  });
  const historyBookings = bookings.filter(isHistoryBooking);

  const filteredBookings = useMemo(() => {
    const source =
      filter === "active"
        ? activeBookings
        : filter === "upcoming"
          ? upcomingBookings
          : filter === "history"
            ? historyBookings
            : bookings;

    const query = searchQuery.trim().toLowerCase();
    if (!query) return source;

    return source.filter((booking) => {
      const searchable = [
        booking.bookingRef,
        booking.packageName,
        booking.type,
        booking.status,
        (booking as any).vehicleName,
        (booking as any).licensePlate,
        (booking as any).bayName,
        (booking as any).location?.address,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [
    activeBookings,
    bookings,
    filter,
    historyBookings,
    searchQuery,
    upcomingBookings,
  ]);

  const tabs: { id: BookingFilter; label: string; count: number }[] = [
    { id: "all", label: "All", count: bookings.length },
    { id: "upcoming", label: "Upcoming", count: upcomingBookings.length },
    { id: "active", label: "Active", count: activeBookings.length },
    { id: "history", label: "History", count: historyBookings.length },
  ];

  const handleTrack = (booking: Booking) => {
    if (booking.type === "mobile") {
      router.push(`/trackwasher?bookingId=${booking.id}`);
      return;
    }

    router.push({
      pathname: "/baybookings/bookingconfirm",
      params: {
        bookingRef: booking.bookingRef,
        date: formatDate(booking),
        time: formatTime(booking),
        bayName: (booking as any).bayName || "",
        washPackage: booking.packageName || "",
        vehicleType: (booking as any).vehicleType || "",
        paymentMethod: (booking as any).paymentMethod || "",
        price: String(booking.total || 0),
      },
    });
  };

  const handleBookAgain = (booking: Booking) => {
    const params = {
      vehicleId: booking.vehicleId,
      vehicleType: (booking as any).vehicleType || "",
      vehicleName: (booking as any).vehicleName || "",
      serviceType: booking.type,
    };

    if (booking.type === "mobile") {
      router.push({ pathname: "/mobilebookings/package", params });
      return;
    }

    router.push({ pathname: "/baybookings/bayselection", params });
  };

  const handleRateWash = (booking: Booking) => {
    router.push({
      pathname: "/ratewash",
      params: {
        bookingId: booking.id,
        returnTo: "bookings",
      },
    });
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchBookings();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#000000" />
        <Text style={styles.loadingText}>Loading your bookings...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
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

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{upcomingBookings.length}</Text>
          <Text style={styles.statLabel}>Upcoming</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{activeBookings.length}</Text>
          <Text style={styles.statLabel}>Active</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{historyBookings.length}</Text>
          <Text style={styles.statLabel}>History</Text>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#6B7280" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search bookings, cars, locations..."
          placeholderTextColor="#6B7280"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery !== "" && (
          <TouchableOpacity onPress={() => setSearchQuery("")}>
            <Ionicons name="close-circle" size={20} color="#6B7280" />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.tabsWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterTabs}
        >
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.filterTab,
                filter === tab.id && styles.filterTabActive,
              ]}
              onPress={() => setFilter(tab.id)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.filterTabText,
                  filter === tab.id && styles.filterTabTextActive,
                ]}
              >
                {tab.label} {tab.count > 0 ? `(${tab.count})` : ""}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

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
            <Ionicons name="calendar-outline" size={48} color="#6B7280" />
            <Text style={styles.emptyTitle}>No bookings found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery
                ? "Try another booking reference, car, location, or package."
                : "Your bookings will appear here after you reserve a wash."}
            </Text>
            {!searchQuery && (
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => router.push("/homescreen")}
                activeOpacity={0.8}
              >
                <Ionicons name="add" size={20} color="#FFFFFF" />
                <Text style={styles.emptyButtonText}>Book a New Wash</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          filteredBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onTrack={() => handleTrack(booking)}
              onBookAgain={() => handleBookAgain(booking)}
              onRate={() => handleRateWash(booking)}
            />
          ))
        )}
      </ScrollView>
      <CustomerBottomNav activeTab="bookings" />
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
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: "#6B7280",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 14,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#000000",
  },
  headerSpacer: {
    width: 40,
  },
  statsRow: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    marginHorizontal: 24,
    marginBottom: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.08)",
    paddingVertical: 12,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 22,
    fontWeight: "800",
    color: "#000000",
  },
  statLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: "rgba(0, 0, 0, 0.08)",
  },
  searchContainer: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 24,
    marginBottom: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.12)",
    paddingHorizontal: 14,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 15,
    color: "#000000",
  },
  tabsWrapper: {
    height: 50,
    flexGrow: 0,
    marginBottom: 10,
  },
  filterTabs: {
    paddingHorizontal: 24,
    alignItems: "center",
    gap: 8,
  },
  filterTab: {
    height: 36,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.14)",
  },
  filterTabActive: {
    backgroundColor: "#000000",
    borderColor: "#000000",
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#6B7280",
  },
  filterTabTextActive: {
    color: "#FFFFFF",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 132,
  },
  bookingCard: {
    borderRadius: 18,
    marginBottom: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.08)",
    padding: 16,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: "rgba(255, 215, 0, 0.16)",
  },
  statusBadgeActive: {
    backgroundColor: "rgba(39, 110, 241, 0.08)",
  },
  statusBadgeCompleted: {
    backgroundColor: "rgba(0, 0, 0, 0.08)",
  },
  statusBadgeCancelled: {
    backgroundColor: "rgba(239, 68, 68, 0.12)",
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#000000",
    textTransform: "uppercase",
  },
  statusBadgeTextCancelled: {
    color: "#EF4444",
  },
  bookingRef: {
    flexShrink: 1,
    fontSize: 11,
    color: "#6B7280",
    textAlign: "right",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },
  serviceIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  titleCopy: {
    flex: 1,
  },
  serviceTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#000000",
  },
  packageText: {
    marginTop: 2,
    fontSize: 13,
    color: "#6B7280",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginBottom: 8,
  },
  detailText: {
    flex: 1,
    fontSize: 13,
    color: "#4B5563",
    lineHeight: 18,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  primaryButton: {
    flex: 1,
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    backgroundColor: "#000000",
  },
  primaryButtonText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  secondaryButton: {
    flex: 1,
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#000000",
  },
  secondaryButtonText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#000000",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#000000",
    marginTop: 14,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 24,
    textAlign: "center",
    lineHeight: 20,
  },
  emptyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#000000",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  emptyButtonText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FFFFFF",
  },
});
